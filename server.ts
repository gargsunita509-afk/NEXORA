import express from 'express';
import { GoogleGenAI } from '@google/genai';
import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import { validateAndNormalizeMCQ } from './src/utils/mcqValidator.ts';
import {
  auditGeneratedQuestions,
  extractJsonObject,
  type QuizQuestionCounts,
} from './src/utils/quizVerification.ts';
import { CBSE_CURRICULUM, getChaptersForSubject } from './src/data/cbseSyllabus.ts';
import { registerStaffBackendRoutes } from './src/server/staffBackend.ts';
import {
  synthesizeCbseAssessment,
  synthesizeRegeneratedQuestion,
  synthesizeAcademicChatReply,
} from './src/utils/cbsePaperSynthesizer.ts';
import {
  buildQuestionPaperPdfDocument,
  buildTimetablePdfDocument,
  decodeCompactQuizSpec,
} from './src/utils/pdfGenerator.ts';
import {
  buildCanonicalPaperModel,
  generateUniquePaperFilename,
} from './src/utils/paperDocument.ts';

dotenv.config();
process.env.DISABLE_HMR = 'true';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json({ limit: '10mb' }));

// Global CORS middleware for all /api/* routes so installed Android APK WebView (file:// / Origin: null)
// and published web clients can call Gemini quiz generation, health, and sync endpoints seamlessly.
app.use('/api', (req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
  res.setHeader(
    'Access-Control-Allow-Headers',
    'Content-Type, Authorization, Accept, Cache-Control, Pragma, X-Requested-With, X-Nexora-Role'
  );
  if (req.method === 'OPTIONS') {
    return res.sendStatus(204);
  }
  next();
});

// Health / status endpoint for Gemini configuration
app.get('/api/health', (_req, res) => {
  const apiKey = process.env.GEMINI_API_KEY;
  const isConfigured = Boolean(apiKey && apiKey.trim() !== '' && apiKey !== 'MY_GEMINI_API_KEY');
  res.json({
    status: 'ok',
    geminiConfigured: isConfigured,
    school: 'THE ABHINAV SCHOOL',
    class: 'CLASS 11TH',
    timetableReadOnly: true,
    timestamp: new Date().toISOString()
  });
});

// Enforce backend read-only access on timetable endpoints
app.all(['/api/timetable*', '/api/schedule*'], (req, res, next) => {
  if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method)) {
    return res.status(403).json({
      error: 'Forbidden: Timetable is permanently read-only. Schedule modifications are not permitted.',
      code: 'TIMETABLE_READ_ONLY',
    });
  }
  next();
});

// Gemini chat endpoint
app.post('/api/gemini/chat', async (req, res) => {
  const { prompt, history } = req.body || {};
  if (!prompt || typeof prompt !== 'string' || !prompt.trim()) {
    return res.status(400).json({ error: 'A valid text prompt is required.' });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey.trim() === '' || apiKey === 'MY_GEMINI_API_KEY') {
    const synthesized = synthesizeAcademicChatReply(req.body);
    return res.status(synthesized.status).json(synthesized.body);
  }

  try {
    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
    const systemInstruction = `You are NEXSOLVE, the smart command-center academic copilot for The Abhinav School (Class 11th).
You support students across all four streams:
- PCM (Physics, Chemistry, Mathematics)
- PCB (Physics, Chemistry, Biology)
- Commerce (Economics, Accountancy, Business Studies)
- Humanities (Economics, History, Political Science, Geography)
- Common & Elective Subjects: English, Physical Education (Code 048), Artificial Intelligence (Code 843), Fine Arts (Painting, Code 049).

OFFICIAL CBSE CURRICULUM ALLOCATION RULES:
1. Physical Education (PE, Code 048), Artificial Intelligence (AI, Code 843), and Fine Arts (Painting, Code 049) STRICTLY follow the official CBSE Class 12 NCERT / Skill curriculum (Academic Session 2024-25 / 2025-26).
   - PE Class 12: Management of Sporting Events, Yoga for Lifestyle Disease, CWSN, Sports Nutrition, Test & Measurement, Physiology & Injuries, Biomechanics, Psychology, Training in Sports.
   - AI Class 12: Advanced Python & Data Structures, Data Science Methodology, Computer Vision & CNNs, Data Mining, Big Data Analytics, Neural Networks & Backprop, Generative AI & LLMs, Capstone Project.
   - Fine Arts Class 12: Rajasthani, Pahari, Mughal, and Deccani Schools of Miniature Painting, Bengal School, Modern Trends in Indian Art.
2. All other subjects (Physics, Chemistry, Mathematics, Biology, English, Accountancy, Business Studies, Economics, History, Political Science, Geography) STRICTLY follow the official CBSE Class 11 NCERT curriculum.

Provide concise, accurate, encouraging, and structured educational guidance grounded strictly in the official prescribed syllabus for that subject.
Use clean markdown with headers, bullet points, and LaTeX-style or clear math expressions where relevant.`;

    const contents: any[] = [];
    if (Array.isArray(history) && history.length > 0) {
      for (const item of history.slice(-6)) {
        if (item.text && typeof item.text === 'string') {
          contents.push({
            role: item.role === 'user' ? 'user' : 'model',
            parts: [{ text: item.text }]
          });
        }
      }
    }

    contents.push({
      role: 'user',
      parts: [{ text: prompt.trim() }]
    });

    // Robust generation with candidate model fallback across active Gemini models
    let reply = '';
    const CHAT_MODELS = ['gemini-3.5-flash-lite', 'gemini-3.1-flash-lite', 'gemini-4-hydrogen'];

    for (const model of CHAT_MODELS) {
      try {
        const chatConfig: Record<string, any> = { systemInstruction };
        if (!model.startsWith('gemini-4')) {
          chatConfig.temperature = 0.7;
        }
        const response = await withModelTimeout(
          ai.models.generateContent({
            model,
            contents,
            config: chatConfig,
          }),
          18000
        );
        if (response && response.text) {
          reply = response.text;
          break;
        }
      } catch (chatErr: any) {
        console.warn(`[Gemini Chat] Model ${model} unavailable: ${chatErr?.message || chatErr}. Trying fallback...`);
      }
    }

    if (!reply) {
      const synthesized = synthesizeAcademicChatReply(req.body);
      return res.status(synthesized.status).json(synthesized.body);
    }

    return res.json({ reply });
  } catch (err: any) {
    console.error('Gemini server error:', err);
    const synthesized = synthesizeAcademicChatReply(req.body);
    return res.status(synthesized.status).json(synthesized.body);
  }
});

// Candidate models for quiz & question paper generation:
// gemini-3.5-flash-lite is the active fast model verified for low latency (~1s).
const CANDIDATE_MODELS = [
  'gemini-3.5-flash-lite',
];

const modelCooldownUntil = new Map<string, number>();

function withModelTimeout<T>(promise: Promise<T>, timeoutMs: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error(`Gemini model request timed out after ${timeoutMs}ms`));
    }, timeoutMs);
    promise
      .then((val) => {
        clearTimeout(timer);
        resolve(val);
      })
      .catch((err) => {
        clearTimeout(timer);
        reject(err);
      });
  });
}

async function runWithConcurrency<T>(
  tasks: (() => Promise<T>)[],
  concurrency = 3
): Promise<T[]> {
  const results: T[] = new Array(tasks.length);
  let nextIdx = 0;
  const workerCount = Math.min(Math.max(1, concurrency), tasks.length);

  await Promise.all(
    Array.from({ length: workerCount }, async () => {
      while (true) {
        const current = nextIdx++;
        if (current >= tasks.length) break;
        results[current] = await tasks[current]();
      }
    })
  );

  return results;
}

async function generateWithModelFallback(
  ai: GoogleGenAI,
  prompt: string,
  systemInstruction?: string,
  timeoutMs = 18000,
  temperature = 0.35,
  preferredModel?: string,
  expectJsonObject = true
) {
  let lastError: any = null;
  const now = Date.now();
  const baseOrder = preferredModel && CANDIDATE_MODELS.includes(preferredModel)
    ? [preferredModel, ...CANDIDATE_MODELS.filter((m) => m !== preferredModel)]
    : CANDIDATE_MODELS;

  const activeCandidates = baseOrder.filter((m) => (modelCooldownUntil.get(m) || 0) <= now);
  const modelsToTry = activeCandidates.length > 0 ? activeCandidates : baseOrder;

  for (const model of modelsToTry) {
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const config: Record<string, any> = {
          ...(systemInstruction ? { systemInstruction } : {}),
        };
        if (!model.startsWith('gemini-4')) {
          config.temperature = temperature;
        }

        const response = await withModelTimeout(
          ai.models.generateContent({
            model,
            contents: [{ role: 'user', parts: [{ text: prompt }] }],
            config,
          }),
          timeoutMs
        );
        if (response && response.text) {
          let parsed: any = null;
          if (expectJsonObject) {
            parsed = extractJsonObject(response.text);
          }
          modelCooldownUntil.delete(model);
          return { text: response.text, parsed, modelUsed: model };
        }
        break;
      } catch (err: any) {
        lastError = err;
        const msg = String(err?.message || err || '');
        const is429 = /429|resource_exhausted|quota/i.test(msg);
        if (is429 && attempt === 0) {
          const retryMatch = msg.match(/retry in\s+([\d.]+)s|"retryDelay"\s*:\s*"([\d.]+)s"/i);
          const delaySec = retryMatch ? parseFloat(retryMatch[1] || retryMatch[2]) : 5;
          const waitMs = Math.min(Math.max(2000, Math.ceil((Number.isFinite(delaySec) ? delaySec : 5) * 1000) + 600), 10000);
          console.warn(`[AI Quiz Server] Rate limit (429) on ${model}; waiting ${waitMs}ms before retry...`);
          await new Promise((resolve) => setTimeout(resolve, waitMs));
          continue;
        }
        if (/404|not_found|not found|deprecated|unsupported|is not supported/i.test(msg)) {
          modelCooldownUntil.set(model, Date.now() + 5 * 60 * 1000);
        } else if (is429) {
          modelCooldownUntil.set(model, Date.now() + 15 * 1000);
        } else if (/503|unavailable|high demand/i.test(msg)) {
          modelCooldownUntil.set(model, Date.now() + 4 * 1000);
        }
        console.warn(`[AI Quiz Server] Model ${model} failed or returned invalid output: ${msg}. Cascading...`);
        break;
      }
    }
  }
  throw lastError || new Error('All candidate AI models were unavailable. Please retry shortly.');
}

function getSubjectClassLevel(subjectName?: string): 'Class 11' | 'Class 12' {
  if (!subjectName) return 'Class 11';
  const s = subjectName.toLowerCase().trim();
  if (
    s.includes('physical education') ||
    s === 'pe' ||
    s.includes('artificial intelligence') ||
    s === 'ai' ||
    s.includes('fine art') ||
    s.includes('painting')
  ) {
    return 'Class 12';
  }
  return 'Class 11';
}

function buildSyllabusGroundingSection(subjectName: string, selectedChapters: string[]): string {
  const cleanSub = (subjectName || '').trim().toLowerCase();
  const currKey = Object.keys(CBSE_CURRICULUM).find(
    (k) => k.toLowerCase() === cleanSub || cleanSub.includes(k.toLowerCase()) || k.toLowerCase().includes(cleanSub)
  );
  const curriculum = currKey ? CBSE_CURRICULUM[currKey] : undefined;
  const chapters = getChaptersForSubject(subjectName);
  const matchedChapters = selectedChapters
    .map((sel) => {
      const selLow = sel.toLowerCase().trim();
      const found =
        chapters.find((c) => c.title.toLowerCase() === selLow) ||
        chapters.find((c) => selLow.includes(c.title.toLowerCase()) || c.title.toLowerCase().includes(selLow));
      return found
        ? `- Ch ${found.number}: ${found.title} (NCERT Key Topics: ${(found.keyTopics || []).join(', ')})`
        : `- ${sel}`;
    })
    .join('\n');

  if (!curriculum) {
    return `Selected Chapters:\n${matchedChapters}`;
  }

  return `Official CBSE Curriculum Source: ${curriculum.curriculumSource} (Subject Code: ${curriculum.subjectCode || 'CBSE'}, Level: ${curriculum.classLevel})
Target Chapter Scope & NCERT Key Topics (stay strictly within these chapters & concepts):
${matchedChapters}`;
}

