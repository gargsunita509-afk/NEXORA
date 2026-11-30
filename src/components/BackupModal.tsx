import React, { useState } from 'react';
import { Download, Upload, RefreshCw, X, Check, AlertTriangle, ShieldCheck } from 'lucide-react';
import { storage } from '../services/storage';
import { audioFX } from '../services/audio';

interface BackupModalProps {
  isOpen: boolean;
  onClose: () => void;
  onDataRestored?: () => void;
}

export const BackupModal: React.FC<BackupModalProps> = ({
  isOpen,
  onClose,
  onDataRestored,
}) => {
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [isError, setIsError] = useState(false);
  const [isResetConfirmOpen, setIsResetConfirmOpen] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

  if (!isOpen) return null;

  const handleExport = async () => {
    try {
      setIsExporting(true);
      audioFX.playClick();
      const json = await storage.exportAllData();
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      const dateStr = new Date().toISOString().split('T')[0];
      link.href = url;
      link.download = `ClassOS_AbhinavSchool_Backup_${dateStr}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      setStatusMessage('Class OS database exported successfully.');
      setIsError(false);
    } catch (e: any) {
      setStatusMessage(`Export failed: ${e.message}`);
      setIsError(true);
    } finally {
      setIsExporting(false);
    }
  };

  const handleFileImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    audioFX.playClick();
    const reader = new FileReader();
    reader.onload = async (event) => {
      try {
        const content = event.target?.result as string;
        const confirmRestore = window.confirm(
          'Are you sure you want to restore this backup? This will update the local timetable, diary, quizzes, and class records.'
        );
        if (!confirmRestore) return;

        const res = await storage.importAllData(content);
        if (res.success) {
          setStatusMessage(res.message);
          setIsError(false);
          audioFX.playSuccess();
          if (onDataRestored) onDataRestored();
        } else {
          setStatusMessage(res.message);
          setIsError(true);
          audioFX.playError();
        }
      } catch (err: any) {
        setStatusMessage(`Error parsing backup: ${err.message}`);
        setIsError(true);
      }
    };
    reader.readAsText(file);
    e.target.value = ''; // Reset input
  };

  const handleResetToDefaults = async () => {
    audioFX.playClick();
    await storage.resetToDefaults();
    setIsResetConfirmOpen(false);
    setStatusMessage('System reset to original Abhinav School Class 11th configuration.');
    setIsError(false);
    audioFX.playSuccess();
    if (onDataRestored) onDataRestored();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200">
      <div className="relative w-full max-w-[calc(100vw-1rem)] sm:max-w-lg max-h-[92dvh] overflow-y-auto rounded-2xl jarvis-panel border border-[#c9a24d]/40 p-4 sm:p-6 shadow-[0_0_40px_rgba(201,162,77,0.16)]">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-[#2c3339]">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-lg bg-[#153929]/70 border border-[#789c80]/30 text-[#e0be6f]">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-hud font-bold text-lg text-[#f3efe6]">
                DATABASE PERSISTENCE &amp; BACKUP
              </h3>
              <p className="text-xs text-[#9c968a] font-sans">
                Class 11th • The Abhinav School
              </p>
            </div>
          </div>
          <button
            onClick={() => {
              audioFX.playClick();
              onClose();
            }}
            className="p-1.5 rounded-lg text-[#9c968a] hover:text-[#f3efe6] hover:bg-[#1f2428]"
            aria-label="Close backup modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Status Message */}
        {statusMessage && (
          <div
            className={`mt-4 p-3 rounded-xl border text-xs font-mono-code flex items-start gap-2 ${
              isError
                ? 'bg-red-950/40 border-red-500/40 text-red-300'
                : 'bg-emerald-950/40 border-emerald-500/40 text-emerald-300'
            }`}
          >
            {isError ? (
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            ) : (
              <Check className="w-4 h-4 shrink-0 mt-0.5" />
            )}
            <span>{statusMessage}</span>
          </div>
        )}

        {/* Actions Grid */}
        <div className="mt-5 space-y-3">
          {/* Export */}
          <div className="p-4 rounded-xl bg-[#111315]/90 border border-[#2c3339] hover:border-[#c9a24d]/40 transition">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h4 className="text-sm font-semibold text-[#f3efe6] font-hud">
                  Export Versioned JSON Backup
                </h4>
                <p className="text-xs text-[#9c968a] mt-0.5">
                  Download all timetable edits, diary records, quizzes, and sketches.
                </p>
              </div>
              <button
                onClick={handleExport}
                disabled={isExporting}
                className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#153929]/80 hover:bg-[#1f4f39] border border-[#789c80]/40 text-[#9ab8a0] hover:text-[#f3efe6] font-semibold text-xs transition shrink-0 cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>Export</span>
              </button>
            </div>
          </div>

          {/* Import */}
          <div className="p-4 rounded-xl bg-[#111315]/90 border border-[#2c3339] hover:border-[#c9a24d]/40 transition">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h4 className="text-sm font-semibold text-[#f3efe6] font-hud">
                  Restore From JSON Backup
                </h4>
                <p className="text-xs text-[#9c968a] mt-0.5">
                  Safely load previous class records with schema verification.
                </p>
              </div>
              <label className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#c9a24d]/15 hover:bg-[#c9a24d]/25 border border-[#c9a24d]/40 text-[#e0be6f] font-semibold text-xs cursor-pointer transition shrink-0">
                <Upload className="w-4 h-4" />
                <span>Import</span>
                <input
                  type="file"
                  accept=".json,application/json"
                  onChange={handleFileImport}
                  className="hidden"
                />
              </label>
            </div>
          </div>

          {/* Reset to Factory Defaults */}
          <div className="p-4 rounded-xl bg-red-950/15 border border-red-500/25 hover:border-red-500/45 transition">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h4 className="text-sm font-semibold text-red-200 font-hud">
                  Reset to Original School Timetable
                </h4>
                <p className="text-xs text-[#9c968a] mt-0.5">
                  Restores the standard Class 11 schedule and initial student list.
                </p>
              </div>
              {!isResetConfirmOpen ? (
                <button
                  onClick={() => setIsResetConfirmOpen(true)}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-red-950/40 hover:bg-red-900/50 border border-red-500/40 text-red-300 text-xs font-semibold transition shrink-0 cursor-pointer"
                >
                  <RefreshCw className="w-4 h-4" />
                  <span>Reset</span>
                </button>
              ) : (
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={handleResetToDefaults}
                    className="px-2.5 py-1.5 rounded-lg bg-red-600 hover:bg-red-500 text-white font-bold text-xs cursor-pointer"
                  >
                    Confirm
                  </button>
                  <button
                    onClick={() => setIsResetConfirmOpen(false)}
                    className="px-2.5 py-1.5 rounded-lg bg-[#171a1c] border border-[#2c3339] text-[#e2dcd0] text-xs cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="mt-6 pt-4 border-t border-[#2c3339] flex justify-end">
          <button
            onClick={() => {
              audioFX.playClick();
              onClose();
            }}
            className="px-5 py-2 rounded-xl bg-[#171a1c] border border-[#c9a24d]/40 text-[#e0be6f] font-hud text-xs font-bold hover:bg-[#1f2428] transition cursor-pointer"
          >
            CLOSE PANEL
          </button>
        </div>
      </div>
    </div>
  );
};
