import type { CaseStudySubQuestion, Quiz, QuizQuestion } from '../types/index.ts';
import { getSubjectClassLevel } from '../data/cbseSyllabus.ts';

export interface PaperQuestionEntry {
  questionNumber: number;
  displayNumber: string; // e.g., "Q1"
  marks: number;
  question: QuizQuestion;
  subQuestions: Array<CaseStudySubQuestion & { displayLabel: string }>;
}

export interface PaperSectionModel {
  id: string;
  title: string;
  summary: string;
  questionCount: number;
  totalMarks: number;
  questions: PaperQuestionEntry[];
}

export interface PaperCountsByType {
  [key: string]: number;
  mcq: number;
  short_2: number;
  short_3: number;
  case_study: number;
  long_5: number;
}

export interface PaperQualityReport {
  requestedCount: number;
  validatedCount: number;
  rejectedCount: number;
  shortfallCount: number;
  verificationStatus: 'completed' | 'partial' | 'unavailable' | 'local_verification';
  verificationNote?: string;
  chapterGroundingNote?: string;
  phases?: string[];
  rejectionSamples?: string[];
}

export interface CanonicalPaperModel {
  subject: string;
  classLabel: string; // e.g., "Class 11" or "Class 12"
  classSlug: string; // e.g., "Class11" or "Class12"
  stream: string;
  examName: string;
  examDate: string;
  durationMinutes: number;
  generalInstructions: string[];
  sections: PaperSectionModel[];
  flatQuestions: PaperQuestionEntry[];
  totalQuestions: number;
  totalMarks: number;
  countsByType: PaperCountsByType;
  sectionMarksMatchTotal: boolean;
  sectionCountMatchesTotal: boolean;
  isNumberingSequential: boolean;
  qualityReport?: PaperQualityReport;
}

export interface PaperDownloadValidationResult {
  valid: boolean;
  errors: string[];
}

let filenameSequenceCounter = 0;

/**
 * Returns the authoritative marks value for a single question.
 * For case studies with sub-questions, always sums sub-question marks so parent & children stay in sync.
 */
export function getSingleQuestionMarks(q: QuizQuestion): number {
  if (!q) return 0;
  if (q.questionType === 'case_study' && Array.isArray(q.subQuestions) && q.subQuestions.length > 0) {
    const sum = q.subQuestions.reduce((sSum, sq) => {
      const m = Number(sq?.marks);
      return sSum + (Number.isFinite(m) && m > 0 ? m : 1);
    }, 0);
    return Math.round(sum * 10) / 10;
  }
  const explicitMarks = Number(q.marks);
  if (Number.isFinite(explicitMarks) && explicitMarks > 0) {
    return Math.round(explicitMarks * 10) / 10;
  }
  if (typeof q.points === 'number' && Number.isFinite(q.points) && q.points > 0) {
    return Math.max(1, Math.round(q.points / 10));
  }
  if (q.questionType === 'short_2' || q.questionType === 'fill_in') return 2;
  if (q.questionType === 'short_3') return 3;
  if (q.questionType === 'case_study') return 4;
  if (q.questionType === 'long_5') return 5;
  return 1;
}

/**
 * Calculates the authoritative total marks of a question paper strictly from its actual final questions.
 */
export function calculatePaperTotalMarks(questions: QuizQuestion[] = []): number {
  if (!Array.isArray(questions) || questions.length === 0) return 0;
  const sum = questions.reduce((acc, q) => {
    if (!q || typeof q.question !== 'string' || !q.question.trim()) return acc;
    return acc + getSingleQuestionMarks(q);
  }, 0);
  return Math.round(sum * 10) / 10;
}

/**
 * Resolves the canonical class label ("Class 11" / "Class 12") dynamically from quiz metadata and subject.
 */
export function resolvePaperClassInfo(
  rawClassLevel?: string,
  subject?: string
): { classLabel: string; classSlug: string } {
  const raw = String(rawClassLevel || '').trim();
  const numMatch = raw.match(/(\d{1,2})/);
  if (numMatch && numMatch[1]) {
    const n = numMatch[1];
    return { classLabel: `Class ${n}`, classSlug: `Class${n}` };
  }
  if (subject) {
    const level = getSubjectClassLevel(subject); // 'Class 11' | 'Class 12'
    return {
      classLabel: level,
      classSlug: level.replace(/\s+/g, ''),
    };
  }
  return { classLabel: 'Class 11', classSlug: 'Class11' };
}