async function verifyQuestionsWithGemini(
  ai: GoogleGenAI,
  questions: any[],
  context: {
    subject: string;
    effectiveClassLevel: string;
    selectedChapters: string[];
    preferredModel?: string;
  }
): Promise<{
  rejectedIndices: Set<number>;
  reasons: Map<number, string>;
  verificationStatus: 'completed' | 'partial' | 'unavailable';
  verificationNote?: string;
}> {
  const rejectedIndices = new Set<number>();
  const reasons = new Map<number, string>();
  if (!Array.isArray(questions) || questions.length === 0) {
    return { rejectedIndices, reasons, verificationStatus: 'completed' };
  }

  const compactItems = questions.map((q, idx) => {
    if (q.questionType === 'case_study') {
      return {
        index: idx,
        questionType: 'case_study',
        chapter: q.chapter,
        concept: q.concept,
        question: q.question,
        casePassage: String(q.casePassage || '').slice(0, 750),
        subQuestions: Array.isArray(q.subQuestions)
          ? q.subQuestions.map((sq: any) => ({
              subNumber: sq.subNumber,
              question: sq.question,
              marks: sq.marks,
              options: sq.options,
              correctAnswerText: sq.correctAnswerText || sq.modelAnswer,
              modelAnswer: sq.modelAnswer,
            }))
          : [],
      };
    }
    if (Array.isArray(q.options) && q.options.length === 4) {
      return {
        index: idx,
        questionType: q.questionType || 'mcq',
        chapter: q.chapter,
        concept: q.concept,
        question: q.question,
        options: q.options,
        correctIndex: q.correctIndex,
        correctAnswerText: q.correctAnswerText,
        explanation: q.explanation,
      };
    }
    return {
      index: idx,
      questionType: q.questionType || 'written',
      chapter: q.chapter,
      concept: q.concept,
      question: q.question,
      marks: q.marks,
      modelAnswer: q.modelAnswer,
    };
  });

  const chunkSize = 12;
  const totalChunks = Math.ceil(compactItems.length / chunkSize);
  let completedChunks = 0;
  let failedChunks = 0;

  const chunkTasks: (() => Promise<void>)[] = [];
  for (let offset = 0; offset < compactItems.length; offset += chunkSize) {
    const slice = compactItems.slice(offset, offset + chunkSize);
    const chunkPrompt = `You are an independent strict CBSE ${context.effectiveClassLevel} Subject Examiner auditing generated questions for academic accuracy BEFORE publication.
Subject: ${context.subject}
Target Chapters: ${context.selectedChapters.join(', ')}

Audit EVERY single item below rigorously:
1. ACADEMIC ACCURACY: Reject any question with wrong scientific/mathematical/historical/economic facts, wrong formulas, wrong units, or invented/meaningless terminology.
2. COMPLETENESS & ANSWERABILITY: Reject any question missing required data, values, context, or referring to an absent diagram/figure/graph/table so that a student cannot determine the answer.
3. NUMERICAL RE-SOLVING: For every calculation/numerical question, independently re-solve step by step. Confirm signs, arithmetic, units, and final marked answer are exact.
4. MCQ INTEGRITY: Verify the correct option actually exists among the 4 options, is factually right, matches "correctAnswerText", and NO other option is also validly correct.
5. SYLLABUS & CHAPTER MATCH: Reject questions that clearly belong to an unrelated chapter outside (${context.selectedChapters.join(', ')}) or wrong class level (${context.effectiveClassLevel}).
6. MEANINGFUL WORDING: Reject vague, ambiguous, nonsensical, or generic filler questions.

Questions to audit:
${JSON.stringify(slice)}

Return strictly a valid JSON object listing EVERY input index:
{
  "results": [
    { "index": 0, "valid": true, "reason": "Verified" },
    { "index": 1, "valid": false, "reason": "Brief concrete reason" }
  ]
}`;
    chunkTasks.push(async () => {
      let succeeded = false;
      for (let vAttempt = 0; vAttempt < 2; vAttempt++) {
        try {
          const { parsed } = await generateWithModelFallback(
            ai,
            chunkPrompt,
            `You are an independent CBSE academic fact-checker and numerical solver. Be strict and accurate. Return ONLY valid JSON.`,
            40000,
            0.1,
            context.preferredModel,
            true
          );
          const results = Array.isArray(parsed?.results) ? parsed.results : [];
          if (results.length === 0) {
            continue;
          }
          completedChunks += 1;
          succeeded = true;
          for (const r of results) {
            if (typeof r?.index === 'number' && r.valid === false) {
              rejectedIndices.add(r.index);
              reasons.set(r.index, String(r.reason || 'Rejected during independent academic review.'));
            }
          }
          break;
        } catch (chunkErr: any) {
          if (vAttempt === 0) {
            await new Promise((resolve) => setTimeout(resolve, 1200));
            continue;
          }
          console.warn('[AI Quiz Server] Independent verification chunk failed after retry:', chunkErr?.message || chunkErr);
        }
      }
      if (!succeeded) {
        failedChunks += 1;
      }
    });
  }

  await runWithConcurrency(chunkTasks, 2);

  const verificationStatus: 'completed' | 'partial' | 'unavailable' =
    completedChunks === totalChunks
      ? 'completed'
      : completedChunks > 0
      ? 'partial'
      : 'unavailable';

  const verificationNote =
    verificationStatus === 'completed'
      ? undefined
      : verificationStatus === 'partial'
      ? `Independent AI review completed for ${completedChunks} of ${totalChunks} batches (${failedChunks} batch timed out). Please review questions before printing.`
      : 'Independent AI review pass could not be completed due to a temporary timeout. Deterministic checks still ran — please review questions carefully.';

  return { rejectedIndices, reasons, verificationStatus, verificationNote };
}

const ACADEMIC_SYSTEM_INSTRUCTION = `You are the Official CBSE Academic Assessment Generator for The Abhinav School (NEXORA Command Center, Class 11th).
You generate rigorous, authentic, NCERT/CBSE-grounded examination questions for students across PCM, PCB, Humanities, and Commerce.

OFFICIAL SYLLABUS GROUNDING RULES:
1. For Physical Education (Code 048), Artificial Intelligence (Code 843), and Fine Arts (Painting, Code 049):
   - You MUST generate questions strictly based on the official CBSE Class 12 NCERT / Skill curriculum (Academic Session 2024-25 / 2025-26).
   - Physical Education (048): Management of Sporting Events, Children & Women in Sports, Yoga as Preventive Measure for Lifestyle Disease, PE & Sports for CWSN, Sports & Nutrition, Test & Measurement in Sports, Physiology & Injuries in Sports, Biomechanics & Sports, Psychology & Sports, Training in Sports.
   - Artificial Intelligence (843): Advanced Python Programming & Data Structures, Data Science Methodology, Computer Vision & CNNs, Data Mining with Orange Tool, Big Data Analytics, Neural Networks & Backpropagation, Generative AI & LLMs, Data Storytelling, Capstone AI Project Lifecycle.
   - Fine Arts (049): Rajasthani School of Miniature Painting, Pahari School, Mughal School, Deccani School, Bengal School of Painting & National Flag evolution, Modern Trends in Indian Art.
2. For all other subjects (Physics, Chemistry, Mathematics, Biology, English, Accountancy, Business Studies, Economics, History, Political Science, Geography):
   - You MUST generate questions strictly based on the official CBSE Class 11 NCERT curriculum.

Strict requirements:
1. Questions must test genuine conceptual depth, numerical problem solving, or analytical reasoning strictly from the specified CBSE chapter(s) and NCERT key topics for the designated class level. Never drift into out-of-chapter topics.
2. For Numerical problems, re-solve every calculation step-by-step internally before finalizing options, ensuring all formulas, signs, equilibrium conditions, and units are mathematically exact.
3. Every MCQ must have exactly 4 plausible, distinct options with ONE unambiguously correct option (do NOT prefix option strings with "A.", "B.", "(a)", etc.). NEVER include duplicates, "All of the above", "None of the above", "Both A and B", or placeholder strings.
4. CRITICAL ANSWER-KEY RULE: Do NOT place the correct answer at index 0 (Option A) for every question! Naturally vary the correct option position across 0 (A), 1 (B), 2 (C), and 3 (D).
5. For every MCQ, provide BOTH "correctIndex" (0, 1, 2, or 3) AND "correctAnswerText" (which MUST exactly match ` + '`options[correctIndex]`' + `).
6. Provide a thorough, step-by-step academic explanation referring to the actual answer value/concept (do NOT write "Option A" or "Option B" inside explanations because options may be shuffled).
7. Strictly output a valid JSON object matching the requested schema with no markdown wrappers or external commentary.
8. MATH & JSON FORMATTING: Use clean readable Unicode symbols for formulas and units (e.g., m/s², kg·m/s, ×, ÷, √, θ, Δ, π, ρ, μ, Ω, ±, ≤, ≥, °, →, v² = u² + 2as). Do NOT write raw LaTeX backslashes (\\frac, \\text, \\sqrt, \\(, \\)) and do NOT spell symbols as words like "square_root" or "plus_minus".
9. NO SCRATCHPAD IN OUTPUT: Compute and verify every answer BEFORE writing the JSON fields. Never write thinking-out-loud text (e.g., "Wait, let's check", "Ah, Option 1", "Let's set correctIndex") inside "explanation" or "modelAnswer".`;

