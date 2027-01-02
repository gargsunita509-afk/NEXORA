import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Printer,
  ArrowLeft,
  X,
  CheckCircle,
  Eye,
  EyeOff,
  Download,
  RefreshCw,
  AlertCircle,
} from 'lucide-react';
import { Quiz } from '../../types';
import { audioFX } from '../../services/audio';
import { storage } from '../../services/storage';
import {
  downloadQuestionPaperPdf,
  openSavedAndroidPdf,
  isAndroidApkEnvironment,
} from '../../utils/pdfGenerator';
import { buildCanonicalPaperModel } from '../../utils/paperDocument';

interface QuestionPaperPreviewModalProps {
  quiz?: Quiz | null;
  paperId?: string;
  isOpen: boolean;
  onClose: () => void;
}

export const QuestionPaperPreviewModal: React.FC<QuestionPaperPreviewModalProps> = ({
  quiz,
  paperId,
  isOpen,
  onClose,
}) => {
  // CRITICAL: All React hooks MUST be declared unconditionally at the top level before any early return
  const [showMarkingScheme, setShowMarkingScheme] = useState<boolean>(false);
  const [isExportingPdf, setIsExportingPdf] = useState<boolean>(false);
  const [pdfNotice, setPdfNotice] = useState<{
    message: string;
    type: 'success' | 'error';
    includeAnswerKey?: boolean;
    savedUri?: string;
    filename?: string;
  } | null>(null);
  const [resolvedPaper, setResolvedPaper] = useState<Quiz | null>(quiz || null);
  const [isLoadingPaper, setIsLoadingPaper] = useState<boolean>(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const loadAndValidatePaper = useCallback(async () => {
    setLoadError(null);

    // Fast path: if the passed quiz object already has populated questions, use it directly
    if (quiz && Array.isArray(quiz.questions) && quiz.questions.length > 0) {
      setResolvedPaper(quiz);
      setIsLoadingPaper(false);
      return;
    }

    // Async retrieval path: fetch from saved quizzes storage by ID
    const targetId = paperId || quiz?.id;
    setIsLoadingPaper(true);
    try {
      const savedQuizzes = await storage.getQuizzes();
      const found = targetId
        ? savedQuizzes.find((q) => q.id === targetId)
        : savedQuizzes.find((q) => q.isQuestionPaper || (Array.isArray(q.questions) && q.questions.length > 0));

      if (found && Array.isArray(found.questions) && found.questions.length > 0) {
        setResolvedPaper(found);
        setLoadError(null);
      } else {
        setResolvedPaper(null);
        setLoadError(
          'The selected question paper could not be loaded or contains no saved questions. Please retry or return to Teacher Studio.'
        );
      }
    } catch (err: any) {
      console.error('Error loading question paper for preview:', err);
      setResolvedPaper(null);
      setLoadError(err?.message || 'Failed to retrieve question paper data.');
    } finally {
      setIsLoadingPaper(false);
    }
  }, [quiz, paperId]);

  useEffect(() => {
    if (isOpen) {
      void loadAndValidatePaper();
    } else {
      setPdfNotice(null);
    }
  }, [isOpen, loadAndValidatePaper]);

  const activePaper = useMemo(() => {
    if (quiz && Array.isArray(quiz.questions) && quiz.questions.length > 0) {
      return quiz;
    }
    return resolvedPaper;
  }, [quiz, resolvedPaper]);

  const canonical = useMemo(() => {
    if (!activePaper || !Array.isArray(activePaper.questions) || activePaper.questions.length === 0) {
      return null;
    }
    return buildCanonicalPaperModel(activePaper);
  }, [activePaper]);

  const sections = canonical?.sections || [];
  const totalMarks = canonical?.totalMarks || 0;

  const handlePrint = useCallback(() => {
    audioFX.playClick();
    if (typeof window !== 'undefined' && typeof window.print === 'function') {
      window.print();
    }
  }, []);

  const handleDownloadPdf = useCallback(
    async (includeAnswerKey = false) => {
      if (!activePaper || !Array.isArray(activePaper.questions) || activePaper.questions.length === 0) {
        setPdfNotice({
          message: 'Cannot download PDF: Question paper has no loaded questions.',
          type: 'error',
          includeAnswerKey,
        });
        return;
      }

      audioFX.playClick();
      setIsExportingPdf(true);
      setPdfNotice(null);

      try {
        const res = await downloadQuestionPaperPdf(activePaper, { includeAnswerKey });
        if (!res.success) {
          throw new Error('PDF file could not be saved.');
        }
        audioFX.playSuccess();
        const locLabel = res.storageLocation || `Downloads/${res.filename}`;
        setPdfNotice({
          message: `PDF saved: ${res.filename} (${locLabel} • ${res.pageCount} ${res.pageCount === 1 ? 'Page' : 'Pages'})`,
          type: 'success',
          includeAnswerKey,
          savedUri: res.savedUri,
          filename: res.filename,
        });
      } catch (err: any) {
        console.error('Failed to generate or save question paper PDF:', err);
        audioFX.playError();
        setPdfNotice({
          message: `PDF download failed: ${err?.message || 'Could not save PDF file. Please tap Retry.'}`,
          type: 'error',
          includeAnswerKey,
        });
      } finally {
        setIsExportingPdf(false);
      }
    },
    [activePaper]
  );

  // Early return strictly AFTER all hooks have been called
  if (!isOpen) return null;

  const examName = canonical?.examName || activePaper?.title || 'Sample Paper';
  const duration = canonical?.durationMinutes || 90;
  const examDate =
    canonical?.examDate ||
    new Date(activePaper?.createdAt || Date.now()).toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  const generalInstructions = canonical?.generalInstructions || [];
  const qualityReport = canonical?.qualityReport || activePaper?.qualityReport;
  const hasQualityNotice = Boolean(
    qualityReport &&
      (qualityReport.shortfallCount > 0 ||
        qualityReport.verificationStatus === 'partial' ||
        qualityReport.verificationStatus === 'unavailable')
  );

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="paper-preview-title"
      className="printable-modal fixed inset-0 z-50 flex flex-col bg-[#050507]/92 backdrop-blur-md overflow-hidden animate-in fade-in"
    >
      {/* Top Floating Control Bar (Hidden on print) */}
      <div className="no-print bg-[#111315] border-b border-[#2c3339] px-4 sm:px-8 py-3.5 flex items-center justify-between gap-4 shadow-xl shrink-0 flex-wrap">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => {
              audioFX.playClick();
              onClose();
            }}
            className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#171a1c] border border-[#789c80]/40 text-[#9ab8a0] hover:text-[#f3efe6] hover:bg-[#153929]/50 text-xs font-hud font-bold transition cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>BACK TO STUDIO</span>
          </button>

          <div className="hidden md:block">
            <span className="text-[11px] font-mono-code text-[#c9a24d] uppercase tracking-widest font-bold block">
              OFFICIAL QUESTION PAPER PREVIEW
            </span>
            <h2 id="paper-preview-title" className="text-sm font-hud font-bold text-[#f3efe6] truncate max-w-md">
              {examName} • {activePaper?.subject || 'Class 11TH'}
            </h2>
          </div>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          {/* Toggle Marking Scheme */}
          <button
            type="button"
            disabled={!activePaper || isLoadingPaper}
            onClick={() => {
              audioFX.playClick();
              setShowMarkingScheme(!showMarkingScheme);
            }}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-hud font-bold transition cursor-pointer disabled:opacity-40 ${
              showMarkingScheme
                ? 'bg-[#c9a24d]/20 border-[#c9a24d] text-[#e0be6f]'
                : 'bg-[#171a1c] border-[#2c3339] text-[#e2dcd0] hover:text-[#f3efe6]'
            }`}
            title="Toggle solutions and marking rubric reference"
          >
            {showMarkingScheme ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            <span className="hidden sm:inline">
              {showMarkingScheme ? 'HIDE ANSWER KEY' : 'VIEW ANSWER KEY'}
            </span>
          </button>

          {/* Primary Print Button */}
          <button
            type="button"
            disabled={!activePaper || isLoadingPaper}
            onClick={handlePrint}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-[#c9a24d] hover:bg-[#e0be6f] text-[#050507] font-hud font-extrabold text-xs uppercase tracking-wider transition shadow-[0_0_15px_rgba(201,162,77,0.3)] cursor-pointer disabled:opacity-40"
          >
            <Printer className="w-4 h-4" />
            <span>PRINT QUESTION PAPER</span>
          </button>

          {/* Download PDF Button */}
          <button
            type="button"
            onClick={() => handleDownloadPdf(false)}
            disabled={isExportingPdf || !activePaper || isLoadingPaper}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-[#1f4f39] to-[#2d6a4f] hover:brightness-110 border border-[#789c80]/50 text-[#f3efe6] font-hud font-extrabold text-xs uppercase tracking-wider transition shadow-[0_0_15px_rgba(31,79,57,0.4)] cursor-pointer disabled:opacity-50"
            title="Download multi-page official examination question paper PDF"
          >
            {isExportingPdf ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
            <span>{isExportingPdf ? 'SAVING PDF...' : 'DOWNLOAD PDF'}</span>
          </button>

          {/* Teacher Answer Key PDF if Answer Key is toggled */}
          {showMarkingScheme && (
            <button
              type="button"
              onClick={() => handleDownloadPdf(true)}
              disabled={isExportingPdf || !activePaper || isLoadingPaper}
              className="flex items-center gap-2 px-3 py-2 rounded-xl bg-[#c9a24d]/20 border border-[#c9a24d] hover:bg-[#c9a24d]/30 text-[#e0be6f] font-hud font-bold text-xs uppercase tracking-wider transition cursor-pointer disabled:opacity-50"
              title="Download separate marking scheme with solutions and explanations"
            >
              <Download className="w-4 h-4 text-[#c9a24d]" />
              <span>KEY PDF</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              audioFX.playClick();
              onClose();
            }}
            className="p-2 rounded-xl bg-[#171a1c] text-[#9c968a] hover:text-[#f3efe6] border border-[#2c3339] transition cursor-pointer"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* PDF Generation & Save Status Notice with Retry on Failure */}
      {pdfNotice && (
        <div
          className={`no-print border-b px-4 py-2.5 text-xs font-mono-code flex items-center justify-between gap-3 animate-in fade-in shrink-0 ${
            pdfNotice.type === 'success'
              ? 'bg-emerald-950/90 border-emerald-400/50 text-emerald-300'
              : 'bg-red-950/90 border-red-400/50 text-red-200'
          }`}
        >
          <div className="flex items-center gap-2">
            {pdfNotice.type === 'success' ? (
              <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
            )}
            <span>{pdfNotice.message}</span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {pdfNotice.type === 'success' && (pdfNotice.savedUri || isAndroidApkEnvironment()) && (
              <button
                type="button"
                onClick={() => openSavedAndroidPdf(pdfNotice.savedUri, pdfNotice.filename)}
                className="px-2.5 py-1 rounded-lg bg-emerald-500/25 hover:bg-emerald-500/35 border border-emerald-400/60 text-emerald-200 hover:text-white font-hud font-bold text-[11px] cursor-pointer"
              >
                OPEN PDF
              </button>
            )}
            {pdfNotice.type === 'error' && (
              <button
                type="button"
                onClick={() => handleDownloadPdf(Boolean(pdfNotice.includeAnswerKey))}
                className="px-2.5 py-1 rounded-lg bg-red-500/20 hover:bg-red-500/30 border border-red-400/50 text-red-200 hover:text-white font-hud font-bold text-[11px] flex items-center gap-1 cursor-pointer"
              >
                <RefreshCw className="w-3 h-3" />
                <span>RETRY</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setPdfNotice(null)}
              className="px-2 py-0.5 text-[#9c968a] hover:text-[#f3efe6] cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {/* Main Preview Container */}
      <div className="flex-1 overflow-y-auto p-3 sm:p-8 bg-[#050507]/85">
        {isLoadingPaper ? (
          <div className="max-w-xl mx-auto my-16 p-8 rounded-2xl bg-[#111315] border border-[#789c80]/40 text-center space-y-3 shadow-2xl">
            <RefreshCw className="w-8 h-8 text-[#c9a24d] animate-spin mx-auto" />
            <h3 className="font-hud font-bold text-base text-[#f3efe6] uppercase tracking-wider">
              Loading Question Paper...
            </h3>
            <p className="text-xs font-mono-code text-[#9c968a]">
              Retrieving saved questions, section structure, and marking scheme from Assessment Studio.
            </p>
          </div>
        ) : loadError || !activePaper || !Array.isArray(activePaper.questions) || activePaper.questions.length === 0 ? (
          <div className="max-w-xl mx-auto my-16 p-8 rounded-2xl bg-[#111315] border border-red-500/40 text-center space-y-4 shadow-2xl">
            <AlertCircle className="w-10 h-10 text-red-400 mx-auto" />
            <h3 className="font-hud font-bold text-base text-[#f3efe6] uppercase tracking-wider">
              Unable to Load Question Paper
            </h3>
            <p className="text-xs font-sans text-[#e2dcd0] leading-relaxed">
              {loadError || 'This question paper contains no questions or could not be retrieved.'}
            </p>
            <div className="flex items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => void loadAndValidatePaper()}
                className="px-4 py-2 rounded-xl bg-[#c9a24d] hover:bg-[#e0be6f] text-[#050507] font-hud font-bold text-xs flex items-center gap-1.5 transition cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>RETRY</span>
              </button>
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl bg-[#1f2428] hover:bg-[#2c3339] text-[#e2dcd0] font-hud font-bold text-xs flex items-center gap-1.5 transition cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>BACK TO STUDIO</span>
              </button>
            </div>
          </div>
        ) : (
          <div
            id="nexora-exam-paper-print"
            className="bg-white text-slate-900 rounded-lg shadow-2xl p-6 sm:p-12 max-w-4xl mx-auto font-sans leading-normal border border-slate-300 print:border-none print:shadow-none print:p-0 print:m-0 print:max-w-none"
          >
            {/* Honest Quality & Verification Notice (Screen only, never printed into student paper) */}
            {hasQualityNotice && qualityReport && (
              <div className="no-print mb-5 p-3 rounded border border-amber-400 bg-amber-50 text-amber-950 text-xs flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                <div className="space-y-0.5">
                  <div className="font-bold">
                    {qualityReport.shortfallCount > 0
                      ? `Showing ${canonical?.totalQuestions || 0} of ${qualityReport.requestedCount} requested questions (${qualityReport.shortfallCount} rejected during validation; no defective filler was added).`
                      : `Verification status: ${qualityReport.verificationStatus}.`}
                  </div>
                  {qualityReport.verificationNote && (
                    <div className="text-[11px] text-amber-900">{qualityReport.verificationNote}</div>
                  )}
                </div>
              </div>
            )}

            {/* Formal Examination Header (Synced with PDF Header) */}
            <div className="text-center pb-4 mb-4 border-b border-slate-900 space-y-1">
              <h1 className="text-xl sm:text-2xl font-bold uppercase tracking-wide text-slate-950 font-serif">
                THE ABHINAV SCHOOL
              </h1>
              <div className="text-sm font-bold uppercase text-slate-900 tracking-widest">
                SAMPLE PAPER
              </div>
              <div className="text-xs sm:text-sm font-semibold uppercase text-slate-900 pt-1">
                SUBJECT: {canonical?.subject || activePaper.subject}
              </div>
              <div className="text-xs sm:text-sm font-semibold uppercase text-slate-900">
                CLASS: {(canonical?.classLabel || activePaper.classLevel || 'Class 11').toUpperCase()}
              </div>
              <div className="text-xs sm:text-sm font-semibold uppercase text-slate-900">
                TOTAL MARKS: {totalMarks}
              </div>

              {/* Exam Metadata Row */}
              <div className="mt-3 pt-2 border-t border-slate-300 grid grid-cols-1 sm:grid-cols-3 print:grid-cols-3 gap-1 text-[11px] font-semibold text-slate-700 uppercase">
                <div className="text-left">
                  Time Allowed: <span className="font-normal font-mono">{duration} Minutes</span>
                </div>
                <div className="text-left sm:text-center print:text-center">
                  Total Questions: <span className="font-normal font-mono">{canonical?.totalQuestions || 0}</span>
                </div>
                <div className="text-left sm:text-right print:text-right">
                  Date: <span className="font-normal font-mono">{examDate}</span>
                </div>
              </div>
            </div>

            {/* General Instructions Box */}
            <div className="mb-6 p-3 sm:p-4 rounded border border-slate-400 bg-slate-50 text-[11px] leading-relaxed text-slate-800">
              <div className="font-bold uppercase text-xs mb-1.5 text-slate-900">General Instructions:</div>
              <ol className="list-decimal pl-4 space-y-1">
                {generalInstructions.map((inst, idx) => (
                  <li key={idx}>{inst.replace(/^\d+\.\s*/, '')}</li>
                ))}
              </ol>
            </div>

            {/* QUESTION SECTIONS */}
            <div className="space-y-6 text-sm">
              {sections.map((section) => (
                <div key={section.id} className="space-y-4 pt-1">
                  <div className="pb-1 border-b border-slate-800 flex items-center justify-between font-bold text-xs uppercase bg-slate-100 p-1.5 rounded">
                    <span>{section.title}</span>
                    <span>{section.summary}</span>
                  </div>

                  <div className="space-y-5">
                    {section.questions.map((entry) => {
                      const q = entry.question;
                      const qNum = entry.questionNumber;
                      const marks = entry.marks;

                      if (
                        q.questionType === 'case_study' ||
                        (typeof q.casePassage === 'string' && q.casePassage.trim().length > 0)
                      ) {
                        return (
                          <div
                            key={q.id || `q-${qNum}`}
                            className="break-inside-avoid text-slate-900 pl-1 border border-slate-300 rounded-md p-4 bg-slate-50/50"
                          >
                            <div className="flex items-start justify-between gap-3 font-bold mb-2">
                              <span className="text-slate-950 font-mono">
                                {entry.displayNumber}. {q.question || 'PASSAGE / CASE STUDY'}
                              </span>
                              <span className="text-xs text-slate-800 font-mono shrink-0">
                                [{marks} Marks]
                              </span>
                            </div>

                            {/* Passage box */}
                            {q.casePassage && (
                              <div className="p-3 bg-white border-l-4 border-slate-700 text-xs italic text-slate-800 leading-relaxed mb-3.5 shadow-sm whitespace-pre-line">
                                {q.casePassage}
                              </div>
                            )}

                            {/* Subquestions */}
                            {entry.subQuestions.length > 0 ? (
                              <div className="space-y-3.5 pl-2">
                                {entry.subQuestions.map((sq, sqIdx) => (
                                  <div key={sq.id || sqIdx} className="text-xs">
                                    <div className="flex items-start justify-between gap-2 font-medium">
                                      <div className="flex items-start gap-1.5">
                                        <span className="font-bold font-mono text-slate-900">
                                          {sq.displayLabel}
                                        </span>
                                        <span>{sq.question}</span>
                                      </div>
                                      <span className="font-bold font-mono text-slate-700 shrink-0">
                                        [{sq.marks}]
                                      </span>
                                    </div>

                                    {/* Subquestion MCQ options if any */}
                                    {sq.options && Array.isArray(sq.options) && sq.options.length > 0 && (
                                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-1.5 pl-5 text-[11px]">
                                        {sq.options.map((opt, optIdx) => {
                                          const isSubCorrect =
                                            showMarkingScheme && sq.correctIndex === optIdx;
                                          return (
                                            <div
                                              key={optIdx}
                                              className={`flex items-center gap-1.5 p-1 rounded ${
                                                isSubCorrect
                                                  ? 'bg-emerald-100 font-bold text-emerald-900 border border-emerald-400'
                                                  : ''
                                              }`}
                                            >
                                              <span className="font-mono font-bold">
                                                ({String.fromCharCode(65 + optIdx)})
                                              </span>
                                              <span>{opt}</span>
                                            </div>
                                          );
                                        })}
                                      </div>
                                    )}

                                    {showMarkingScheme && (sq.modelAnswer || sq.explanation) && (
                                      <div className="no-print mt-1.5 ml-5 p-1.5 bg-emerald-50 border border-emerald-300 rounded text-[11px] text-emerald-900">
                                        <span className="font-bold">Answer: </span>
                                        <span>{sq.modelAnswer || sq.explanation}</span>
                                      </div>
                                    )}
                                  </div>
                                ))}
                              </div>
                            ) : (
                              showMarkingScheme &&
                              (q.modelAnswer || q.explanation) && (
                                <div className="no-print mt-2 p-2 bg-emerald-50 border border-emerald-300 rounded text-xs text-emerald-900 font-sans">
                                  <span className="font-bold uppercase text-[10px] block">
                                    Model Answer &amp; Marking Scheme:
                                  </span>
                                  <span>{q.modelAnswer || q.explanation}</span>
                                </div>
                              )
                            )}
                          </div>
                        );
                      }

                      const hasOptions = Array.isArray(q.options) && q.options.length > 0;

                      return (
                        <div key={q.id || `q-${qNum}`} className="break-inside-avoid text-slate-900 pl-1">
                          <div className="flex items-start justify-between gap-3 font-medium">
                            <div className="flex items-start gap-2 flex-1">
                              <span className="font-bold text-slate-950 font-mono">{entry.displayNumber}.</span>
                              <span className="leading-snug whitespace-pre-line">{q.question}</span>
                            </div>
                            <span className="font-bold text-xs text-slate-800 shrink-0 font-mono">
                              [{marks}]
                            </span>
                          </div>

                          {/* MCQ Options A, B, C, D */}
                          {hasOptions && (
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1.5 mt-2 pl-7 text-xs">
                              {q.options!.map((opt, oIdx) => {
                                const letter = String.fromCharCode(65 + oIdx);
                                const isCorrect = showMarkingScheme && q.correctIndex === oIdx;

                                return (
                                  <div
                                    key={oIdx}
                                    className={`flex items-start gap-2 p-1 rounded ${
                                      isCorrect
                                        ? 'bg-emerald-100 font-bold text-emerald-900 border border-emerald-400'
                                        : ''
                                    }`}
                                  >
                                    <span className="font-bold text-slate-800 font-mono">({letter})</span>
                                    <span>{opt}</span>
                                  </div>
                                );
                              })}
                            </div>
                          )}

                          {/* Optional Marking Scheme Display on Screen */}
                          {showMarkingScheme && (q.modelAnswer || q.explanation) && (
                            <div className="no-print mt-2 ml-7 p-2 bg-emerald-50 border border-emerald-300 rounded text-xs text-emerald-900 font-sans">
                              <span className="font-bold uppercase text-[10px] block">
                                {hasOptions ? 'Answer Key & Explanation:' : 'Model Answer / Rubric:'}
                              </span>
                              <span>
                                {hasOptions
                                  ? `Correct: Option (${String.fromCharCode(
                                      65 + (q.correctIndex ?? 0)
                                    )}) — ${q.explanation || q.modelAnswer}`
                                  : q.modelAnswer || q.explanation}
                              </span>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>

            {/* End of Examination Paper Sign-off & Minimal Footer */}
            <div className="mt-8 pt-3 border-t border-slate-300 flex items-center justify-between text-xs">
              <span className="font-bold uppercase tracking-widest text-slate-700">
                — END OF QUESTION PAPER —
              </span>
              <span className="text-[10px] font-sans font-normal text-slate-400 tracking-wider">
                NEXORA
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