/**
 * Normalizes a sub-question label (e.g. "(i)", "(ii)", "(a)", "(b)") without confusing it with main question numbers.
 */
export function normalizeSubQuestionLabel(rawLabel: string | undefined, index: number): string {
  const roman = ['i', 'ii', 'iii', 'iv', 'v', 'vi', 'vii', 'viii', 'ix', 'x'];
  const trimmed = String(rawLabel || '').trim();
  if (/^\(?[ivxlcdm]+\)?\.?$/i.test(trimmed)) {
    const core = trimmed.replace(/[().]/g, '').toLowerCase();
    return `(${core})`;
  }
  if (/^\(?[a-z]\)?\.?$/i.test(trimmed)) {
    const core = trimmed.replace(/[().]/g, '').toLowerCase();
    return `(${core})`;
  }
  if (/^\(\d+\)$/.test(trimmed)) {
    return trimmed;
  }
  const fallback = roman[index] || String(index + 1);
  return `(${fallback})`;
}

function normalizeExplicitSectionTitle(rawSection: string): string {
  const trimmed = rawSection.trim();
  const upper = trimmed.toUpperCase();
  if (upper === 'A' || upper === 'SECTION A') {
    return 'SECTION A — READING SKILLS';
  }
  if (upper === 'B' || upper === 'SECTION B') {
    return 'SECTION B — GRAMMAR & CREATIVE WRITING SKILLS';
  }
  if (upper === 'C' || upper === 'SECTION C') {
    return 'SECTION C — LITERATURE TEXTBOOKS & SUPPLEMENTARY READING';
  }
  if (upper === 'D' || upper === 'SECTION D') {
    return 'SECTION D — CASE STUDY / SOURCE-BASED QUESTIONS';
  }
  if (upper === 'E' || upper === 'SECTION E') {
    return 'SECTION E — LONG ANSWER QUESTIONS';
  }
  return trimmed;
}

function bucketTypeForCount(q: QuizQuestion): keyof PaperCountsByType {
  const t = q.questionType;
  if (t === 'short_2' || t === 'fill_in') return 'short_2';
  if (t === 'short_3') return 'short_3';
  if (t === 'case_study') return 'case_study';
  if (t === 'long_5' || t === 'numerical' || t === 'conceptual') return 'long_5';
  return 'mcq';
}

export interface LegacyPaperSectionGroup {
  id: string;
  title: string;
  summary: string;
  totalMarks: number;
  questions: QuizQuestion[];
}

/**
 * Canonical section grouping shared by Preview, PDF, Server, and Review Modal.
 * Ensures zero omissions and identical displayed order everywhere.
 */