// Gemini AI Quiz Generation Endpoint for Teacher-Controlled Quiz System
app.post('/api/gemini/quiz', async (req, res) => {
  const {
    classLevel,
    stream = 'PCM',
    subject,
    chapter,
    chapters,
    questionCount = 10,
    difficulty = 'Medium',
    questionType = 'mixed',
    instructions = '',
    teacherName = '',
    recentQuestions = [],
    studentName,
    // Assigned students metadata
    assignedStudentIds,
    assignedStudentNames,
    assignmentMode,
    // Advanced Question Paper Creator parameters
    isQuestionPaper = false,
    questionCountsByType,
    marksConfig,
    paperConfig,
  } = req.body || {};

  if (!subject || typeof subject !== 'string' || !subject.trim()) {
    return res.status(400).json({ error: 'Subject is required for quiz generation.' });
  }

  if (isQuestionPaper && questionCountsByType) {
    const totalRequested =
      (Number(questionCountsByType.mcq) || 0) +
      (Number(questionCountsByType.short_2) || 0) +
      (Number(questionCountsByType.short_3) || 0) +
      (Number(questionCountsByType.case_study) || 0) +
      (Number(questionCountsByType.long_5) || 0);
    if (totalRequested <= 0) {
      return res.status(400).json({
        error: 'Question paper must include at least 1 question across Sections A–E.',
        code: 'EMPTY_PAPER_CONFIG',
      });
    }
    const dur = Number(paperConfig?.durationMinutes);
    if (!Number.isFinite(dur) || dur <= 0) {
      return res.status(400).json({
        error: 'Question paper duration must be a positive number of minutes.',
        code: 'INVALID_DURATION',
      });
    }
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (req.body?.fastVerify) {
    const fallback = synthesizeCbseAssessment(req.body, 'local-verification-only');
    return res.status(fallback.status).json({ ...fallback.body, verificationOnly: true });
  }
  if (!apiKey || apiKey.trim() === '' || apiKey === 'MY_GEMINI_API_KEY') {
    if (req.body?.disallowFallback) {
      return res.status(503).json({
        error: 'Gemini question generation is unavailable because GEMINI_API_KEY is not configured. No fallback paper was generated.',
        code: 'GEMINI_API_KEY_MISSING',
        retryable: false,
      });
    }
    const curatedFallback = synthesizeCbseAssessment(req.body, 'cbse-curated-fallback');
    return res.status(curatedFallback.status).json({
      ...curatedFallback.body,
      fallbackUsed: true,
      fallbackReason: 'Gemini API key unavailable in environment; generated verified CBSE curriculum assessment.',
    });
  }

  const wantsStream = Boolean(req.body?.streamProgress);
  const recordedPhases: string[] = [];
  let streamOpened = false;
  const emitPhase = (phase: string, detail?: string) => {
    if (!recordedPhases.includes(phase)) recordedPhases.push(phase);
    if (!wantsStream) return;
    if (!streamOpened) {
      res.setHeader('Content-Type', 'application/x-ndjson; charset=utf-8');
      res.setHeader('Cache-Control', 'no-cache, no-transform');
      res.setHeader('X-Accel-Buffering', 'no');
      if (typeof (res as any).flushHeaders === 'function') {
        (res as any).flushHeaders();
      }
      streamOpened = true;
    }
    res.write(JSON.stringify({ type: 'phase', phase, detail }) + '\n');
  };
  const sendResponse = (status: number, body: any) => {
    if (streamOpened) {
      res.write(JSON.stringify({ type: 'result', status, data: body }) + '\n');
      return res.end();
    }
    return res.status(status).json(body);
  };

  try {
    emitPhase('Generating questions', `Preparing ${subject} batches aligned with selected syllabus...`);
    const isEnglishPaper = Boolean(req.body?.isEnglishPaper);
    const generationSeed = `${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
    const recentExclusionList = Array.isArray(recentQuestions) ? recentQuestions.slice(-25) : [];

    const resolvedClassLevel = getSubjectClassLevel(subject);
    const effectiveClassLevel =
      classLevel && classLevel.toLowerCase().includes('12')
        ? 'Class 12TH'
        : resolvedClassLevel === 'Class 12'
        ? 'Class 12TH'
        : (classLevel || 'Class 11TH');

    const defaultFallbackChapter =
      resolvedClassLevel === 'Class 12'
        ? 'Entire Class 12 CBSE Syllabus'
        : 'Entire Class 11 CBSE Syllabus';

    const litCfg = req.body?.literatureConfig || {};
    const englishSelectedChapters = isEnglishPaper
      ? [
          ...(Array.isArray(litCfg.chosenProse) ? litCfg.chosenProse : []),
          ...(Array.isArray(litCfg.chosenPoetry) ? litCfg.chosenPoetry : []),
          ...(Array.isArray(litCfg.chosenSnapshots) ? litCfg.chosenSnapshots : []),
        ]
      : [];

    // Determine chapters list
    const selectedChapters: string[] =
      englishSelectedChapters.length > 0
        ? englishSelectedChapters
        : Array.isArray(chapters) && chapters.length > 0
        ? chapters
        : chapter
        ? [chapter]
        : [defaultFallbackChapter];

    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } }
    });

    const isPaperMode = Boolean(
      isEnglishPaper ||
      (isQuestionPaper &&
        questionCountsByType &&
        (questionCountsByType.mcq > 0 ||
          questionCountsByType.short_2 > 0 ||
          questionCountsByType.short_3 > 0 ||
          questionCountsByType.case_study > 0 ||
          questionCountsByType.long_5 > 0))
    );

    let rawGeneratedQuestions: any[] = [];
    let parsedMeta: any = {};
    let modelUsed = CANDIDATE_MODELS[0];

    const runSectionTask = async (sectionPrompt: string, timeoutMs = 24000): Promise<any[]> => {
      for (let attempt = 0; attempt < 2; attempt++) {
        const promptForAttempt =
          attempt === 0
            ? sectionPrompt
            : `${sectionPrompt}\n\nCORRECTION REQUIRED: Ensure you return ONLY valid raw JSON matching { "questions": [ ... ] } with non-empty question strings, 4 distinct options and exact matching correctAnswerText for every MCQ, and complete modelAnswer strings for written questions.`;
        const res = await generateWithModelFallback(
          ai,
          promptForAttempt,
          ACADEMIC_SYSTEM_INSTRUCTION,
          timeoutMs,
          attempt === 0 ? 0.35 : 0.2,
          undefined,
          true
        );
        modelUsed = res.modelUsed;
        const obj = res.parsed;
        if (obj && Array.isArray(obj.questions) && obj.questions.length > 0) {
          if (!parsedMeta.title && obj.title) parsedMeta = obj;
          return obj.questions;
        }
      }
      throw new Error('AI returned an empty question array for a requested paper section.');
    };

    if (isEnglishPaper) {
      const rCfg = req.body?.readingConfig || {};
      const gCfg = req.body?.grammarConfig || {};
      const wCfg = req.body?.writingConfig || {};
      const lCfg = req.body?.literatureConfig || {};
      const examName = req.body?.examName || paperConfig?.examName || 'CBSE Class 11 English Core Examination';
      const secAMarks = Number(rCfg.totalSectionAMarks) || 26;
      const gramMarks = Number(gCfg.totalGrammarMarks) || 7;
      const writMarks = Number(wCfg.totalWritingMarks) || 16;
      const secBMarks = gramMarks + writMarks;
      const secCMarks = Number(lCfg.totalSectionCMarks) || 31;

      const secATitle = `SECTION A: READING SKILLS (${secAMarks} Marks)`;
      const secBTitle = `SECTION B: GRAMMAR & CREATIVE WRITING SKILLS (${secBMarks} Marks)`;
      const secCTitle = `SECTION C: LITERATURE TEXTBOOKS (${secCMarks} Marks)`;

      const baseEnglishHeader = `Generation Seed: ${generationSeed}
Examination Title: "${examName}"
Difficulty: ${difficulty}
Special Teacher Notes: ${req.body?.teacherNotes || instructions || 'Follow official CBSE Class 11 English Core (301) blueprint.'}
Avoid repeating these recently seen passages/questions: ${JSON.stringify(recentExclusionList.slice(-15))}`;

      const sectionATasks: string[] = [];
      if (rCfg.includeUnseen !== false) {
        const m = Number(rCfg.unseenMarks) || 10;
        sectionATasks.push(`1. Q1: Unseen Discursive / Literary Passage ("questionType": "case_study", "marks": ${m}). Provide a rich 300-400 word multi-paragraph passage in "casePassage" on a fresh intellectual/social/scientific theme, with 4-6 subQuestions whose "marks" sum to EXACTLY ${m}.`);
      }
      if (rCfg.includeCaseBased !== false) {
        const m = Number(rCfg.caseBasedMarks) || 8;
        sectionATasks.push(`2. Q2: Case-Based Factual Passage ("questionType": "case_study", "marks": ${m}). Provide a factual passage with survey/data points in "casePassage" and 4-5 subQuestions whose "marks" sum to EXACTLY ${m}.`);
      }
      if (rCfg.includeNoteMaking !== false) {
        const nmMarks = Number(rCfg.noteMakingMarks) || 5;
        const sumMarks = rCfg.includeSummary !== false ? (Number(rCfg.summaryMarks) || 3) : 0;
        const m = nmMarks + sumMarks;
        sectionATasks.push(`3. Q3: Note-Making & Summarization Passage ("questionType": "case_study", "marks": ${m}). Provide a structured academic passage in "casePassage" with subQuestions for Note-Making (${nmMarks} marks)${sumMarks > 0 ? ` and Summary (${sumMarks} marks)` : ''}, summing to EXACTLY ${m}.`);
      }

      const secAPrompt = `Generate ONLY SECTION A (Reading Skills) of a CBSE Class 11 English Core (301) Question Paper for THE ABHINAV SCHOOL.
${baseEnglishHeader}
Every question MUST have "section": "${secATitle}".
Required items:
${sectionATasks.length > 0 ? sectionATasks.join('\n') : `- 1 Unseen Passage ("questionType": "case_study", "marks": ${secAMarks}) with subQuestions summing to ${secAMarks}.`}

Return strictly JSON with NO markdown fences:
{
  "title": "${examName}",
  "subject": "English Core",
  "questions": [
    {
      "id": "eng-a1",
      "section": "${secATitle}",
      "questionType": "case_study",
      "question": "Read the passage carefully and answer the questions that follow:",
      "casePassage": "Full reading passage...",
      "marks": ${Number(rCfg.unseenMarks) || secAMarks},
      "subQuestions": [
        { "subNumber": "(i)", "question": "Question text?", "questionType": "written", "marks": 2, "modelAnswer": "Model answer." }
      ],
      "chapter": "Reading Skills"
    }
  ]
}`;

      const gramSelected = Array.isArray(gCfg.selectedTopics) && gCfg.selectedTopics.length > 0
        ? gCfg.selectedTopics
        : ['tenses', 'clauses', 'reordering'];
      const writSelected = Array.isArray(wCfg.selectedTasks) && wCfg.selectedTasks.length > 0
        ? wCfg.selectedTasks
        : ['classified_advertisement', 'poster_writing', 'speech_writing', 'debate_writing'];

      const secBPrompt = `Generate ONLY SECTION B (Grammar & Creative Writing Skills) of a CBSE Class 11 English Core (301) Question Paper for THE ABHINAV SCHOOL.
${baseEnglishHeader}
Every question MUST have "section": "${secBTitle}".
Required breakdown (total Section B marks = ${secBMarks}):
${gramMarks > 0 ? `- Grammar tasks covering (${gramSelected.join(', ')}) totaling ${gramMarks} marks (e.g. "questionType": "short_3" / "short_2" / "mcq" with complete "modelAnswer" or 4 MCQ options).` : ''}
${writMarks > 0 ? `- Creative Writing tasks covering (${writSelected.join(', ')}) totaling ${writMarks} marks ("questionType": "short_3" or "long_5" matching marks per task, with internal OR choice in prompt and concise "modelAnswer" rubric).` : ''}

Return strictly JSON with NO markdown fences:
{
  "questions": [
    {
      "id": "eng-b1",
      "section": "${secBTitle}",
      "questionType": "short_3",
      "question": "Clear grammar or creative writing prompt with word limit & OR option where applicable.",
      "marks": 3,
      "modelAnswer": "Key value points & format rubric.",
      "chapter": "Grammar & Writing"
    }
  ]
}`;

      const litParts: string[] = [];
      if (lCfg.includePoetryExtract !== false) {
        const m = Number(lCfg.poetryExtractMarks) || 3;
        litParts.push(`- Poetry RTC Extract ("questionType": "case_study", "marks": ${m}) from Hornbill Poetry (${(lCfg.chosenPoetry || []).join(', ') || 'A Photograph, The Laburnum Top'}) with actual poetic lines in "casePassage" and subQuestions summing to ${m}.`);
      }
      if (lCfg.includeProseExtract !== false) {
        const m = Number(lCfg.proseExtractMarks) || 3;
        litParts.push(`- Hornbill Prose RTC Extract ("questionType": "case_study", "marks": ${m}) from (${(lCfg.chosenProse || []).join(', ') || 'The Portrait of a Lady'}) with an extract in "casePassage" and subQuestions summing to ${m}.`);
      }
      if (lCfg.includeSnapshotsExtract !== false) {
        const m = Number(lCfg.snapshotsExtractMarks) || 4;
        litParts.push(`- Snapshots RTC Extract ("questionType": "case_study", "marks": ${m}) from (${(lCfg.chosenSnapshots || []).join(', ') || 'The Summer of the Beautiful White Horse'}) with an extract in "casePassage" and subQuestions summing to ${m}.`);
      }
      const hbShortC = Number(lCfg.hornbillShortCount ?? 2);
      const hbShortM = Number(lCfg.hornbillShortMarksPerQ || 3);
      if (hbShortC > 0) {
        litParts.push(`- ${hbShortC} Hornbill Short Answer question(s) ("questionType": "short_3", "marks": ${hbShortM} each) with 40-50 word answer cues in "modelAnswer".`);
      }
      const snShortC = Number(lCfg.snapshotsShortCount ?? 1);
      const snShortM = Number(lCfg.snapshotsShortMarksPerQ || 3);
      if (snShortC > 0) {
        litParts.push(`- ${snShortC} Snapshots Short Answer question(s) ("questionType": "short_3", "marks": ${snShortM} each) with 40-50 word answer cues in "modelAnswer".`);
      }
      if (lCfg.includeHornbillLongAnswer !== false) {
        const m = Number(lCfg.hornbillLongAnswerMarks) || 6;
        litParts.push(`- 1 Hornbill Long Answer question ("questionType": "long_5", "marks": ${m}) 120-150 words with internal "OR" choice and "modelAnswer".`);
      }
      if (lCfg.includeSnapshotsLongAnswer !== false) {
        const m = Number(lCfg.snapshotsLongAnswerMarks) || 6;
        litParts.push(`- 1 Snapshots Long Answer question ("questionType": "long_5", "marks": ${m}) 120-150 words with internal "OR" choice and "modelAnswer".`);
      }

      const secCPrompt = `Generate ONLY SECTION C (Literature Textbooks, Total ${secCMarks} Marks) of a CBSE Class 11 English Core (301) Question Paper for THE ABHINAV SCHOOL.
${baseEnglishHeader}
Selected Hornbill Prose: ${(lCfg.chosenProse || []).join(', ') || 'The Portrait of a Lady, We’re Not Afraid to Die...'}
Selected Hornbill Poetry: ${(lCfg.chosenPoetry || []).join(', ') || 'A Photograph, The Laburnum Top, The Voice of the Rain'}
Selected Snapshots: ${(lCfg.chosenSnapshots || []).join(', ') || 'The Summer of the Beautiful White Horse, The Address'}
Every question MUST have "section": "${secCTitle}".
Required Literature items:
${litParts.join('\n')}

Return strictly JSON with NO markdown fences:
{
  "questions": [
    {
      "id": "eng-c1",
      "section": "${secCTitle}",
      "questionType": "case_study",
      "question": "Read the extract given below and answer the questions that follow:",
      "casePassage": "Relevant literary extract lines...",
      "marks": 3,
      "subQuestions": [
        { "subNumber": "(i)", "question": "Question?", "questionType": "written", "marks": 1, "modelAnswer": "Answer." }
      ],
      "chapter": "Hornbill"
    }
  ]
}`;

      const englishTasks: (() => Promise<any[]>)[] = [
        ...(secAMarks > 0
          ? [() => runSectionTask(secAPrompt, 45000).then((qs) => qs.map((q) => ({ ...q, section: secATitle })))]
          : []),
        ...(secBMarks > 0
          ? [() => runSectionTask(secBPrompt, 45000).then((qs) => qs.map((q) => ({ ...q, section: secBTitle })))]
          : []),
        ...(secCMarks > 0
          ? [() => runSectionTask(secCPrompt, 45000).then((qs) => qs.map((q) => ({ ...q, section: secCTitle })))]
          : []),
      ];

      const englishResults = await runWithConcurrency(englishTasks, 3);
      rawGeneratedQuestions = englishResults.flat();
    } else if (isPaperMode) {
      const mcqC = Math.max(0, Number(questionCountsByType.mcq) || 0);
      const s2C = Math.max(0, Number(questionCountsByType.short_2) || 0);
      const s3C = Math.max(0, Number(questionCountsByType.short_3) || 0);
      const csC = Math.max(0, Number(questionCountsByType.case_study) || 0);
      const l5C = Math.max(0, Number(questionCountsByType.long_5) || 0);
      const totalRequested = mcqC + s2C + s3C + csC + l5C;

      const mcqMarks = Number(marksConfig?.mcq) || 1;
      const s2Marks = Number(marksConfig?.short_2) || 2;
      const s3Marks = Number(marksConfig?.short_3) || 3;
      const csMarks = Number(marksConfig?.case_study) || 4;
      const l5Marks = Number(marksConfig?.long_5) || 5;

      const defaultExamName =
        resolvedClassLevel === 'Class 12' ? 'CBSE Class 12 Examination' : 'CBSE Class 11 Examination';
      const examName = paperConfig?.examName || defaultExamName;
      const durationMin = paperConfig?.durationMinutes || 90;
      const syllabusGrounding = buildSyllabusGroundingSection(subject, selectedChapters);

      if (totalRequested > 4) {
        // Concurrent section-wise generation so CBSE papers never time out or exceed WebView limits
        const sectionTasks: (() => Promise<any[]>)[] = [];

        // 1. MCQs in controlled batches of up to 16 (keeps full 33Q paper under API rate limits)
        let mcqRemaining = mcqC;
        let mcqChunkNum = 0;
        while (mcqRemaining > 0) {
          const take = Math.min(16, mcqRemaining);
          mcqRemaining -= take;
          mcqChunkNum += 1;
          const chunkSeed = `${generationSeed}-mcq-${mcqChunkNum}`;
          const mcqPrompt = `Generate EXACTLY ${take} fresh, academically rigorous Multiple Choice Questions ("questionType": "mcq") for a CBSE ${effectiveClassLevel} ${subject} (${stream}) Question Paper.
Batch Seed: ${chunkSeed} (Part ${mcqChunkNum} — every question must test a distinct concept).
${syllabusGrounding}
Difficulty: ${difficulty}
Special Teacher Guidelines: ${instructions || `Strict NCERT/CBSE ${effectiveClassLevel} accuracy`}
Avoid repeating: ${JSON.stringify(recentExclusionList.slice(-15))}

STRICT ACADEMIC & MCQ REQUIREMENTS:
- Generate EXACTLY ${take} MCQs, each with "questionType": "mcq" and "marks": ${mcqMarks}.
- First identify the exact "concept" from the selected chapter(s) that each question tests.
- Every question MUST be self-contained, factually exact, unambiguous, and answerable without any missing diagram, graph, or external figure.
- For numericals: include all needed data & constants, re-solve step by step internally, verify signs and SI units, and put the exact solved value in "options[correctIndex]".
- Never invent formulas, fake historical dates, imaginary concepts, or vague filler.
- Every MCQ MUST have 4 distinct, plausible options (NO "A.", "B." prefixes, NO "All/None of the above", NO placeholders). Only ONE option may be validly correct.
- Distribute correctIndex across 0, 1, 2, 3 naturally (do NOT place all answers at index 0).
- Provide BOTH "correctIndex" (0-3) AND "correctAnswerText" matching options[correctIndex] verbatim.
- Provide clear step-by-step "explanation" verifying the answer without referring to "Option A/B".

Return strictly JSON:
{
  "title": "${examName}",
  "questions": [
    {
      "id": "mcq-${mcqChunkNum}-1",
      "concept": "Exact NCERT concept tested",
      "questionType": "mcq",
      "question": "Clear, complete question text?",
      "options": ["Choice 1", "Choice 2", "Choice 3", "Choice 4"],
      "correctIndex": 2,
      "correctAnswerText": "Choice 3",
      "marks": ${mcqMarks},
      "explanation": "Step-by-step academic verification with formulas/units where applicable.",
      "chapter": "${selectedChapters[0]}"
    }
  ]
}`;
          sectionTasks.push(() => runSectionTask(mcqPrompt, 45000));
        }

        // 2. Short Answer Type I (2M) in controlled batches of up to 8
        let s2Remaining = s2C;
        let s2ChunkNum = 0;
        while (s2Remaining > 0) {
          const take = Math.min(8, s2Remaining);
          s2Remaining -= take;
          s2ChunkNum += 1;
          const s2Prompt = `Generate EXACTLY ${take} fresh Short Answer Type I questions ("questionType": "short_2", "marks": ${s2Marks} each) for a CBSE ${effectiveClassLevel} ${subject} (${stream}) Question Paper.
Batch Seed: ${generationSeed}-s2-${s2ChunkNum}
${syllabusGrounding}
Difficulty: ${difficulty}
Special Teacher Guidelines: ${instructions || `Strict NCERT/CBSE ${effectiveClassLevel} guidelines`}
Avoid repeating: ${JSON.stringify(recentExclusionList.slice(-12))}

STRICT ACADEMIC REQUIREMENTS:
- Identify the exact "concept" tested from the selected chapter(s).
- Every question must be self-contained with all required data/parameters (no missing figures or undefined variables).
- Re-solve numericals internally and verify units, signs, and formulas in "modelAnswer".

Return strictly JSON:
{
  "questions": [
    {
      "id": "s2-${s2ChunkNum}-1",
      "concept": "Exact NCERT concept tested",
      "questionType": "short_2",
      "question": "2-mark analytical or numerical question?",
      "marks": ${s2Marks},
      "modelAnswer": "Complete accurate 2-mark CBSE marking scheme solution.",
      "explanation": "Key rubric points.",
      "chapter": "${selectedChapters[0]}"
    }
  ]
}`;
          sectionTasks.push(() => runSectionTask(s2Prompt, 45000));
        }

        // 3. Short Answer Type II (3M) in controlled batches of up to 8
        let s3Remaining = s3C;
        let s3ChunkNum = 0;
        while (s3Remaining > 0) {
          const take = Math.min(8, s3Remaining);
          s3Remaining -= take;
          s3ChunkNum += 1;
          const s3Prompt = `Generate EXACTLY ${take} fresh Short Answer Type II questions ("questionType": "short_3", "marks": ${s3Marks} each) for a CBSE ${effectiveClassLevel} ${subject} (${stream}) Question Paper.
Batch Seed: ${generationSeed}-s3-${s3ChunkNum}
${syllabusGrounding}
Difficulty: ${difficulty}
Special Teacher Guidelines: ${instructions || `Strict NCERT/CBSE ${effectiveClassLevel} guidelines`}
Avoid repeating: ${JSON.stringify(recentExclusionList.slice(-12))}

STRICT ACADEMIC REQUIREMENTS:
- Identify the exact "concept" tested from the selected chapter(s).
- Every question must be self-contained with complete numerical data/conditions (no missing figures or vague "standard parameters").
- Provide a verified step-by-step "modelAnswer" with correct formulas, derivations, and units.

Return strictly JSON:
{
  "questions": [
    {
      "id": "s3-${s3ChunkNum}-1",
      "concept": "Exact NCERT concept tested",
      "questionType": "short_3",
      "question": "3-mark conceptual, derivation, or numerical question?",
      "marks": ${s3Marks},
      "modelAnswer": "Step-by-step accurate 3-mark CBSE model solution.",
      "explanation": "Marking breakdown.",
      "chapter": "${selectedChapters[0]}"
    }
  ]
}`;
          sectionTasks.push(() => runSectionTask(s3Prompt, 45000));
        }

        // 4. Case Study / Source-Based (4M) in controlled batches of up to 2
        let csRemaining = csC;
        let csChunkNum = 0;
        while (csRemaining > 0) {
          const take = Math.min(2, csRemaining);
          csRemaining -= take;
          csChunkNum += 1;
          const csPrompt = `Generate EXACTLY ${take} fresh, distinct Case-Study / Source-Based question${take === 1 ? '' : 's'} ("questionType": "case_study", "marks": ${csMarks} each) for a CBSE ${effectiveClassLevel} ${subject} (${stream}) Question Paper.
Batch Seed: ${generationSeed}-cs-${csChunkNum}
${syllabusGrounding}
Difficulty: ${difficulty}
Special Teacher Guidelines: ${instructions || `Strict NCERT/CBSE ${effectiveClassLevel} competency-based case study`}

CRITICAL: The case_study MUST include:
- Exact "concept" from the selected chapter(s).
- A rich, factually accurate academic passage ("casePassage", >= 60 words) with all numerical values needed to solve its sub-questions.
- 2 to 4 related subQuestions in "subQuestions", with "questionType": "written", "subNumber" ("(i)", "(ii)", ...), "marks" summing to EXACTLY ${csMarks}, and complete verified "modelAnswer" on EVERY subQuestion.

Return strictly JSON:
{
  "questions": [
    {
      "id": "cs-${csChunkNum}-1",
      "concept": "Exact NCERT concept tested",
      "questionType": "case_study",
      "question": "Read the following passage carefully and answer the questions that follow:",
      "casePassage": "Realistic factually accurate academic passage...",
      "marks": ${csMarks},
      "subQuestions": [
        { "subNumber": "(i)", "question": "Subquestion 1?", "questionType": "written", "marks": ${Math.max(1, Math.floor(csMarks / 2))}, "modelAnswer": "Complete model answer 1." },
        { "subNumber": "(ii)", "question": "Subquestion 2?", "questionType": "written", "marks": ${Math.max(1, csMarks - Math.floor(csMarks / 2))}, "modelAnswer": "Complete model answer 2." }
      ],
      "chapter": "${selectedChapters[0]}"
    }
  ]
}`;
          sectionTasks.push(() => runSectionTask(csPrompt, 45000));
        }

        // 5. Long Answer (5M) in controlled batches of up to 4
        let l5Remaining = l5C;
        let l5ChunkNum = 0;
        while (l5Remaining > 0) {
          const take = Math.min(4, l5Remaining);
          l5Remaining -= take;
          l5ChunkNum += 1;
          const l5Prompt = `Generate EXACTLY ${take} fresh Long Answer questions ("questionType": "long_5", "marks": ${l5Marks} each) for a CBSE ${effectiveClassLevel} ${subject} (${stream}) Question Paper.
Batch Seed: ${generationSeed}-l5-${l5ChunkNum}
${syllabusGrounding}
Difficulty: ${difficulty}
Special Teacher Guidelines: ${instructions || `Strict NCERT/CBSE ${effectiveClassLevel} guidelines`}

STRICT ACADEMIC REQUIREMENTS:
- Identify the exact "concept" tested from the selected chapter(s).
- Every question must be complete, clearly worded, self-contained, and strictly at CBSE ${effectiveClassLevel} level.
- Provide a verified step-by-step "modelAnswer" with complete derivations/numericals/units.

Return strictly JSON:
{
  "questions": [
    {
      "id": "l5-${l5ChunkNum}-1",
      "concept": "Exact NCERT concept tested",
      "questionType": "long_5",
      "question": "Comprehensive 5-mark derivation, explanation, or multi-step numerical problem?",
      "marks": ${l5Marks},
      "modelAnswer": "Detailed accurate 5-mark CBSE marking scheme solution.",
      "explanation": "Step-wise marking allocation.",
      "chapter": "${selectedChapters[0]}"
    }
  ]
}`;
          sectionTasks.push(() => runSectionTask(l5Prompt, 45000));
        }

        const sectionBatches = await runWithConcurrency(sectionTasks, 2);
        rawGeneratedQuestions = sectionBatches.flat();
      } else {
        const singlePaperPrompt = `You are generating a completely FRESH, NON-REPEATING official CBSE ${effectiveClassLevel} Question Paper for ${subject} (${stream} stream).
Generation Seed: ${generationSeed}
Examination Title: "${examName}"
${syllabusGrounding}
Difficulty: ${difficulty}
Special Teacher Guidelines: ${instructions || `Strict NCERT/CBSE ${effectiveClassLevel} guidelines, authentic high academic quality`}
Recently seen questions / passages to STRICTLY AVOID repeating: ${JSON.stringify(recentExclusionList)}

You MUST generate EXACTLY the following quantities of brand-new questions:
1. Multiple Choice Questions (MCQ): EXACTLY ${mcqC} questions ("questionType": "mcq", "marks": ${mcqMarks}). Must have 4 distinct options, varied correctIndex (0-3), matching correctAnswerText, and clear explanation.
2. Short Answer Type I: EXACTLY ${s2C} questions ("questionType": "short_2", "marks": ${s2Marks}). Include complete modelAnswer.
3. Short Answer Type II: EXACTLY ${s3C} questions ("questionType": "short_3", "marks": ${s3Marks}). Include complete modelAnswer.
4. Case-Study / Source-Based: EXACTLY ${csC} questions ("questionType": "case_study", "marks": ${csMarks}). Must include "casePassage" and "subQuestions" whose marks sum to ${csMarks}.
5. Long Answer Questions: EXACTLY ${l5C} questions ("questionType": "long_5", "marks": ${l5Marks}). Include complete modelAnswer.

Return strictly a valid JSON object matching this schema with NO markdown code fences:
{
  "title": "${examName}",
  "chapter": "${selectedChapters.join(', ')}",
  "chapters": ${JSON.stringify(selectedChapters)},
  "subject": "${subject}",
  "stream": "${stream}",
  "classLevel": "${classLevel}",
  "difficulty": "${difficulty}",
  "questionType": "mixed",
  "timeLimitSeconds": ${durationMin * 60},
  "paperConfig": {
    "examName": "${examName}",
    "examDate": "${paperConfig?.examDate || ''}",
    "durationMinutes": ${durationMin}
  },
  "questions": []
}`;
        rawGeneratedQuestions = await runSectionTask(singlePaperPrompt, 45000);
      }
    } else {
      const clampedCount = Math.min(30, Math.max(1, Number(questionCount) || 10));
      const syllabusGrounding = buildSyllabusGroundingSection(subject, selectedChapters);
      const speedTasks: (() => Promise<any[]>)[] = [];
      let rem = clampedCount;
      let part = 0;
      while (rem > 0) {
        const take = clampedCount > 15 ? Math.min(15, rem) : rem;
        rem -= take;
        part += 1;
        const speedPrompt = `Generate a fresh, teacher-controlled CBSE ${effectiveClassLevel} examination quiz.
Subject: ${subject}
Stream: ${stream}
${syllabusGrounding}
Total Questions: ${take} (Batch ${part}, Seed: ${generationSeed}-${part})
Target Difficulty: ${difficulty} (Ensure difficulty reflects real NCERT/CBSE ${effectiveClassLevel} standards)
Question Format / Type: ${questionType}
Teacher Special Instructions: ${instructions || `NCERT/CBSE ${effectiveClassLevel} based, high academic accuracy`}
Recently seen questions / topics to strictly avoid repeating: ${JSON.stringify(recentQuestions.slice(-15))}

IMPORTANT MCQ RULES:
- Every question MUST have 4 distinct, realistic options (do NOT prefix with "A.", "B.", etc.).
- NEVER use "All of the above", "None of the above", "Both A and B", or placeholder choices.
- Distribute correct answers naturally across indices 0 (A), 1 (B), 2 (C), and 3 (D). Do NOT put the correct answer at index 0 for every question.
- Include "correctAnswerText" matching options[correctIndex] exactly.
- In "explanation", prove the exact value/concept without citing option letters like "Option A" or "Option B".

Return strictly a valid JSON object matching this schema with NO markdown code fences:
{
  "title": "${subject} — ${selectedChapters.length === 1 ? selectedChapters[0] : 'Curriculum Mastery'}",
  "chapter": "${selectedChapters.join(', ')}",
  "chapters": ${JSON.stringify(selectedChapters)},
  "subject": "${subject}",
  "stream": "${stream}",
  "classLevel": "${classLevel}",
  "difficulty": "${difficulty}",
  "questionType": "${questionType}",
  "timeLimitSeconds": ${Math.max(25, clampedCount * 45)},
  "description": "${classLevel} ${stream} ${subject} examination quiz covering ${selectedChapters.join(', ')}.",
  "createdBy": "${teacherName}",
  "questions": [
    {
      "id": "q-${part}-1",
      "question": "Clear, precise academic question text here?",
      "options": ["Plausible choice 1", "Plausible choice 2", "Plausible choice 3", "Plausible choice 4"],
      "correctIndex": 1,
      "correctAnswerText": "Plausible choice 2",
      "explanation": "Detailed step-by-step academic explanation confirming Plausible choice 2.",
      "chapter": "${selectedChapters[0]}",
      "questionType": "${questionType}",
      "points": 10,
      "marks": 1
    }
  ]
}`;
        speedTasks.push(() => runSectionTask(speedPrompt, 35000));
      }
      const speedBatches = await runWithConcurrency(speedTasks, 2);
      rawGeneratedQuestions = speedBatches.flat();
    }

    if (!Array.isArray(rawGeneratedQuestions) || rawGeneratedQuestions.length === 0) {
      throw new Error('AI returned an empty or invalid question set.');
    }

    // 1. Deterministic structural, answer-key, template, chapter, and duplicate audit
    emitPhase('Validating questions', `Auditing ${rawGeneratedQuestions.length} generated questions for structure, uniqueness, and academic accuracy...`);
    const initialAudit = auditGeneratedQuestions(rawGeneratedQuestions, {
      isPaperMode,
      isEnglishPaper,
      defaultQuestionType: questionType || 'mcq',
      selectedChapters,
      recentQuestions: recentExclusionList,
      strictAiAudit: true,
      marksConfig,
    });

    if (initialAudit.rejectedReasons.length > 0) {
      console.warn('[AI Quiz Server] Deterministic audit rejected items:', initialAudit.rejectedReasons);
    }

    let survivingQuestions = [...initialAudit.validQuestions];
    let totalRejectedCount = initialAudit.rejectedReasons.length;
    const rejectionNotes: string[] = initialAudit.rejectedReasons.map((r) => r.reason);
    let verificationStatus: 'completed' | 'partial' | 'unavailable' = 'completed';
    let verificationNote: string | undefined;

    // 2. Independent Gemini verification pass for ALL generated questions (NO <= 14 cap!)
    if (!isEnglishPaper && survivingQuestions.length > 0) {
      const verification = await verifyQuestionsWithGemini(ai, survivingQuestions, {
        subject,
        effectiveClassLevel,
        selectedChapters,
        preferredModel: modelUsed,
      });
      verificationStatus = verification.verificationStatus;
      verificationNote = verification.verificationNote;
      if (verification.rejectedIndices.size > 0) {
        console.warn(
          '[AI Quiz Server] Independent Gemini verifier flagged questions:',
          Array.from(verification.reasons.entries())
        );
        totalRejectedCount += verification.rejectedIndices.size;
        survivingQuestions = survivingQuestions.filter((_q, idx) => !verification.rejectedIndices.has(idx));
        for (const reason of verification.reasons.values()) {
          rejectionNotes.push(reason);
        }
      }
    }

    // 3. Enforce target bucket ceiling and regenerate rejected/missing slots cleanly (max 2 passes)
    const countSurvivingByType = (qs: any[]): QuizQuestionCounts => {
      const c: QuizQuestionCounts = { mcq: 0, short_2: 0, short_3: 0, case_study: 0, long_5: 0 };
      for (const q of qs) {
        if (q.questionType === 'short_2') c.short_2++;
        else if (q.questionType === 'short_3') c.short_3++;
        else if (q.questionType === 'case_study') c.case_study++;
        else if (q.questionType === 'long_5') c.long_5++;
        else c.mcq++;
      }
      return c;
    };

    const targetCounts: QuizQuestionCounts = isPaperMode
      ? {
          mcq: Math.max(0, Number(questionCountsByType?.mcq) || 0),
          short_2: Math.max(0, Number(questionCountsByType?.short_2) || 0),
          short_3: Math.max(0, Number(questionCountsByType?.short_3) || 0),
          case_study: Math.max(0, Number(questionCountsByType?.case_study) || 0),
          long_5: Math.max(0, Number(questionCountsByType?.long_5) || 0),
        }
      : {
          mcq: Math.min(30, Math.max(1, Number(questionCount) || 10)),
          short_2: 0,
          short_3: 0,
          case_study: 0,
          long_5: 0,
        };

    const requestedTotalCount = isEnglishPaper
      ? survivingQuestions.length
      : targetCounts.mcq + targetCounts.short_2 + targetCounts.short_3 + targetCounts.case_study + targetCounts.long_5;

    // Trim any bucket surplus produced by multi-chunk AI calls
    if (!isEnglishPaper) {
      if (isPaperMode) {
        const keptCounts: QuizQuestionCounts = { mcq: 0, short_2: 0, short_3: 0, case_study: 0, long_5: 0 };
        survivingQuestions = survivingQuestions.filter((q) => {
          const t = q.questionType || 'mcq';
          const bucket: keyof QuizQuestionCounts =
            t === 'short_2' || t === 'short_3' || t === 'case_study' || t === 'long_5' ? t : 'mcq';
          if (keptCounts[bucket] < targetCounts[bucket]) {
            keptCounts[bucket]++;
            return true;
          }
          return false;
        });
      } else if (survivingQuestions.length > targetCounts.mcq) {
        survivingQuestions = survivingQuestions.slice(0, targetCounts.mcq);
      }
    }

    for (let repairPass = 0; repairPass < 2 && !isEnglishPaper; repairPass++) {
      const currentCounts = countSurvivingByType(survivingQuestions);
      const missingCounts: QuizQuestionCounts = {
        mcq: isPaperMode
          ? Math.max(0, targetCounts.mcq - currentCounts.mcq)
          : Math.max(0, targetCounts.mcq - survivingQuestions.length),
        short_2: Math.max(0, targetCounts.short_2 - currentCounts.short_2),
        short_3: Math.max(0, targetCounts.short_3 - currentCounts.short_3),
        case_study: Math.max(0, targetCounts.case_study - currentCounts.case_study),
        long_5: Math.max(0, targetCounts.long_5 - currentCounts.long_5),
      };

      const totalMissing =
        missingCounts.mcq +
        missingCounts.short_2 +
        missingCounts.short_3 +
        missingCounts.case_study +
        missingCounts.long_5;

      if (totalMissing <= 0) break;

      emitPhase(
        'Replacing invalid questions',
        `Regenerating ${totalMissing} replacement question${totalMissing === 1 ? '' : 's'} (Attempt ${repairPass + 1} of 2)...`
      );

      try {
        const avoidStems = [
          ...recentExclusionList,
          ...survivingQuestions.map((q) => q.casePassage || q.question),
        ].slice(-35);
        const syllabusGrounding = buildSyllabusGroundingSection(subject, selectedChapters);
        const slotSpecParts: string[] = [];
        if (missingCounts.mcq > 0) {
          slotSpecParts.push(
            `- ${missingCounts.mcq} MCQ question(s) ("questionType": "mcq", ${Number(marksConfig?.mcq) || 1} mark each, 4 distinct options, no "All/None of the above", exact verified correctIndex & correctAnswerText, substantive explanation)`
          );
        }
        if (missingCounts.short_2 > 0) {
          slotSpecParts.push(`- ${missingCounts.short_2} Short Answer 2-mark question(s) ("questionType": "short_2", "marks": ${Number(marksConfig?.short_2) || 2}) with complete verified modelAnswer`);
        }
        if (missingCounts.short_3 > 0) {
          slotSpecParts.push(`- ${missingCounts.short_3} Short Answer 3-mark question(s) ("questionType": "short_3", "marks": ${Number(marksConfig?.short_3) || 3}) with complete verified modelAnswer`);
        }
        if (missingCounts.case_study > 0) {
          slotSpecParts.push(
            `- ${missingCounts.case_study} Case Study question(s) ("questionType": "case_study") with accurate "casePassage" (>= 60 words) and "subQuestions" summing to ${Number(marksConfig?.case_study) || 4} marks`
          );
        }
        if (missingCounts.long_5 > 0) {
          slotSpecParts.push(`- ${missingCounts.long_5} Long Answer 5-mark question(s) ("questionType": "long_5", "marks": ${Number(marksConfig?.long_5) || 5}) with complete verified modelAnswer`);
        }

        const repairPrompt = `Generate ONLY the following replacement ${subject} (${effectiveClassLevel}) questions to fill rejected/missing slots:
${syllabusGrounding}
Difficulty: ${difficulty}
Required Replacement Counts:
${slotSpecParts.join('\n')}

Avoid repeating any of these existing questions:
${JSON.stringify(avoidStems)}
Fix previous rejection defects: ${rejectionNotes.slice(-6).join('; ') || 'Ensure strict factual accuracy, complete self-contained data, and exact chapter match'}.
Include "concept" naming the exact chapter concept tested on every question.

Return strictly JSON: { "questions": [ ... ] }`;

        const { parsed: repairParsed } = await generateWithModelFallback(
          ai,
          repairPrompt,
          ACADEMIC_SYSTEM_INSTRUCTION,
          40000,
          0.25,
          modelUsed,
          true
        );
        if (Array.isArray(repairParsed?.questions) && repairParsed.questions.length > 0) {
          const repairAudit = auditGeneratedQuestions(repairParsed.questions, {
            isPaperMode,
            isEnglishPaper: false,
            defaultQuestionType: questionType || 'mcq',
            selectedChapters,
            recentQuestions: avoidStems,
            strictAiAudit: true,
            marksConfig,
          });
          totalRejectedCount += repairAudit.rejectedReasons.length;
          for (const r of repairAudit.rejectedReasons) rejectionNotes.push(r.reason);

          let verifiedReplacements = repairAudit.validQuestions;
          if (verifiedReplacements.length > 0) {
            const repairCheck = await verifyQuestionsWithGemini(ai, verifiedReplacements, {
              subject,
              effectiveClassLevel,
              selectedChapters,
              preferredModel: modelUsed,
            });
            if (repairCheck.verificationStatus === 'partial' && verificationStatus === 'completed') {
              verificationStatus = 'partial';
              verificationNote = repairCheck.verificationNote;
            }
            if (repairCheck.rejectedIndices.size > 0) {
              totalRejectedCount += repairCheck.rejectedIndices.size;
              for (const reason of repairCheck.reasons.values()) rejectionNotes.push(reason);
              verifiedReplacements = verifiedReplacements.filter((_q, idx) => !repairCheck.rejectedIndices.has(idx));
            }
          }

          const updatedCounts = countSurvivingByType(survivingQuestions);
          for (const repQ of verifiedReplacements) {
            const t = repQ.questionType || 'mcq';
            if (isPaperMode) {
              const bucket: keyof QuizQuestionCounts =
                t === 'short_2' || t === 'short_3' || t === 'case_study' || t === 'long_5' ? t : 'mcq';
              if (updatedCounts[bucket] < targetCounts[bucket]) {
                survivingQuestions.push(repQ);
                updatedCounts[bucket]++;
              }
            } else if (survivingQuestions.length < targetCounts.mcq) {
              survivingQuestions.push(repQ);
            }
          }
        }
      } catch (repairErr: any) {
        console.warn('[AI Quiz Server] Selective regeneration pass failed:', repairErr?.message || repairErr);
      }
    }

    // NEVER pad with synthetic Mad-Libs template questions! Accuracy strictly overrides hitting requested count.
    if (survivingQuestions.length === 0) {
      throw new Error('Could not generate valid, academically verified questions matching your selected chapter(s). No defective paper was created. Please retry.');
    }

    // 4. Final quality check & Single Source of Truth canonicalization
    emitPhase('Final quality check', 'Checking numbering, section totals, marks, and generating unique filename...');

    const shortfallCount = isEnglishPaper ? 0 : Math.max(0, requestedTotalCount - survivingQuestions.length);
    const chapterGroundingNote =
      'Syllabus metadata (chapter titles and NCERT key topics) was used for grounding. Full textbook PDFs are not bundled in this project.';

    const qualityReport = {
      requestedCount: requestedTotalCount,
      validatedCount: survivingQuestions.length,
      rejectedCount: totalRejectedCount,
      shortfallCount,
      verificationStatus,
      ...(verificationNote ? { verificationNote } : {}),
      chapterGroundingNote,
      phases: [...recordedPhases, 'Paper ready'],
      ...(rejectionNotes.length > 0 ? { rejectionSamples: Array.from(new Set(rejectionNotes)).slice(0, 5) } : {}),
    };

    const draftQuiz: any = {
      ...parsedMeta,
      id: `quiz-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      title:
        parsedMeta?.title ||
        paperConfig?.examName ||
        `${subject} — ${selectedChapters.length === 1 ? selectedChapters[0] : 'Assessment'}`,
      timeLimitSeconds:
        Number(parsedMeta?.timeLimitSeconds) ||
        (isPaperMode
          ? (Number(req.body?.durationMinutes || paperConfig?.durationMinutes) || (isEnglishPaper ? 180 : 90)) * 60
          : Math.max(25, Math.min(30, survivingQuestions.length) * 45)),
      description:
        parsedMeta?.description ||
        `${effectiveClassLevel} ${stream} ${subject} assessment covering ${selectedChapters.join(', ')}.`,
      questions: survivingQuestions,
      stream,
      subject,
      chapters: selectedChapters,
      chapter: selectedChapters.join(', '),
      difficulty,
      questionType: isPaperMode ? 'mixed' : questionType,
      createdAt: Date.now(),
      source: 'ai',
      classLevel: effectiveClassLevel,
      createdBy: teacherName,
      modelUsed,
      qualityReport,
      paperConfig: isPaperMode
        ? {
            examName:
              req.body?.examName ||
              paperConfig?.examName ||
              (isEnglishPaper ? 'CBSE Class 11 English Core Examination' : `CBSE ${resolvedClassLevel} Examination`),
            examDate: req.body?.examDate || paperConfig?.examDate || '',
            durationMinutes: Number(req.body?.durationMinutes || paperConfig?.durationMinutes) || (isEnglishPaper ? 180 : 90),
            generalInstructions: paperConfig?.generalInstructions || [
              'All questions are compulsory.',
              'Read each question carefully before attempting.',
              'Marks are indicated against each question.',
            ],
            isQuestionPaper: true,
          }
        : undefined,
    };

    // Build canonical model from the final validated question array (Single Source of Truth)
    const canonical = buildCanonicalPaperModel(draftQuiz);
    const orderedValidatedQuestions = canonical.flatQuestions.map((entry) => entry.question);
    const uniqueFilename = generateUniquePaperFilename(draftQuiz, { includeAnswerKey: false });

    const finalQuiz: any = {
      ...draftQuiz,
      questions: orderedValidatedQuestions,
      downloadFilename: uniqueFilename,
      qualityReport: {
        ...qualityReport,
        validatedCount: canonical.totalQuestions,
        shortfallCount: isEnglishPaper ? 0 : Math.max(0, requestedTotalCount - canonical.totalQuestions),
      },
    };

    if (isEnglishPaper) {
      finalQuiz.isEnglishPaper = true;
      finalQuiz.isQuestionPaper = true;
    }

    if (assignmentMode === 'skip' || (assignmentMode as any) === 'none') {
      finalQuiz.assignmentMode = 'skip';
      finalQuiz.assignedStudentIds = [];
      finalQuiz.assignedStudentNames = [];
    } else if (Array.isArray(assignedStudentIds) && assignedStudentIds.length > 0) {
      finalQuiz.assignedStudentIds = Array.from(new Set(assignedStudentIds));
      finalQuiz.assignedStudentNames = Array.isArray(assignedStudentNames) ? assignedStudentNames : undefined;
      finalQuiz.assignmentMode = assignmentMode || 'individual';
      finalQuiz.assignedAt = Date.now();
    }

    if (isPaperMode) {
      finalQuiz.paperConfig = {
        ...finalQuiz.paperConfig,
        totalMarks: canonical.totalMarks,
        generalInstructions: canonical.generalInstructions,
        isQuestionPaper: true,
      };
      finalQuiz.questionsCountByType = canonical.countsByType;
      finalQuiz.marksConfig = marksConfig;
    }

    emitPhase('Paper ready', `${canonical.totalQuestions} validated questions (${canonical.totalMarks} Marks).`);
    return sendResponse(200, {
      success: true,
      quiz: finalQuiz,
      modelUsed,
      qualityReport: finalQuiz.qualityReport,
    });
  } catch (err: any) {
    const rawErrMsg = String(err?.message || err || 'Unknown upstream error');
    console.warn('[AI Quiz Server] Gemini primary & retry pass failed:', rawErrMsg);

    return sendResponse(502, {
      error: `Gemini question generation failed: ${rawErrMsg} No defective fallback paper was created.`,
      code: 'GEMINI_GENERATION_FAILED',
      retryable: true,
      model: CANDIDATE_MODELS[0],
    });
  }
});

