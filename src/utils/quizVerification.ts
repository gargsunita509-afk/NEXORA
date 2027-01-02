import type { CaseStudySubQuestion, QuizQuestion } from '../types/index.ts';
import {
  areQuestionsNearDuplicate,
  checkExplanationConsistency,
  validateAndNormalizeMCQ,
} from './mcqValidator.ts';

/**
 * Extracts and parses the outermost JSON object from a Gemini text response,
 * gracefully handling markdown fences or surrounding explanatory text.
 */
export function extractJsonObject(raw: string): any {
  if (typeof raw !== 'string' || !raw.trim()) {
    throw new Error('Empty response received from AI.');
  }

  let cleaned = raw.trim();
  // Extract inner body if Gemini wrapped JSON inside a fenced markdown block surrounded by prose
  const fencedMatch = cleaned.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
  if (fencedMatch && fencedMatch[1]) {
    cleaned = fencedMatch[1].trim();
  } else {
    cleaned = cleaned
      .replace(/^```(?:json)?\s*/i, '')
      .replace(/\s*```$/i, '')
      .trim();
  }

  const normalizeParsed = (val: any) => (Array.isArray(val) ? { questions: val } : val);

  const repairJsonStrings = (input: string): string => {
    let out = '';
    let inStr = false;
    for (let i = 0; i < input.length; i++) {
      const ch = input[i];
      if (!inStr) {
        if (ch === '"') inStr = true;
        out += ch;
        continue;
      }
      if (ch === '\\') {
        const next = input[i + 1];
        if (next === undefined) {
          out += '\\\\';
          continue;
        }
        // Valid simple escapes, except detect common LaTeX words starting with f/t/b/r/n
        const rest = input.slice(i + 1, i + 12);
        const isLatexWord = /^(?:frac|forall|times|text|theta|tau|tan|triangle|to\b|beta|bar|begin|big|right|rho|vec|neq|nu|nabla|notin|newline|cdot|cos|sin|sqrt|sum|sigma|alpha|approx|angle|Delta|delta|deg|div|omega|Omega|lambda|Lambda|mu|pi|phi|Phi|psi|epsilon|varepsilon|eta|gamma|Gamma|infty|int|leq|geq|pm|mp|equiv|propto|partial|perp|parallel|circ|left|lim|log|ln|max|min|hat|tilde|overline|underline|mathrm|mathbf|mathcal|quad|qquad|space)\b/.test(
          rest
        );
        if (isLatexWord) {
          out += '\\\\';
          continue;
        }
        if (next === '"' || next === '\\' || next === '/') {
          out += '\\' + next;
          i++;
          continue;
        }
        if (next === 'b' || next === 'f' || next === 'n' || next === 'r' || next === 't') {
          out += '\\' + next;
          i++;
          continue;
        }
        if (next === 'u' && /^[0-9a-fA-F]{4}$/.test(input.slice(i + 2, i + 6))) {
          out += input.slice(i, i + 6);
          i += 5;
          continue;
        }
        // Any other backslash escape (e.g. \(, \), \[, \], \m, \s, \k, \p) is invalid JSON -> escape it
        out += '\\\\';
        continue;
      }
      if (ch === '"') {
        inStr = false;
        out += ch;
        continue;
      }
      if (ch === '\n') {
        out += '\\n';
        continue;
      }
      if (ch === '\r') {
        out += '\\r';
        continue;
      }
      if (ch === '\t') {
        out += '\\t';
        continue;
      }
      out += ch;
    }
    return out;
  };

  const tryParseJson = (candidate: string): any => {
    try {
      return normalizeParsed(JSON.parse(candidate));
    } catch {
      const noTrailingCommas = candidate.replace(/,\s*([}\]])/g, '$1');
      try {
        return normalizeParsed(JSON.parse(noTrailingCommas));
      } catch {
        const repaired = repairJsonStrings(noTrailingCommas).replace(/,\s*([}\]])/g, '$1');
        return normalizeParsed(JSON.parse(repaired));
      }
    }
  };

  try {
    return tryParseJson(cleaned);
  } catch {
    // Locate outermost balanced JSON object { ... } or array [ ... ] while ignoring braces inside strings
    const firstObj = cleaned.indexOf('{');
    const firstArr = cleaned.indexOf('[');
    let startIdx = -1;
    let openChar: '{' | '[' = '{';
    let closeChar: '}' | ']' = '}';

    if (firstArr !== -1 && (firstObj === -1 || firstArr < firstObj)) {
      startIdx = firstArr;
      openChar = '[';
      closeChar = ']';
    } else if (firstObj !== -1) {
      startIdx = firstObj;
      openChar = '{';
      closeChar = '}';
    }

    if (startIdx === -1) {
      throw new Error('AI response did not contain a valid JSON object.');
    }

    let depth = 0;
    let inString = false;
    let escaped = false;
    let endIdx = -1;

    for (let i = startIdx; i < cleaned.length; i++) {
      const ch = cleaned[i];
      if (escaped) {
        escaped = false;
        continue;
      }
      if (ch === '\\' && inString) {
        escaped = true;
        continue;
      }
      if (ch === '"') {
        inString = !inString;
        continue;
      }
      if (!inString) {
        if (ch === openChar) depth++;
        else if (ch === closeChar) {
          depth--;
          if (depth === 0) {
            endIdx = i;
            break;
          }
        }
      }
    }

    if (endIdx === -1) {
      throw new Error('AI response JSON object was truncated or unbalanced.');
    }

    return tryParseJson(cleaned.slice(startIdx, endIdx + 1));
  }
}