export function groupQuestionsIntoPaperSections(questions: QuizQuestion[] = []): LegacyPaperSectionGroup[] {
  if (!Array.isArray(questions) || questions.length === 0) return [];

  const validQuestions = questions.filter((q) => q && typeof q.question === 'string' && q.question.trim().length > 0);
  if (validQuestions.length === 0) return [];

  const hasExplicitSections = validQuestions.some((q) => typeof q.section === 'string' && q.section.trim().length > 0);

  if (hasExplicitSections) {
    const sectionMap = new Map<string, QuizQuestion[]>();
    for (const q of validQuestions) {
      const rawSec = typeof q.section === 'string' && q.section.trim() ? q.section.trim() : 'GENERAL SECTION';
      const normTitle = normalizeExplicitSectionTitle(rawSec);
      if (!sectionMap.has(normTitle)) {
        sectionMap.set(normTitle, []);
      }
      sectionMap.get(normTitle)!.push(q);
    }

    const groups: LegacyPaperSectionGroup[] = [];
    let idx = 0;
    for (const [title, secQuestions] of sectionMap.entries()) {
      idx += 1;
      const secMarks = calculatePaperTotalMarks(secQuestions);
      const cleanTitle = title.replace(/\s*\(\d+(?:\.\d+)?\s*Marks?\)\s*$/i, '').trim();
      const summary = `[${secQuestions.length} ${secQuestions.length === 1 ? 'Q' : 'Qs'} • ${secMarks} Marks]`;
      groups.push({
        id: `sec-explicit-${idx}`,
        title: cleanTitle || title,
        summary,
        totalMarks: secMarks,
        questions: secQuestions,
      });
    }
    return groups;
  }

  const placedKeys = new Set<string>();
  const takeMatching = (predicate: (q: QuizQuestion) => boolean): QuizQuestion[] => {
    const matched: QuizQuestion[] = [];
    validQuestions.forEach((q, i) => {
      const key = `${q.id || 'q'}::${i}`;
      if (!placedKeys.has(key) && predicate(q)) {
        placedKeys.add(key);
        matched.push(q);
      }
    });
    return matched;
  };

  const mcqQuestions = takeMatching(
    (q) =>
      q.questionType === 'mcq' ||
      q.questionType === 'assertion_reason' ||
      ((!q.questionType || q.questionType === 'mixed') && Array.isArray(q.options) && q.options.length >= 2)
  );
  const short2Questions = takeMatching((q) => q.questionType === 'short_2' || q.questionType === 'fill_in');
  const short3Questions = takeMatching((q) => q.questionType === 'short_3');
  const caseStudyQuestions = takeMatching((q) => q.questionType === 'case_study');
  const long5Questions = takeMatching(
    (q) => q.questionType === 'long_5' || q.questionType === 'numerical' || q.questionType === 'conceptual'
  );
  const remainingQuestions = takeMatching(() => true);

  const rawBuckets: { title: string; list: QuizQuestion[] }[] = [
    { title: 'SECTION A — MULTIPLE CHOICE QUESTIONS', list: mcqQuestions },
    { title: 'SECTION B — SHORT ANSWER QUESTIONS (TYPE I)', list: short2Questions },
    { title: 'SECTION C — SHORT ANSWER QUESTIONS (TYPE II)', list: short3Questions },
    { title: 'SECTION D — CASE STUDY / SOURCE-BASED QUESTIONS', list: caseStudyQuestions },
    { title: 'SECTION E — LONG ANSWER QUESTIONS', list: long5Questions },
    { title: 'ADDITIONAL ASSESSMENT QUESTIONS', list: remainingQuestions },
  ];

  return rawBuckets
    .filter((b) => b.list.length > 0)
    .map((b, idx) => {
      const secMarks = calculatePaperTotalMarks(b.list);
      return {
        id: `sec-std-${idx + 1}`,
        title: b.title,
        summary: `[${b.list.length} ${b.list.length === 1 ? 'Q' : 'Qs'} • ${secMarks} Marks]`,
        totalMarks: secMarks,
        questions: b.list,
      };
    });
}

/**
 * SINGLE SOURCE OF TRUTH for any question paper.
 * Computes sequential main numbering (Q1..QN), sub-question labels, section-wise counts & marks,
 * total question count, total marks, and structural consistency checks from one validated array.
 */