// Single Question Regeneration Endpoint for Teacher Review Mode
app.post('/api/gemini/quiz/regenerate-question', async (req, res) => {
  const {
    classLevel = 'Class 11TH',
    stream = 'PCM',
    subject,
    chapter,
    difficulty = 'Medium',
    questionType = 'mcq',
    currentQuestionText = '',
    instructions = '',
    targetMarks = 1,
  } = req.body || {};

  if (!subject || typeof subject !== 'string' || !subject.trim()) {
    return res.status(400).json({ error: 'Subject is required.' });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  const disallowFallback = Boolean(req.body?.disallowFallback);
  if (req.body?.fastVerify) {
    const fallback = synthesizeRegeneratedQuestion(req.body, 'gemini-3-flash-preview');
    return res.status(fallback.status).json(fallback.body);
  }
  if (!apiKey || apiKey.trim() === '' || apiKey === 'MY_GEMINI_API_KEY') {
    if (disallowFallback) {
      return res.status(502).json({
        error: 'Gemini API key is not configured on the server. No defective fallback question was created.',
        code: 'GEMINI_REGEN_FAILED',
        retryable: false,
      });
    }
    const fallback = synthesizeRegeneratedQuestion(req.body, 'gemini-3-flash-preview');
    return res.status(fallback.status).json(fallback.body);
  }

  try {
    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } }
    });

    const resolvedClass = getSubjectClassLevel(subject);
    const effectiveClassLevel =
      classLevel && String(classLevel).toLowerCase().includes('12')
        ? 'Class 12TH'
        : resolvedClass === 'Class 12'
        ? 'Class 12TH'
        : classLevel || 'Class 11TH';
    const syllabusGrounding = buildSyllabusGroundingSection(subject, [chapter || 'Core Chapter']);

    let prompt: string;

    if (questionType === 'case_study') {
      prompt = `Generate exactly ONE fresh, high-quality replacement CASE STUDY question for CBSE ${effectiveClassLevel}.
Subject: ${subject}
Stream: ${stream}
${syllabusGrounding}
Difficulty: ${difficulty}
Total Marks: ${targetMarks || 4}
Previous Question to REPLACE (do NOT repeat): "${currentQuestionText}"
Instructions: ${instructions || 'NCERT based, high academic rigor'}

Return strictly a valid JSON object matching this schema with NO markdown code fences:
{
  "question": "Read the following passage and answer the subquestions that follow:",
  "casePassage": "Rich academic case study scenario or experimental context here...",
  "marks": ${targetMarks || 4},
  "subQuestions": [
    {
      "subNumber": "(i)",
      "question": "First analytical question based on passage?",
      "questionType": "written",
      "marks": 2,
      "modelAnswer": "Model answer points."
    },
    {
      "subNumber": "(ii)",
      "question": "Second analytical question based on passage?",
      "questionType": "written",
      "marks": 2,
      "modelAnswer": "Model answer points."
    }
  ],
  "chapter": "${chapter || 'Core Chapter'}"
}`;
    } else if (questionType === 'short_2' || questionType === 'short_3' || questionType === 'long_5') {
      const marksVal = questionType === 'short_2' ? 2 : questionType === 'short_3' ? 3 : 5;
      prompt = `Generate exactly ONE fresh, high-quality replacement WRITTEN question for CBSE ${effectiveClassLevel}.
Subject: ${subject}
Stream: ${stream}
${syllabusGrounding}
Question Format: ${questionType} (${marksVal} marks)
Difficulty: ${difficulty}
Previous Question to REPLACE (do NOT repeat): "${currentQuestionText}"
Instructions: ${instructions || 'NCERT based, verified arithmetic and theoretical depth'}

Return strictly a valid JSON object matching this schema with NO markdown code fences:
{
  "question": "Fresh academic question text?",
  "marks": ${marksVal},
  "modelAnswer": "Comprehensive model answer points as per CBSE marking scheme.",
  "explanation": "Key scoring breakdown and rubric.",
  "chapter": "${chapter || 'Core Chapter'}"
}`;
    } else {
      prompt = `Generate exactly ONE fresh, high-quality replacement MCQ question for CBSE ${effectiveClassLevel}.
Subject: ${subject}
Stream: ${stream}
${syllabusGrounding}
Difficulty: ${difficulty}
Question Type: ${questionType}
Previous Question to REPLACE (do NOT repeat this question or its specific numbers): "${currentQuestionText}"
Instructions: ${instructions || 'NCERT based, verified arithmetic'}

IMPORTANT:
- Provide 4 distinct options without "A.", "B." prefixes and NEVER use "All of the above" or "None of the above".
- Provide BOTH "correctIndex" (0, 1, 2, or 3) AND "correctAnswerText" matching options[correctIndex].

Return strictly a valid JSON object matching this schema with NO markdown code fences:
{
  "question": "Fresh replacement question text?",
  "options": ["Choice 1", "Choice 2", "Choice 3", "Choice 4"],
  "correctIndex": 2,
  "correctAnswerText": "Choice 3",
  "marks": ${targetMarks || 1},
  "explanation": "Clear academic step-by-step explanation referencing the exact answer value.",
  "chapter": "${chapter || 'Core Chapter'}"
}`;
    }

    let lastRejection = '';
    for (let attempt = 0; attempt < 2; attempt++) {
      const attemptPrompt =
        attempt === 0
          ? prompt
          : `${prompt}\n\nPrevious attempt was rejected because: ${lastRejection}. Fix that issue completely and generate a brand-new verified question.`;
      const { text, modelUsed } = await generateWithModelFallback(
        ai,
        attemptPrompt,
        ACADEMIC_SYSTEM_INSTRUCTION,
        18000,
        attempt === 0 ? 0.35 : 0.2
      );
      const parsed = extractJsonObject(text);

      if (!parsed.question) {
        lastRejection = 'Invalid replacement question structure received.';
        continue;
      }

      const regenAudit = auditGeneratedQuestions(
        [
          {
            ...parsed,
            questionType: parsed.questionType || questionType,
            marks: Number(parsed.marks) || targetMarks || 1,
            chapter: parsed.chapter || chapter,
          },
        ],
        {
          isPaperMode: questionType !== 'mcq',
          defaultQuestionType: questionType,
          selectedChapters: [chapter || 'Core Chapter'],
          recentQuestions: currentQuestionText ? [currentQuestionText] : [],
          strictAiAudit: true,
        }
      );

      if (regenAudit.validQuestions.length === 0) {
        lastRejection = regenAudit.rejectedReasons[0]?.reason || 'Regenerated question failed validation.';
        continue;
      }

      const candidateQ = regenAudit.validQuestions[0];
      const verification = await verifyQuestionsWithGemini(ai, [candidateQ], {
        subject,
        effectiveClassLevel,
        selectedChapters: [chapter || 'Core Chapter'],
        preferredModel: modelUsed,
      });
      if (verification.rejectedIndices.has(0)) {
        lastRejection = verification.reasons.get(0) || 'Regenerated question failed factual verification.';
        continue;
      }

      return res.json({ success: true, question: candidateQ, modelUsed });
    }

    throw new Error(lastRejection || 'Regenerated question failed validation after retry.');
  } catch (err: any) {
    const rawErrMsg = String(err?.message || err || 'Unknown upstream error');
    console.warn('[AI Quiz Server] Regenerate question failed:', rawErrMsg);
    if (disallowFallback) {
      return res.status(502).json({
        error: `Gemini could not generate a verified replacement question: ${rawErrMsg} No fallback question was created.`,
        code: 'GEMINI_REGEN_FAILED',
        retryable: true,
      });
    }
    const fallback = synthesizeRegeneratedQuestion(req.body, 'gemini-3-flash-preview');
    return res.status(fallback.status).json(fallback.body);
  }
});