export interface AuditQuizOptions {
  isPaperMode?: boolean;
  isEnglishPaper?: boolean;
  defaultQuestionType?: string;
  selectedChapters?: string[];
  recentQuestions?: string[];
  strictAiAudit?: boolean;
  marksConfig?: {
    mcq?: number;
    short_2?: number;
    short_3?: number;
    case_study?: number;
    long_5?: number;
  };
}

export interface QuizQuestionCounts {
  mcq: number;
  short_2: number;
  short_3: number;
  case_study: number;
  long_5: number;
}

export interface AuditQuizResult {
  validQuestions: QuizQuestion[];
  rejectedReasons: { index: number; reason: string }[];
  totalMarks: number;
  countsByType: QuizQuestionCounts;
}

function normalizeQuestionTypeAlias(rawType: string | undefined): string {
  const t = String(rawType || '').trim().toLowerCase().replace(/[\s-]+/g, '_');
  if (!t) return '';
  if (/^mcq[_\d]*$/.test(t) || t === 'multiple_choice' || t === 'single_choice' || t === 'objective') return 'mcq';
  if (t === 'assertion_reason' || t === 'assertion_reasoning') return 'assertion_reason';
  if (/^short_?2[_\d]*$/.test(t) || t === 'short_answer_2' || t === '2_marks' || t === '2_mark' || t === '2m' || t === 'vsa' || t === 'very_short') return 'short_2';
  if (/^short_?3[_\d]*$/.test(t) || t === 'short_answer_3' || t === '3_marks' || t === '3_mark' || t === '3m' || t === 'sa' || t === 'short_answer' || t === 'short') return 'short_3';
  if (t === 'case_study' || t === 'casestudy' || t === 'case_based' || t === 'source_based' || t === 'passage' || t === 'rtc') return 'case_study';
  if (/^long_?5[_\d]*$/.test(t) || t === 'long_answer' || t === 'long' || t === '5_marks' || t === '5_mark' || t === '5m' || t === 'la' || t === 'essay') return 'long_5';
  if (t === 'fill_in' || t === 'fill_in_the_blank') return 'fill_in';
  return t;
}

function getBucketType(qType: string | undefined): keyof QuizQuestionCounts {
  const norm = normalizeQuestionTypeAlias(qType);
  if (norm === 'short_2' || norm === 'fill_in') return 'short_2';
  if (norm === 'short_3') return 'short_3';
  if (norm === 'case_study') return 'case_study';
  if (norm === 'long_5') return 'long_5';
  return 'mcq';
}

/**
 * Strips ambiguous option-letter references ("Option A", "Option B") from explanations
 * after Fisher-Yates shuffling so students never read stale pre-shuffle option letters.
 */