export function buildCanonicalPaperModel(quiz: Quiz): CanonicalPaperModel {
  const safeQuestions = Array.isArray(quiz?.questions)
    ? quiz.questions.filter((q) => q && typeof q.question === 'string' && q.question.trim().length > 0)
    : [];

  const subject = String(quiz?.subject || 'Academic Assessment').trim();
  const { classLabel, classSlug } = resolvePaperClassInfo(quiz?.classLevel, subject);
  const stream = String(quiz?.stream || 'ALL').trim();
  const paperConfig = quiz?.paperConfig || {};
  const examName = String(paperConfig.examName || quiz?.title || `${subject} Sample Paper`).trim();
  const examDate =
    paperConfig.examDate ||
    new Date(quiz?.createdAt || Date.now()).toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  const durationMinutes =
    Number(paperConfig.durationMinutes) > 0
      ? Number(paperConfig.durationMinutes)
      : Math.max(15, Math.round((Number(quiz?.timeLimitSeconds) || 5400) / 60));

  const legacySections = groupQuestionsIntoPaperSections(safeQuestions);
  const flatQuestions: PaperQuestionEntry[] = [];
  const countsByType: PaperCountsByType = {
    mcq: 0,
    short_2: 0,
    short_3: 0,
    case_study: 0,
    long_5: 0,
  };

  let runningNumber = 0;
  const sections: PaperSectionModel[] = legacySections.map((sec) => {
    const entries: PaperQuestionEntry[] = sec.questions.map((rawQ) => {
      runningNumber += 1;
      const marks = getSingleQuestionMarks(rawQ);
      const normalizedSubs = Array.isArray(rawQ.subQuestions)
        ? rawQ.subQuestions.map((sq, sIdx) => ({
            ...sq,
            marks: Number(sq?.marks) > 0 ? Number(sq.marks) : 1,
            displayLabel: normalizeSubQuestionLabel(sq?.subNumber, sIdx),
          }))
        : [];
      const syncedQ: QuizQuestion = {
        ...rawQ,
        questionNumber: runningNumber,
        marks,
        points: marks * 10,
        ...(normalizedSubs.length > 0 ? { subQuestions: normalizedSubs } : {}),
      };
      countsByType[bucketTypeForCount(syncedQ)] += 1;
      const entry: PaperQuestionEntry = {
        questionNumber: runningNumber,
        displayNumber: `Q${runningNumber}`,
        marks,
        question: syncedQ,
        subQuestions: normalizedSubs,
      };
      flatQuestions.push(entry);
      return entry;
    });

    const secMarks = Math.round(entries.reduce((sum, e) => sum + e.marks, 0) * 10) / 10;
    return {
      id: sec.id,
      title: sec.title,
      summary: `[${entries.length} ${entries.length === 1 ? 'Q' : 'Qs'} • ${secMarks} Marks]`,
      questionCount: entries.length,
      totalMarks: secMarks,
      questions: entries,
    };
  });

  const totalQuestions = flatQuestions.length;
  const totalMarks = Math.round(flatQuestions.reduce((sum, e) => sum + e.marks, 0) * 10) / 10;
  const sumSectionMarks = Math.round(sections.reduce((sum, s) => sum + s.totalMarks, 0) * 10) / 10;
  const sumSectionCounts = sections.reduce((sum, s) => sum + s.questionCount, 0);
  const isNumberingSequential = flatQuestions.every((e, i) => e.questionNumber === i + 1);

  const defaultInstructions = [
    'All questions are compulsory. Internal choice is provided where indicated.',
    `This question paper contains ${totalQuestions} ${totalQuestions === 1 ? 'question' : 'questions'} across ${sections.length} ${sections.length === 1 ? 'section' : 'sections'}.`,
    'Marks are indicated against each question. Show clear steps and proper units where required.',
    'Use of calculators or unauthorized electronic devices is strictly prohibited.',
  ];
  const rawInstructions =
    Array.isArray(paperConfig.generalInstructions) && paperConfig.generalInstructions.length > 0
      ? paperConfig.generalInstructions
      : defaultInstructions;

  // Keep any dynamic "contains X questions" wording synchronized with the actual validated totalQuestions
  const generalInstructions = rawInstructions.map((line) =>
    String(line || '')
      .trim()
      .replace(/contains\s+\d+\s+questions/i, `contains ${totalQuestions} ${totalQuestions === 1 ? 'question' : 'questions'}`)
  );

  return {
    subject,
    classLabel,
    classSlug,
    stream,
    examName,
    examDate,
    durationMinutes,
    generalInstructions,
    sections,
    flatQuestions,
    totalQuestions,
    totalMarks,
    countsByType,
    sectionMarksMatchTotal: Math.abs(sumSectionMarks - totalMarks) < 0.001,
    sectionCountMatchesTotal: sumSectionCounts === totalQuestions,
    isNumberingSequential,
    qualityReport: quiz?.qualityReport,
  };
}

function slugifySegment(raw: string, maxLen = 28): string {
  const cleaned = String(raw || '')
    .replace(/[^a-zA-Z0-9]+/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_+|_+$/g, '');
  if (!cleaned) return '';
  if (cleaned.length <= maxLen) return cleaned;
  return cleaned.slice(0, maxLen).replace(/_+$/g, '');
}

/**
 * Generates a readable, sanitized, globally unique filename for every generated/downloaded question paper PDF.
 * Format: NEXORA_Class11_Physics_Units_and_Measurements_20270102_103045_A3F9_Question_Paper.pdf
 */