// Helper for semver normalization and numeric comparison
function normalizeServerVersion(v: unknown): string {
  if (typeof v !== 'string') return '';
  return v.trim().replace(/^[vV]/, '').trim();
}

function isValidServerSemver(v: unknown): boolean {
  const clean = normalizeServerVersion(v);
  if (!clean) return false;
  return /^\d+\.\d+(\.\d+)?(-[0-9A-Za-z.-]+)?(\+[0-9A-Za-z.-]+)?$/.test(clean);
}

function compareVersions(v1: string, v2: string): number {
  const clean1 = normalizeServerVersion(v1 || '0.0.0').split(/[-+]/)[0];
  const clean2 = normalizeServerVersion(v2 || '0.0.0').split(/[-+]/)[0];
  const parts1 = clean1.split('.').map((n) => {
    const parsed = parseInt(n, 10);
    return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
  });
  const parts2 = clean2.split('.').map((n) => {
    const parsed = parseInt(n, 10);
    return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
  });
  for (let i = 0; i < Math.max(parts1.length, parts2.length); i++) {
    const p1 = parts1[i] || 0;
    const p2 = parts2[i] || 0;
    if (p1 > p2) return 1;
    if (p1 < p2) return -1;
  }
  return 0;
}

// 0. Server-assisted PDF Download Bridge for Installed Android APK & Mobile WebViews
interface PreparedPdfEntry {
  buffer: Buffer;
  filename: string;
  createdAt: number;
}