function sanitizeExplanationAfterShuffle(explanation: string, correctAnswerText: string): string {
  if (!explanation) {
    return correctAnswerText
      ? `Correct Answer: ${correctAnswerText}. Evaluated according to NCERT textbook principles.`
      : 'Evaluated according to NCERT textbook principles.';
  }
  const hasOptionLetterRef = /\b(?:option|choice)\s*\(?[A-D]\)?/i.test(explanation);
  if (hasOptionLetterRef && correctAnswerText) {
    return explanation.replace(
      /\b(?:option|choice)\s*\(?([A-D])\)?(?:\s+is\s+(?:correct|right))?/gi,
      `"${correctAnswerText}"`
    );
  }
  return explanation;
}

const SYNTHETIC_MEANINGLESS_PATTERNS: RegExp[] = [
  /establishes\s+the\s+standard\s+ncert\s+relationship\s+governing/i,
  /accurately\s+characterizes\s+the\s+principle\s+of/i,
  /essential\s+for\s+solving\s+standard\s+(?:easy|medium|hard|mixed)-level\s+board\s+problems/i,
  /directly\s+links\s+foundational\s+variables\s+with\s+core\s+principles/i,
  /behaves\s+in\s+direct\s+accordance\s+with\s+the\s+standard/i,
  /when\s+standard\s+parameters\s+are\s+varied\s+by\s+25%/i,
  /systematic\s+alignment\s+between\s+.+\s+and\s+.+\s+under\s+standard\s+ncert/i,
  /all\s+variables\s+must\s+conform\s+to\s+the\s+standard\s+ncert\s+scope/i,
  /have\s+been\s+excluded\s+from\s+ncert/i,
  /is\s+identical\s+in\s+every\s+respect\s+to/i,
  /complete\s+elimination\s+of\s+any\s+connection\s+between/i,
  /ceases\s+to\s+apply/i,
  /\blorem\s+ipsum\b/i,
  /\b(?:placeholder|tbd|todo|sample\s+question\s+text|question\s+text\s+here)\b/i,
  /new\s+question\s+statement\s+here/i,
];

const SCRATCHPAD_LEAK_PATTERNS: RegExp[] = [
  /\bwait,?\s*let'?s\b/i,
  /\blet'?s\s+set\s+correctindex\b/i,
  /\blet\s+me\s+recalculate\b/i,
  /\bset\s+correctindex\s+to\s+\d/i,
  /\bah,[^.!?]{0,60}\boption\s+[0-3a-d]\b/i,
  /\bactually,?\s*option\s+[0-3a-d]\b/i,
  /\bcorrectindex\s*[=:]\s*\d/i,
];

function isMeaninglessOrSyntheticText(raw: string): boolean {
  const s = String(raw || '').trim();
  if (!s) return true;
  return SYNTHETIC_MEANINGLESS_PATTERNS.some((re) => re.test(s));
}

function hasScratchpadLeak(raw: string): boolean {
  const s = String(raw || '').trim();
  if (!s) return false;
  return SCRATCHPAD_LEAK_PATTERNS.some((re) => re.test(s));
}

function doesChapterMatchSelection(questionChapter: string, selectedChapters: string[]): boolean {
  if (!Array.isArray(selectedChapters) || selectedChapters.length === 0) return true;
  const isBroad = selectedChapters.some((ch) =>
    /^(?:entire\s+class|core\s+curriculum|complete\s+cbse)/i.test(ch.trim())
  );
  if (isBroad) return true;
  const qCh = String(questionChapter || '').trim().toLowerCase();
  if (!qCh) return true;
  // Allow English skills/book prefixes
  if (/^(?:reading\s+skills|grammar|writing|hornbill|snapshots)/i.test(qCh)) return true;
  return selectedChapters.some((sel) => {
    const s = sel.trim().toLowerCase();
    if (!s) return false;
    return qCh === s || qCh.includes(s) || s.includes(qCh);
  });
}

/**
 * Deterministic structural, mathematical-key, duplicate, placeholder, chapter, and consistency audit
 * for generated quiz questions and CBSE question paper sections.
 */