export function generateUniquePaperFilename(
  quiz: Quiz,
  options: { includeAnswerKey?: boolean; timestamp?: number; uniqueToken?: string } = {}
): string {
  const { classSlug } = resolvePaperClassInfo(quiz?.classLevel, quiz?.subject);
  const subjectSlug = slugifySegment(quiz?.subject || 'Exam', 24) || 'Exam';

  // Determine concise chapter/topic or exam-title segment
  const chapters = Array.isArray(quiz?.chapters)
    ? quiz.chapters.map((c) => String(c || '').trim()).filter(Boolean)
    : [];
  let scopeSlug = '';
  const examSlug = slugifySegment(quiz?.paperConfig?.examName || quiz?.title || '', 28);

  if (chapters.length === 1) {
    scopeSlug = slugifySegment(chapters[0], 26);
  } else if (chapters.length > 1) {
    const first = slugifySegment(chapters[0], 16);
    scopeSlug = first ? `${first}_${chapters.length}Ch` : `${chapters.length}Chapters`;
  } else if (quiz?.chapter && quiz.chapter.trim()) {
    const splitCh = quiz.chapter.split(',').map((s) => s.trim()).filter(Boolean);
    scopeSlug =
      splitCh.length > 1
        ? `${splitCh.length}Chapters`
        : slugifySegment(splitCh[0], 26);
  }

  // Keep distinct exam title segment when informative and not redundant with subject/chapter
  const parts: string[] = ['NEXORA', classSlug, subjectSlug];
  if (scopeSlug && scopeSlug.toLowerCase() !== subjectSlug.toLowerCase()) {
    parts.push(scopeSlug);
  }
  if (
    examSlug &&
    examSlug.toLowerCase() !== subjectSlug.toLowerCase() &&
    examSlug.toLowerCase() !== scopeSlug.toLowerCase() &&
    !scopeSlug.toLowerCase().includes(examSlug.toLowerCase()) &&
    parts.join('_').length < 62
  ) {
    parts.push(examSlug);
  }

  const now = new Date(options.timestamp ?? Date.now());
  const pad2 = (n: number) => String(n).padStart(2, '0');
  const datePart = `${now.getFullYear()}${pad2(now.getMonth() + 1)}${pad2(now.getDate())}`;
  const timePart = `${pad2(now.getHours())}${pad2(now.getMinutes())}${pad2(now.getSeconds())}`;

  filenameSequenceCounter = (filenameSequenceCounter + 1) % 1296; // 36^2
  const seqChar = filenameSequenceCounter.toString(36).toUpperCase().padStart(2, '0');
  const randHex = Math.floor(Math.random() * 65536)
    .toString(16)
    .toUpperCase()
    .padStart(4, '0');
  const uniqueId = options.uniqueToken
    ? slugifySegment(options.uniqueToken, 8).toUpperCase()
    : `${seqChar}${randHex.slice(0, 2)}`;

  const suffix = options.includeAnswerKey ? 'Answer_Key' : 'Question_Paper';
  parts.push(datePart, timePart, uniqueId, suffix);

  return `${parts.join('_')}.pdf`;
}

/**
 * Validates the canonical paper model and filename immediately before building/downloading a PDF.
 */
export function validatePaperBeforeDownload(
  model: CanonicalPaperModel,
  filename: string
): PaperDownloadValidationResult {
  const errors: string[] = [];
  if (!model || model.totalQuestions <= 0) {
    errors.push('Question paper contains no valid questions.');
  }
  if (!model.isNumberingSequential) {
    errors.push('Question numbering is not sequential starting from Q1.');
  }
  if (!model.sectionCountMatchesTotal) {
    errors.push('Section-wise question counts do not match the total question count.');
  }
  if (!model.sectionMarksMatchTotal) {
    errors.push('Section-wise marks do not sum to the total marks.');
  }
  if (model.totalMarks <= 0) {
    errors.push('Total marks must be greater than 0.');
  }
  for (const entry of model.flatQuestions) {
    if (!entry.question.question || !entry.question.question.trim()) {
      errors.push(`Question Q${entry.questionNumber} has empty text.`);
    }
    if (!Number.isFinite(entry.marks) || entry.marks <= 0) {
      errors.push(`Question Q${entry.questionNumber} has invalid marks.`);
    }
  }
  const cleanName = String(filename || '').trim();
  if (!cleanName || !cleanName.toLowerCase().endsWith('.pdf') || /[^a-zA-Z0-9._-]/.test(cleanName)) {
    errors.push('Generated PDF filename is invalid or unsanitized.');
  }
  return { valid: errors.length === 0, errors };
}