const pdfDownloadStore = new Map<string, PreparedPdfEntry>();
const PDF_STORE_TTL_MS = 30 * 60 * 1000; // 30 minutes

function cleanupExpiredPdfs() {
  const now = Date.now();
  for (const [token, entry] of pdfDownloadStore.entries()) {
    if (now - entry.createdAt > PDF_STORE_TTL_MS) {
      pdfDownloadStore.delete(token);
    }
  }
}

function sanitizePdfFilename(rawName: unknown): string {
  const fallback = 'NEXORA_Class11_Question_Paper.pdf';
  if (typeof rawName !== 'string' || !rawName.trim()) return fallback;
  const cleaned = rawName
    .trim()
    .replace(/[^a-zA-Z0-9._-]/g, '_')
    .replace(/_+/g, '_');
  if (!cleaned) return fallback;
  return cleaned.toLowerCase().endsWith('.pdf') ? cleaned : `${cleaned}.pdf`;
}

app.post('/api/pdf/prepare', (req, res) => {
  try {
    cleanupExpiredPdfs();
    const { base64, filename } = req.body || {};
    if (!base64 || typeof base64 !== 'string') {
      return res.status(400).json({
        success: false,
        error: 'Missing PDF base64 payload.',
      });
    }

    const stripped = base64.replace(/^data:application\/pdf;base64,/i, '').trim();
    const buffer = Buffer.from(stripped, 'base64');

    // Verify valid PDF binary signature (%PDF-) and non-empty size
    if (buffer.length < 100 || buffer.subarray(0, 5).toString('ascii') !== '%PDF-') {
      return res.status(400).json({
        success: false,
        error: 'Generated file is not a valid PDF document.',
      });
    }

    const safeFilename = sanitizePdfFilename(filename);
    const token = `pdf_${Date.now()}_${Math.random().toString(36).substring(2, 10)}`;
    pdfDownloadStore.set(token, {
      buffer,
      filename: safeFilename,
      createdAt: Date.now(),
    });

    const encodedFile = encodeURIComponent(safeFilename);
    return res.json({
      success: true,
      token,
      filename: safeFilename,
      byteLength: buffer.length,
      // /downloads/nexora-paper/... matches the Android APK MainActivity native external downloader rule (/downloads/nexora-)
      downloadPath: `/downloads/nexora-paper/${token}/${encodedFile}`,
      apiDownloadPath: `/api/pdf/download/${token}/${encodedFile}`,
    });
  } catch (err: any) {
    return res.status(500).json({
      success: false,
      error: err?.message || 'Failed to prepare PDF download on server.',
    });
  }
});