export function auditGeneratedQuestions(
  rawQuestions: any[],
  opts: AuditQuizOptions = {}
): AuditQuizResult {
  const {
    isPaperMode = false,
    isEnglishPaper = false,
    defaultQuestionType = 'mcq',
    selectedChapters = ['Core Curriculum'],
    recentQuestions = [],
    strictAiAudit = true,
    marksConfig,
  } = opts;

  const validQuestions: QuizQuestion[] = [];
  const rejectedReasons: { index: number; reason: string }[] = [];
  const seenStems: string[] = [];
  const cleanRecent = Array.isArray(recentQuestions)
    ? recentQuestions.filter((r) => typeof r === 'string' && r.trim().length >= 12)
    : [];

  const countsByType: QuizQuestionCounts = {
    mcq: 0,
    short_2: 0,
    short_3: 0,
    case_study: 0,
    long_5: 0,
  };
  let totalMarks = 0;

  for (let i = 0; i < (Array.isArray(rawQuestions) ? rawQuestions.length : 0); i++) {
    const rawQ = rawQuestions[i];
    if (!rawQ || typeof rawQ !== 'object') {
      rejectedReasons.push({ index: i, reason: 'Question item is not an object.' });
      continue;
    }

    // Normalize common Gemini field aliases cleanly so valid questions aren't dropped
    const q: any = {
      ...rawQ,
      question:
        typeof rawQ.question === 'string'
          ? rawQ.question
          : typeof rawQ.questionText === 'string'
          ? rawQ.questionText
          : typeof rawQ.prompt === 'string'
          ? rawQ.prompt
          : typeof rawQ.stem === 'string'
          ? rawQ.stem
          : '',
      options: Array.isArray(rawQ.options)
        ? rawQ.options
        : Array.isArray(rawQ.choices)
        ? rawQ.choices
        : rawQ.options,
      casePassage:
        typeof rawQ.casePassage === 'string'
          ? rawQ.casePassage
          : typeof rawQ.passage === 'string'
          ? rawQ.passage
          : typeof rawQ.case_passage === 'string'
          ? rawQ.case_passage
          : typeof rawQ.sourceText === 'string'
          ? rawQ.sourceText
          : typeof rawQ.context === 'string'
          ? rawQ.context
          : '',
      subQuestions: Array.isArray(rawQ.subQuestions)
        ? rawQ.subQuestions
        : Array.isArray(rawQ.sub_questions)
        ? rawQ.sub_questions
        : Array.isArray(rawQ.parts)
        ? rawQ.parts
        : rawQ.subQuestions,
      modelAnswer:
        typeof rawQ.modelAnswer === 'string'
          ? rawQ.modelAnswer
          : typeof rawQ.model_answer === 'string'
          ? rawQ.model_answer
          : typeof rawQ.solution === 'string'
          ? rawQ.solution
          : typeof rawQ.answerKey === 'string'
          ? rawQ.answerKey
          : typeof rawQ.valuePoints === 'string'
          ? rawQ.valuePoints
          : typeof rawQ.answer === 'string'
          ? rawQ.answer
          : '',
    };

    const stem = typeof q.question === 'string' ? q.question.trim() : '';
    if (stem.length < 10 || /\[object\s+object\]/i.test(stem)) {
      rejectedReasons.push({ index: i, reason: 'Question stem is empty, too short, or malformed.' });
      continue;
    }
    if (strictAiAudit && isMeaninglessOrSyntheticText(stem)) {
      rejectedReasons.push({ index: i, reason: 'Question stem uses generic/meaningless template wording.' });
      continue;
    }

    const rawType = normalizeQuestionTypeAlias(
      typeof q.questionType === 'string'
        ? q.questionType
        : typeof q.type === 'string'
        ? q.type
        : typeof q.question_type === 'string'
        ? q.question_type
        : ''
    );
    const has4Options = Array.isArray(q.options) && q.options.length === 4;
    const hasPassageAndSubs =
      typeof q.casePassage === 'string' &&
      q.casePassage.trim().length >= 25 &&
      Array.isArray(q.subQuestions) &&
      q.subQuestions.length > 0;
    const resolvedType = rawType
      ? rawType === 'short_2' || rawType === 'short_3' || rawType === 'long_5'
        ? has4Options && !isPaperMode
          ? 'mcq'
          : rawType
        : rawType
      : hasPassageAndSubs
      ? 'case_study'
      : isPaperMode
      ? has4Options
        ? 'mcq'
        : Number(q.marks) >= 5
        ? 'long_5'
        : Number(q.marks) === 3
        ? 'short_3'
        : 'short_2'
      : has4Options
      ? 'mcq'
      : defaultQuestionType;

    // Duplicate & recent-repetition guard (compare casePassage for case studies so header doesn't falsely match)
    const dedupSample =
      resolvedType === 'case_study' && typeof q.casePassage === 'string' && q.casePassage.trim().length > 20
        ? q.casePassage.trim()
        : stem;

    if (seenStems.some((prev) => areQuestionsNearDuplicate(prev, dedupSample))) {
      rejectedReasons.push({ index: i, reason: 'Duplicate or near-duplicate question within quiz.' });
      continue;
    }
    if (strictAiAudit && cleanRecent.some((prev) => areQuestionsNearDuplicate(prev, dedupSample))) {
      rejectedReasons.push({ index: i, reason: 'Repeated recently seen question.' });
      continue;
    }

    const qId =
      typeof q.id === 'string' && q.id.trim()
        ? q.id.trim()
        : `q-${Date.now()}-${i}-${Math.random().toString(36).substring(2, 6)}`;
    const assignedChapter =
      typeof q.chapter === 'string' && q.chapter.trim()
        ? q.chapter.trim()
        : selectedChapters[i % Math.max(1, selectedChapters.length)] || 'Core Curriculum';
    if (strictAiAudit && !isEnglishPaper && typeof q.chapter === 'string' && q.chapter.trim()) {
      if (!doesChapterMatchSelection(q.chapter, selectedChapters)) {
        rejectedReasons.push({
          index: i,
          reason: `Question chapter "${q.chapter.trim()}" does not match selected chapters.`,
        });
        continue;
      }
    }
    const conceptField =
      typeof q.concept === 'string' && q.concept.trim().length >= 3 ? q.concept.trim() : undefined;

    // 1. CASE STUDY QUESTIONS
    if (resolvedType === 'case_study') {
      const passage = typeof q.casePassage === 'string' ? q.casePassage.trim() : '';
      if (passage.length < 40 || /\[object\s+object\]/i.test(passage)) {
        rejectedReasons.push({ index: i, reason: 'Case study passage is missing or too short.' });
        continue;
      }
      if (strictAiAudit && isMeaninglessOrSyntheticText(passage)) {
        rejectedReasons.push({ index: i, reason: 'Case study passage contains generic template filler.' });
        continue;
      }

      const rawSubs = Array.isArray(q.subQuestions) ? q.subQuestions : [];
      const sanitizedSubs: CaseStudySubQuestion[] = [];
      let caseMarks = 0;
      let hasBrokenSub = false;

      for (let sIdx = 0; sIdx < rawSubs.length; sIdx++) {
        const rawSq = rawSubs[sIdx];
        const sqText =
          rawSq && typeof rawSq === 'object'
            ? String(rawSq.question ?? rawSq.questionText ?? rawSq.prompt ?? '').trim()
            : '';
        if (!rawSq || typeof rawSq !== 'object' || sqText.length < 5) {
          hasBrokenSub = true;
          break;
        }
        const sq = {
          ...rawSq,
          question: sqText,
          options: Array.isArray(rawSq.options)
            ? rawSq.options
            : Array.isArray(rawSq.choices)
            ? rawSq.choices
            : rawSq.options,
          modelAnswer:
            typeof rawSq.modelAnswer === 'string'
              ? rawSq.modelAnswer
              : typeof rawSq.model_answer === 'string'
              ? rawSq.model_answer
              : typeof rawSq.answer === 'string'
              ? rawSq.answer
              : '',
        };
        const sqMarks = Number(sq.marks) > 0 ? Number(sq.marks) : 1;
        const sqHasMcqOpts = Array.isArray(sq.options) && sq.options.length === 4;

        if (sqHasMcqOpts) {
          const sqExplanationCheck = checkExplanationConsistency(sq);
          if (!sqExplanationCheck.consistent) {
            hasBrokenSub = true;
            break;
          }
          const validatedSubMcq = validateAndNormalizeMCQ(
            {
              ...sq,
              marks: sqMarks,
              chapter: assignedChapter,
              questionType: 'mcq',
            },
            `sq-${qId}-${sIdx}`,
            { shuffle: true }
          );
          if (!validatedSubMcq.valid || !validatedSubMcq.question) {
            hasBrokenSub = true;
            break;
          }
          caseMarks += sqMarks;
          sanitizedSubs.push({
            id: `sq-${qId}-${sIdx}`,
            subNumber: sq.subNumber || `(${sIdx + 1})`,
            question: validatedSubMcq.question.question,
            questionType: 'mcq',
            options: validatedSubMcq.options,
            optionItems: validatedSubMcq.optionItems,
            correctIndex: validatedSubMcq.correctIndex,
            correctOptionId: validatedSubMcq.correctOptionId,
            correctAnswerText: validatedSubMcq.correctAnswerText,
            modelAnswer: validatedSubMcq.correctAnswerText,
            marks: sqMarks,
            explanation: sanitizeExplanationAfterShuffle(
              validatedSubMcq.question.explanation,
              validatedSubMcq.correctAnswerText || ''
            ),
          });
        } else {
          const modelAns =
            typeof sq.modelAnswer === 'string' && sq.modelAnswer.trim().length >= 3
              ? sq.modelAnswer.trim()
              : '';
          if (strictAiAudit && !modelAns && !isEnglishPaper) {
            hasBrokenSub = true;
            break;
          }
          caseMarks += sqMarks;
          sanitizedSubs.push({
            id: `sq-${qId}-${sIdx}`,
            subNumber: sq.subNumber || `(${sIdx + 1})`,
            question: sq.question.trim(),
            questionType: 'written',
            marks: sqMarks,
            modelAnswer: modelAns || 'Evaluated as per CBSE marking scheme.',
            explanation:
              typeof sq.explanation === 'string' && sq.explanation.trim()
                ? sq.explanation.trim()
                : 'Evaluated as per CBSE marking scheme.',
          });
        }
      }

      if (hasBrokenSub || sanitizedSubs.length === 0) {
        rejectedReasons.push({
          index: i,
          reason: 'Case study contains invalid, contradictory, or missing sub-questions.',
        });
        continue;
      }

      const syncedCaseMarks = Math.round(caseMarks * 10) / 10;
      seenStems.push(dedupSample);
      totalMarks += syncedCaseMarks;
      countsByType.case_study += 1;

      validQuestions.push({
        id: qId,
        question: stem,
        casePassage: passage,
        subQuestions: sanitizedSubs,
        marks: syncedCaseMarks,
        points: syncedCaseMarks * 10,
        explanation:
          typeof q.explanation === 'string' && q.explanation.trim()
            ? q.explanation.trim()
            : 'Comprehensive case study evaluation per CBSE marking rubric.',
        chapter: assignedChapter,
        questionType: 'case_study',
        ...(conceptField ? { concept: conceptField } : {}),
        ...(q.section ? { section: String(q.section).trim() } : {}),
      });
      continue;
    }

    // 2. MCQ QUESTIONS (including assertion-reason or numerical MCQs with 4 options)
    if (resolvedType === 'mcq' || has4Options) {
      if (strictAiAudit && hasScratchpadLeak(String(q.explanation || ''))) {
        rejectedReasons.push({
          index: i,
          reason: 'MCQ explanation contains internal self-correction/scratchpad contradicting the answer key.',
        });
        continue;
      }
      const preCheck = checkExplanationConsistency(q);
      if (!preCheck.consistent) {
        rejectedReasons.push({ index: i, reason: preCheck.reason || 'Explanation contradicts correctIndex.' });
        continue;
      }

      const configuredMcqMarks = Number(marksConfig?.mcq) > 0 ? Number(marksConfig?.mcq) : 1;
      const qMarks = Number(q.marks) > 0 ? Number(q.marks) : configuredMcqMarks;

      const validated = validateAndNormalizeMCQ(
        {
          ...q,
          marks: qMarks,
          chapter: assignedChapter,
          questionType:
            resolvedType === 'short_2' || resolvedType === 'short_3' || resolvedType === 'long_5'
              ? 'mcq'
              : resolvedType || 'mcq',
        },
        qId,
        { shuffle: true }
      );

      if (!validated.valid || !validated.question) {
        rejectedReasons.push({ index: i, reason: validated.reason || 'Invalid MCQ structure or answer key.' });
        continue;
      }

      // Only reject index/text conflict when correctAnswerText didn't cleanly resolve to an option;
      // if correctAnswerText explicitly matched an option (often 0-based vs 1-based index drift by LLM),
      // validateAndNormalizeMCQ already synchronized correctIndex to textMatchIdx accurately.
      if (strictAiAudit && validated.hasIndexTextMismatch && !validated.correctAnswerText) {
        rejectedReasons.push({
          index: i,
          reason: 'AI supplied conflicting correctIndex and correctAnswerText.',
        });
        continue;
      }

      if (strictAiAudit && Array.isArray(validated.options) && validated.options.some((o) => isMeaninglessOrSyntheticText(o))) {
        rejectedReasons.push({ index: i, reason: 'MCQ option contains generic/meaningless template wording.' });
        continue;
      }

      const rawExp = typeof q.explanation === 'string' ? q.explanation.trim() : '';
      if (strictAiAudit && rawExp.length < 8) {
        rejectedReasons.push({ index: i, reason: 'MCQ explanation is missing or too brief to verify correctness.' });
        continue;
      }

      const finalQuestion: QuizQuestion = {
        ...validated.question,
        explanation: sanitizeExplanationAfterShuffle(
          validated.question.explanation,
          validated.correctAnswerText || ''
        ),
        ...(conceptField ? { concept: conceptField } : {}),
        ...(q.section ? { section: String(q.section).trim() } : {}),
      };

      seenStems.push(dedupSample);
      totalMarks += qMarks;
      countsByType[getBucketType(finalQuestion.questionType)] += 1;
      validQuestions.push(finalQuestion);
      continue;
    }

    // 3. WRITTEN QUESTIONS (short_2, short_3, long_5)
    const fallbackMarks =
      resolvedType === 'short_2'
        ? Number(marksConfig?.short_2) || 2
        : resolvedType === 'short_3'
        ? Number(marksConfig?.short_3) || 3
        : resolvedType === 'long_5'
        ? Number(marksConfig?.long_5) || 5
        : 2;
    const qMarks = Number(q.marks) > 0 ? Number(q.marks) : fallbackMarks;
    const rawModelAns = typeof q.modelAnswer === 'string' ? q.modelAnswer.trim() : '';
    const fallbackAns =
      typeof q.answer === 'string' && q.answer.trim()
        ? q.answer.trim()
        : typeof q.explanation === 'string' && q.explanation.trim()
        ? q.explanation.trim()
        : '';
    const effectiveModelAns = rawModelAns || fallbackAns;

    if (strictAiAudit && !isEnglishPaper && effectiveModelAns.length < 12) {
      rejectedReasons.push({ index: i, reason: 'Written question is missing a substantive model answer.' });
      continue;
    }
    if (/\[object\s+object\]/i.test(effectiveModelAns) || (strictAiAudit && isMeaninglessOrSyntheticText(effectiveModelAns))) {
      rejectedReasons.push({ index: i, reason: 'Written question model answer is malformed or generic filler.' });
      continue;
    }

    seenStems.push(dedupSample);
    totalMarks += qMarks;
    countsByType[getBucketType(resolvedType)] += 1;

    validQuestions.push({
      id: qId,
      question: stem,
      marks: qMarks,
      points: qMarks * 10,
      modelAnswer: effectiveModelAns || 'Detailed answer as per NCERT syllabus.',
      rubric:
        typeof q.rubric === 'string' && q.rubric.trim()
          ? q.rubric.trim()
          : `${qMarks} marks based on step-wise NCERT accuracy.`,
      explanation:
        typeof q.explanation === 'string' && q.explanation.trim()
          ? q.explanation.trim()
          : 'Evaluated according to CBSE marking scheme.',
      chapter: assignedChapter,
      questionType: resolvedType as any,
      ...(conceptField ? { concept: conceptField } : {}),
      ...(q.section ? { section: String(q.section).trim() } : {}),
    });
  }

  return {
    validQuestions,
    rejectedReasons,
    totalMarks: Math.round(totalMarks * 10) / 10,
    countsByType,
  };
}