app.get(['/downloads/nexora-paper/:token/:filename', '/api/pdf/download/:token/:filename'], (req, res) => {
  cleanupExpiredPdfs();
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, HEAD, OPTIONS');
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');

  const token = String(req.params.token || '').trim();
  const requestedFilename = String(req.params.filename || '')
    .replace(/[^a-zA-Z0-9._-]/g, '_')
    .replace(/_+/g, '_');

  const entry = pdfDownloadStore.get(token);
  if (!entry) {
    // Support stateless Android APK external downloader via compact ?spec= query parameter
    const specParam = typeof req.query.spec === 'string' ? req.query.spec.trim() : '';
    if (specParam === 'timetable' || specParam === 'timetable_winter' || specParam === 'timetable_summer' || specParam === 'timetable_old') {
      try {
        const version = (specParam === 'timetable_summer' || specParam === 'timetable_old') ? 'summer' : 'winter';
        const built = buildTimetablePdfDocument(version);
        const buf = Buffer.from(built.uint8);
        const dlName = requestedFilename.endsWith('.pdf') ? requestedFilename : built.filename;
        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader('Content-Disposition', `attachment; filename="${dlName}"`);
        res.setHeader('Content-Length', String(buf.length));
        return res.status(200).send(buf);
      } catch (err: any) {
        console.error('[PDF Spec Reconstruct] Timetable failed:', err);
      }
    } else if (specParam) {
      try {
        const decoded = decodeCompactQuizSpec(specParam);
        if (decoded && decoded.quiz) {
          const built = buildQuestionPaperPdfDocument(decoded.quiz, {
            includeAnswerKey: decoded.includeAnswerKey,
          });
          const buf = Buffer.from(built.uint8);
          const dlName = requestedFilename.endsWith('.pdf') ? requestedFilename : built.filename;
          res.setHeader('Content-Type', 'application/pdf');
          res.setHeader('Content-Disposition', `attachment; filename="${dlName}"`);
          res.setHeader('Content-Length', String(buf.length));
          return res.status(200).send(buf);
        }
      } catch (err: any) {
        console.error('[PDF Spec Reconstruct] Question paper failed:', err);
      }
    }

    return res.status(404).json({
      success: false,
      error: 'Prepared PDF link has expired or does not exist. Please click Download PDF again.',
    });
  }

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="${entry.filename}"`);
  res.setHeader('Content-Length', String(entry.buffer.length));
  return res.status(200).send(entry.buffer);
});

// 1. Static APK & release manifest handler with proper MIME, CORS, and Cache-Control
app.use('/downloads', (req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, HEAD, OPTIONS');
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('Expires', '0');

  if (req.method === 'OPTIONS') {
    return res.sendStatus(204);
  }

  const requestedFile = req.path.replace(/^\//, '');
  const safePath = path.resolve(__dirname, 'public/downloads', requestedFile);
  if (!safePath.startsWith(path.resolve(__dirname, 'public/downloads'))) {
    return res.status(403).send('Forbidden');
  }

  if (fs.existsSync(safePath) && fs.statSync(safePath).isFile()) {
    if (requestedFile.endsWith('.apk')) {
      res.setHeader('Content-Type', 'application/vnd.android.package-archive');
      res.setHeader('Content-Disposition', `attachment; filename="${path.basename(safePath)}"`);
    } else if (requestedFile.endsWith('.json')) {
      res.setHeader('Content-Type', 'application/json');
    }
    return res.sendFile(safePath);
  }

  if (/^nexora-v[\d.]+\.apk$/i.test(requestedFile)) {
    const fallbackApk = path.resolve(__dirname, 'public/downloads/nexora-release.apk');
    if (fs.existsSync(fallbackApk) && fs.statSync(fallbackApk).isFile()) {
      res.setHeader('Content-Type', 'application/vnd.android.package-archive');
      res.setHeader('Content-Disposition', `attachment; filename="${path.basename(requestedFile)}"`);
      return res.sendFile(fallbackApk);
    }
  }
  next();
});

// 2. Check for Updates Endpoint
app.get('/api/updates/check', (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('Expires', '0');

  try {
    const releaseFilePath = path.resolve(__dirname, 'public/downloads/release-info.json');
    if (!fs.existsSync(releaseFilePath)) {
      return res.status(404).json({
        updateAvailable: false,
        error: 'No published release metadata found on server.'
      });
    }

    const releaseData = JSON.parse(fs.readFileSync(releaseFilePath, 'utf8'));
    if (!releaseData || typeof releaseData !== 'object' || !isValidServerSemver(releaseData.version)) {
      return res.status(500).json({
        updateAvailable: false,
        error: 'Server release metadata is malformed or missing a valid version.'
      });
    }

    const rawClientVersion = String(req.query.currentVersion || req.query.version || '1.0.0').trim();
    const clientVersion = isValidServerSemver(rawClientVersion)
      ? normalizeServerVersion(rawClientVersion)
      : '1.0.0';
    const latestVersion = normalizeServerVersion(releaseData.version);
    const clientVersionCode = parseInt(String(req.query.versionCode || '0'), 10) || 0;
    const latestVersionCode = Number(releaseData.versionCode) || 1;

    // Compare both semantic version and integer versionCode (only use versionCode tie-breaker when semver is equal)
    const semverCmp = compareVersions(latestVersion, clientVersion);
    const isSemverNewer = semverCmp > 0;
    const isCodeNewer = semverCmp === 0 && clientVersionCode > 0 && latestVersionCode > clientVersionCode;
    const isNewer = isSemverNewer || isCodeNewer;

    const apkPath = path.resolve(__dirname, 'public/downloads/nexora-release.apk');
    const apkExists = fs.existsSync(apkPath) && fs.statSync(apkPath).size > 50000;

    return res.json({
      updateAvailable: isNewer,
      clientVersion,
      clientVersionCode,
      latestVersion,
      version: latestVersion,
      versionCode: latestVersionCode,
      releaseDate: releaseData.releaseDate,
      releaseNotes: releaseData.releaseNotes,
      apkUrl: releaseData.apkUrl || '/downloads/nexora-release.apk',
      versionedApkUrl: releaseData.versionedApkUrl || releaseData.apkUrl || '/downloads/nexora-release.apk',
      apkSize: releaseData.apkSize,
      sha256: releaseData.sha256,
      minSupportedVersion: releaseData.minSupportedVersion || '1.0.0',
      platform: releaseData.platform || 'android',
      apkReady: apkExists,
      packageName: releaseData.packageName || 'com.theabhinavschool.nexora',
      appName: releaseData.appName || 'NEXORA',
      checkedAt: new Date().toISOString()
    });
  } catch (err: any) {
    return res.status(500).json({ error: 'Failed to read update manifest', details: err?.message });
  }
});

// 3. Quiz Attempts Offline Synchronization Endpoints (Idempotent + Validated)
const ATTEMPTS_STORE_PATH = path.resolve(__dirname, 'data/server-quiz-attempts.json');

function readServerAttempts(): any[] {
  try {
    if (fs.existsSync(ATTEMPTS_STORE_PATH)) {
      const parsed = JSON.parse(fs.readFileSync(ATTEMPTS_STORE_PATH, 'utf8'));
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {}
  return [];
}

function writeServerAttempts(attempts: any[]) {
  try {
    if (!Array.isArray(attempts)) return;
    // Never overwrite existing non-empty server attempts with an empty array
    const current = readServerAttempts();
    if (attempts.length === 0 && current.length > 0) return;

    const dir = path.dirname(ATTEMPTS_STORE_PATH);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(ATTEMPTS_STORE_PATH, JSON.stringify(attempts, null, 2), 'utf8');
  } catch (e) {
    console.error('Failed to write server attempts:', e);
  }
}

app.post('/api/quizzes/attempts/sync', (req, res) => {
  try {
    const { attempts } = req.body;
    if (!Array.isArray(attempts)) {
      return res.status(400).json({ error: 'Expected attempts array' });
    }

    const existing = readServerAttempts();
    const existingMap = new Map<string, any>(existing.map((a: any) => [a.id, a]));
    const syncedIds: string[] = [];
    const now = Date.now();

    for (const att of attempts) {
      if (
        att &&
        typeof att === 'object' &&
        typeof att.id === 'string' &&
        att.id.trim() &&
        typeof att.quizId === 'string' &&
        att.quizId.trim() &&
        (att.studentId || att.studentName) &&
        att.completedStatus !== 'incomplete' &&
        Number(att.totalQuestions) > 0
      ) {
        const cleanId = att.id.trim();
        const totalQ = Math.max(1, Number(att.totalQuestions) || 1);
        const correctC = Math.min(totalQ, Math.max(0, Number(att.correctAnswers) || 0));
        const verifiedScore = Number(att.score) >= 0 ? Number(att.score) : correctC * 10;
        const verifiedAccuracy = Math.min(100, Math.max(0, Math.round((correctC / totalQ) * 100)));
        const completedAt = Number(att.completedAt || att.timestamp) || now;

        const sanitizedRecord = {
          ...att,
          id: cleanId,
          totalQuestions: totalQ,
          correctAnswers: correctC,
          score: verifiedScore,
          accuracy: verifiedAccuracy,
          timestamp: completedAt,
          completedAt,
          completedStatus: 'completed',
          synced: true,
          syncedAt: att.syncedAt || now,
          syncStatus: 'synced',
          serverReceivedAt: existingMap.get(cleanId)?.serverReceivedAt || now,
        };

        if (!existingMap.has(cleanId)) {
          existingMap.set(cleanId, sanitizedRecord);
        } else {
          // Idempotent merge: preserve earliest serverReceivedAt, never downgrade score
          const prev = existingMap.get(cleanId);
          if ((sanitizedRecord.score || 0) >= (prev.score || 0)) {
            existingMap.set(cleanId, {
              ...prev,
              ...sanitizedRecord,
              serverReceivedAt: prev.serverReceivedAt || now,
            });
          }
        }
        syncedIds.push(cleanId);
      }
    }

    const mergedAll = Array.from(existingMap.values()).sort(
      (a, b) => (b.completedAt || b.timestamp || 0) - (a.completedAt || a.timestamp || 0)
    );
    if (mergedAll.length > 0) {
      writeServerAttempts(mergedAll);
    }

    return res.json({
      success: true,
      syncedIds,
      attempts: mergedAll,
      totalCount: mergedAll.length,
      syncedAt: now,
    });
  } catch (err: any) {
    return res.status(500).json({ error: 'Sync failed', details: err?.message });
  }
});

app.get('/api/quizzes/attempts', (_req, res) => {
  const attempts = readServerAttempts();
  return res.json({
    success: true,
    attempts,
    totalCount: attempts.length,
    checkedAt: Date.now(),
  });
});

// 4. Update Manifest Direct Access
app.get('/api/updates/manifest', (_req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
  const releaseFilePath = path.resolve(__dirname, 'public/downloads/release-info.json');
  if (fs.existsSync(releaseFilePath)) {
    return res.sendFile(releaseFilePath);
  }
  return res.status(404).json({ error: 'Release manifest not found' });
});

// 4b. Custom Background Studio Persistence & Cross-Device Sync API
const BG_STORAGE_DIR = path.resolve(__dirname, 'data/backgrounds');
const BG_PREFS_PATH = path.resolve(__dirname, 'data/background-preferences.json');
const DEFAULT_BG_SYNC_KEY = 'nexora-class11-default';

interface StoredBackgroundPreferences {
  mode: 'default' | 'solid' | 'image';
  solidColor: string;
  imageUrl?: string;
  fit: 'cover' | 'contain' | 'center';
  position: 'center' | 'top' | 'bottom' | 'left' | 'right';
  brightness: number;
  overlayOpacity: number;
  syncKey: string;
  updatedAt: number;
}

const DEFAULT_BACKGROUND_PREFS: StoredBackgroundPreferences = {
  mode: 'default',
  solidColor: '#050507',
  imageUrl: undefined,
  fit: 'cover',
  position: 'center',
  brightness: 100,
  overlayOpacity: 45,
  syncKey: DEFAULT_BG_SYNC_KEY,
  updatedAt: 0,
};

function sanitizeBgSyncKey(raw: unknown): string {
  if (typeof raw !== 'string') return DEFAULT_BG_SYNC_KEY;
  const cleaned = raw.trim().toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 48);
  return cleaned.length >= 3 ? cleaned : DEFAULT_BG_SYNC_KEY;
}

function readAllBackgroundPreferences(): Record<string, StoredBackgroundPreferences> {
  try {
    if (fs.existsSync(BG_PREFS_PATH)) {
      const parsed = JSON.parse(fs.readFileSync(BG_PREFS_PATH, 'utf8'));
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        return parsed;
      }
    }
  } catch (e) {
    console.warn('[Background Studio] Failed to read preferences:', e);
  }
  return {};
}

function writeAllBackgroundPreferences(prefsMap: Record<string, StoredBackgroundPreferences>): void {
  const dir = path.dirname(BG_PREFS_PATH);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  const tmpPath = `${BG_PREFS_PATH}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(prefsMap, null, 2), 'utf8');
  fs.renameSync(tmpPath, BG_PREFS_PATH);
}

function detectImageTypeFromBuffer(buf: Buffer): { ext: string; mime: string } | null {
  if (buf.length < 12) return null;
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) {
    return { ext: 'png', mime: 'image/png' };
  }
  // JPEG: FF D8 FF
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return { ext: 'jpg', mime: 'image/jpeg' };
  }
  // GIF: GIF87a or GIF89a
  const gifSig = buf.subarray(0, 6).toString('ascii');
  if (gifSig === 'GIF87a' || gifSig === 'GIF89a') {
    return { ext: 'gif', mime: 'image/gif' };
  }
  // WEBP: RIFF....WEBP
  if (buf.subarray(0, 4).toString('ascii') === 'RIFF' && buf.subarray(8, 12).toString('ascii') === 'WEBP') {
    return { ext: 'webp', mime: 'image/webp' };
  }
  return null;
}

app.post('/api/backgrounds/upload', (req, res) => {
  try {
    const { dataUrl, syncKey } = req.body || {};
    if (typeof dataUrl !== 'string' || !dataUrl.trim()) {
      return res.status(400).json({ error: 'Missing image data payload.' });
    }

    const match = /^data:(image\/(?:png|jpeg|jpg|webp|gif));base64,([A-Za-z0-9+/=]+)$/i.exec(
      dataUrl.trim()
    );
    if (!match) {
      return res.status(400).json({
        error: 'Unsupported image format. Please upload PNG, JPEG, WEBP, or GIF.',
      });
    }

    const buffer = Buffer.from(match[2], 'base64');
    if (buffer.length === 0 || buffer.length > 8 * 1024 * 1024) {
      return res.status(400).json({
        error: 'Image must be non-empty and under 8 MB.',
      });
    }

    const detected = detectImageTypeFromBuffer(buffer);
    if (!detected) {
      return res.status(400).json({
        error: 'Uploaded file failed binary image verification.',
      });
    }

    if (!fs.existsSync(BG_STORAGE_DIR)) {
      fs.mkdirSync(BG_STORAGE_DIR, { recursive: true });
    }

    const safeSyncKey = sanitizeBgSyncKey(syncKey);
    const id = crypto.randomBytes(8).toString('hex');
    const storedFilename = `${safeSyncKey}_${Date.now()}_${id}.${detected.ext}`;
    const targetPath = path.resolve(BG_STORAGE_DIR, storedFilename);
    if (!targetPath.startsWith(BG_STORAGE_DIR)) {
      return res.status(403).json({ error: 'Invalid storage path.' });
    }

    fs.writeFileSync(targetPath, buffer);
    const imageUrl = `/api/backgrounds/image/${storedFilename}`;

    return res.json({
      success: true,
      filename: storedFilename,
      imageUrl,
      byteLength: buffer.length,
    });
  } catch (err: any) {
    return res.status(500).json({
      error: err?.message || 'Failed to save uploaded background image.',
    });
  }
});

app.get('/api/backgrounds/image/:filename', (req, res) => {
  const filename = String(req.params.filename || '').trim();
  if (!/^[a-zA-Z0-9_-]+\.(png|jpg|jpeg|webp|gif)$/i.test(filename)) {
    return res.status(400).json({ error: 'Invalid background image filename.' });
  }
  const filePath = path.resolve(BG_STORAGE_DIR, filename);
  if (!filePath.startsWith(BG_STORAGE_DIR) || !fs.existsSync(filePath)) {
    return res.status(404).json({ error: 'Background image not found.' });
  }
  res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
  return res.sendFile(filePath);
});

app.get('/api/backgrounds/preferences', (req, res) => {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
  const syncKey = sanitizeBgSyncKey(req.query.syncKey);
  const all = readAllBackgroundPreferences();
  const prefs = all[syncKey] || { ...DEFAULT_BACKGROUND_PREFS, syncKey };
  return res.json({
    success: true,
    syncKey,
    preferences: prefs,
  });
});

app.put('/api/backgrounds/preferences', (req, res) => {
  try {
    const body = req.body || {};
    const syncKey = sanitizeBgSyncKey(body.syncKey);
    const mode = body.mode === 'solid' || body.mode === 'image' ? body.mode : 'default';
    const rawColor = typeof body.solidColor === 'string' ? body.solidColor.trim() : '#050507';
    const solidColor = /^#[0-9a-fA-F]{6}$/.test(rawColor) ? rawColor : '#050507';
    const fit = body.fit === 'contain' || body.fit === 'center' ? body.fit : 'cover';
    const validPositions = ['center', 'top', 'bottom', 'left', 'right'];
    const position = validPositions.includes(body.position) ? body.position : 'center';
    const brightness = Math.min(150, Math.max(30, Math.round(Number(body.brightness) || 100)));
    const overlayOpacity = Math.min(90, Math.max(0, Math.round(Number(body.overlayOpacity) ?? 45)));

    let imageUrl: string | undefined;
    if (mode === 'image' && typeof body.imageUrl === 'string' && body.imageUrl.trim()) {
      const candidate = body.imageUrl.trim();
      if (/^\/api\/backgrounds\/image\/[a-zA-Z0-9_-]+\.(png|jpg|jpeg|webp|gif)$/i.test(candidate)) {
        imageUrl = candidate;
      }
    }

    const updated: StoredBackgroundPreferences = {
      mode: mode === 'image' && !imageUrl ? 'default' : mode,
      solidColor,
      imageUrl,
      fit,
      position,
      brightness,
      overlayOpacity,
      syncKey,
      updatedAt: Date.now(),
    };

    const all = readAllBackgroundPreferences();
    all[syncKey] = updated;
    writeAllBackgroundPreferences(all);

    return res.json({
      success: true,
      syncKey,
      preferences: updated,
    });
  } catch (err: any) {
    return res.status(500).json({
      error: err?.message || 'Failed to save background preferences.',
    });
  }
});

app.delete('/api/backgrounds/preferences', (req, res) => {
  try {
    const syncKey = sanitizeBgSyncKey(req.query.syncKey || req.body?.syncKey);
    const all = readAllBackgroundPreferences();
    const resetPrefs: StoredBackgroundPreferences = {
      ...DEFAULT_BACKGROUND_PREFS,
      syncKey,
      updatedAt: Date.now(),
    };
    all[syncKey] = resetPrefs;
    writeAllBackgroundPreferences(all);

    return res.json({
      success: true,
      syncKey,
      preferences: resetPrefs,
    });
  } catch (err: any) {
    return res.status(500).json({
      error: err?.message || 'Failed to reset background preferences.',
    });
  }
});

// 4c. Website Theme Studio Persistence & Cross-Device Sync API
const THEME_PREFS_PATH = path.resolve(__dirname, 'data/theme-preferences.json');

interface StoredThemePreferences {
  presetId: string;
  name: string;
  mainColor: string;
  secondaryColor: string;
  accentColor: string;
  canvasMode: 'default' | 'solid' | 'image';
  backgroundColor: string;
  surfaceColor: string;
  textPrimary: string;
  textSecondary: string;
  syncKey: string;
  updatedAt: number;
}

const DEFAULT_THEME_PREFS: StoredThemePreferences = {
  presetId: 'emerald-gold',
  name: 'Original NEXORA Emerald & Gold',
  mainColor: '#1f4f39',
  secondaryColor: '#789c80',
  accentColor: '#c9a24d',
  canvasMode: 'default',
  backgroundColor: '#050507',
  surfaceColor: '#111315',
  textPrimary: '#f3efe6',
  textSecondary: '#c9c2b6',
  syncKey: DEFAULT_BG_SYNC_KEY,
  updatedAt: 0,
};

function sanitizeHexColor(raw: unknown, fallback: string): string {
  if (typeof raw !== 'string') return fallback;
  const cleaned = raw.trim().toLowerCase();
  if (/^#[0-9a-f]{6}$/.test(cleaned)) return cleaned;
  return fallback;
}

function readAllThemePreferences(): Record<string, StoredThemePreferences> {
  try {
    if (fs.existsSync(THEME_PREFS_PATH)) {
      const parsed = JSON.parse(fs.readFileSync(THEME_PREFS_PATH, 'utf8'));
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        return parsed;
      }
    }
  } catch (e) {
    console.warn('[Theme Studio] Failed to read preferences:', e);
  }
  return {};
}

function writeAllThemePreferences(prefsMap: Record<string, StoredThemePreferences>): void {
  const dir = path.dirname(THEME_PREFS_PATH);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  const tmpPath = `${THEME_PREFS_PATH}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(prefsMap, null, 2), 'utf8');
  fs.renameSync(tmpPath, THEME_PREFS_PATH);
}

app.get('/api/theme/preferences', (req, res) => {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
  const syncKey = sanitizeBgSyncKey(req.query.syncKey);
  const all = readAllThemePreferences();
  const prefs = all[syncKey] || { ...DEFAULT_THEME_PREFS, syncKey };
  return res.json({
    success: true,
    syncKey,
    preferences: prefs,
  });
});

app.put('/api/theme/preferences', (req, res) => {
  try {
    const body = req.body || {};
    const syncKey = sanitizeBgSyncKey(body.syncKey);
    const validPresets = new Set([
      'emerald-gold',
      'midnight-black',
      'forest-green',
      'ocean-blue',
      'royal-purple',
      'crimson',
      'sunset-orange',
      'minimal-light',
      'custom',
    ]);
    const presetId = validPresets.has(String(body.presetId))
      ? String(body.presetId)
      : DEFAULT_THEME_PREFS.presetId;
    const canvasMode: 'default' | 'solid' | 'image' =
      body.canvasMode === 'solid' || body.canvasMode === 'image' ? body.canvasMode : 'default';

    const updated: StoredThemePreferences = {
      presetId,
      name:
        typeof body.name === 'string' && body.name.trim()
          ? body.name.trim().slice(0, 60)
          : DEFAULT_THEME_PREFS.name,
      mainColor: sanitizeHexColor(body.mainColor, DEFAULT_THEME_PREFS.mainColor),
      secondaryColor: sanitizeHexColor(body.secondaryColor, DEFAULT_THEME_PREFS.secondaryColor),
      accentColor: sanitizeHexColor(body.accentColor, DEFAULT_THEME_PREFS.accentColor),
      canvasMode,
      backgroundColor: sanitizeHexColor(body.backgroundColor, DEFAULT_THEME_PREFS.backgroundColor),
      surfaceColor: sanitizeHexColor(body.surfaceColor, DEFAULT_THEME_PREFS.surfaceColor),
      textPrimary: sanitizeHexColor(body.textPrimary, DEFAULT_THEME_PREFS.textPrimary),
      textSecondary: sanitizeHexColor(body.textSecondary, DEFAULT_THEME_PREFS.textSecondary),
      syncKey,
      updatedAt: Date.now(),
    };

    const all = readAllThemePreferences();
    all[syncKey] = updated;
    writeAllThemePreferences(all);

    return res.json({
      success: true,
      syncKey,
      preferences: updated,
    });
  } catch (err: any) {
    return res.status(500).json({
      error: err?.message || 'Failed to save theme preferences.',
    });
  }
});

app.delete('/api/theme/preferences', (req, res) => {
  try {
    const syncKey = sanitizeBgSyncKey(req.query.syncKey || req.body?.syncKey);
    const all = readAllThemePreferences();
    const resetPrefs: StoredThemePreferences = {
      ...DEFAULT_THEME_PREFS,
      syncKey,
      updatedAt: Date.now(),
    };
    all[syncKey] = resetPrefs;
    writeAllThemePreferences(all);

    return res.json({
      success: true,
      syncKey,
      preferences: resetPrefs,
    });
  } catch (err: any) {
    return res.status(500).json({
      error: err?.message || 'Failed to reset theme preferences.',
    });
  }
});

// 5. Protected Staff Authentication, Diary, Attachments & Quick Notes Routes
registerStaffBackendRoutes(app, __dirname);

// 6. Explicit JSON 404 catch-all for any unmatched /api/* route so it never falls through to HTML SPA index.html
app.use('/api', (req, res) => {
  res.status(404).json({
    error: `API endpoint not found: ${req.method} ${req.originalUrl}`,
    code: 'NOT_FOUND',
  });
});

// Mount Vite in dev mode or serve static files in production
async function startServer() {
  const distPath = path.resolve(__dirname, 'dist');
  const distIndexHtml = path.resolve(distPath, 'index.html');
  const isProduction =
    process.env.NODE_ENV === 'production' ||
    process.env.npm_lifecycle_event === 'start' ||
    (process.env.npm_lifecycle_event !== 'dev' && fs.existsSync(distIndexHtml));

  // Ensure HTML shell and Service Worker scripts are never cached by browsers, WebViews, or CDNs
  app.use((req, res, next) => {
    const p = req.path;
    if (
      p === '/' ||
      p === '/index.html' ||
      p === '/sw.js' ||
      p === '/registerSW.js' ||
      p === '/manifest.webmanifest' ||
      p.startsWith('/dev-sw.js') ||
      p.startsWith('/workbox-')
    ) {
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
      res.setHeader('Pragma', 'no-cache');
      res.setHeader('Expires', '0');
    }
    next();
  });

  if (!isProduction) {
    const { createServer } = await import('vite');
    const vite = await createServer({
      server: {
        middlewareMode: true,
        host: '0.0.0.0',
        port: Number(PORT),
        hmr: false,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
      res.sendFile(distIndexHtml);
    });
  }

  app.listen(Number(PORT), '0.0.0.0', () => {
    console.log(`[CLASS OS] Server running on port ${PORT} (${isProduction ? 'production' : 'development'})`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
