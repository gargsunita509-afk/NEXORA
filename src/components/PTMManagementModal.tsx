import React, { useState, useEffect } from 'react';
import {
  X,
  Eye,
  EyeOff,
  Trash2,
  AlertTriangle,
  CalendarCheck2,
  CheckCircle2,
  ArrowRight,
} from 'lucide-react';
import { ptmService } from '../services/ptmService';
import { audioFX } from '../services/audio';

interface PTMManagementModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenPTMPage?: () => void;
  onPTMRemovedOrHidden?: () => void;
}

export const PTMManagementModal: React.FC<PTMManagementModalProps> = ({
  isOpen,
  onClose,
  onOpenPTMPage,
  onPTMRemovedOrHidden,
}) => {
  const [isEnabled, setIsEnabled] = useState<boolean>(() => ptmService.isEnabled());
  const [hasCustomContent, setHasCustomContent] = useState<boolean>(() =>
    ptmService.hasSavedCustomContent()
  );
  const [isDeleteConfirmOpen, setIsDeleteConfirmOpen] = useState<boolean>(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) {
      setIsDeleteConfirmOpen(false);
      setFeedback(null);
      return;
    }
    const syncState = () => {
      setIsEnabled(ptmService.isEnabled());
      setHasCustomContent(ptmService.hasSavedCustomContent());
    };
    syncState();
    return ptmService.subscribe(syncState);
  }, [isOpen]);

  if (!isOpen) return null;

  const content = ptmService.getContent();

  const handleToggleEnabled = () => {
    audioFX.playClick();
    const next = !isEnabled;
    ptmService.setEnabled(next);
    setIsEnabled(next);
    if (next) {
      setFeedback('PTM is now enabled and visible on the Main Hub.');
    } else {
      setFeedback('PTM is now hidden from the Main Hub. Saved content is preserved.');
      onPTMRemovedOrHidden?.();
    }
  };

  const handleConfirmPermanentDelete = () => {
    audioFX.playClick();
    ptmService.permanentlyDeleteAll();
    setIsDeleteConfirmOpen(false);
    setIsEnabled(false);
    setHasCustomContent(false);
    setFeedback('Saved PTM content permanently deleted and PTM removed from the Main Hub.');
    onPTMRemovedOrHidden?.();
  };

  return (
    <div
      data-testid="ptm-management-modal"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="ptm-mgmt-title"
        className="relative w-full max-w-lg rounded-2xl border p-5 sm:p-6 space-y-4 shadow-[0_0_50px_rgba(0,0,0,0.65)]"
        style={{
          backgroundColor: 'var(--nexora-surface, #111315)',
          borderColor: 'var(--nexora-border-strong, rgba(201,162,77,0.45))',
          color: 'var(--nexora-text-primary, #f3efe6)',
        }}
      >
        {/* Header */}
        <div
          className="flex items-center justify-between gap-3 pb-3 border-b"
          style={{ borderColor: 'var(--nexora-border)' }}
        >
          <div className="flex items-center gap-3 min-w-0">
            <div
              className="w-10 h-10 rounded-xl border flex items-center justify-center shrink-0"
              style={{
                backgroundColor: 'var(--nexora-main-deep)',
                borderColor: 'var(--nexora-border-strong)',
                color: 'var(--nexora-accent)',
              }}
            >
              <CalendarCheck2 className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3
                id="ptm-mgmt-title"
                className="font-hud font-bold text-base sm:text-lg tracking-wide truncate"
              >
                PTM Management Settings
              </h3>
              <p
                className="text-xs font-sans truncate"
                style={{ color: 'var(--nexora-text-muted)' }}
              >
                Site Owner Controls • Manual Hub Visibility &amp; Data Cleanup
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              audioFX.playClick();
              onClose();
            }}
            data-testid="ptm-mgmt-close-btn"
            className="p-2 rounded-lg hover:bg-white/5 transition cursor-pointer shrink-0"
            style={{ color: 'var(--nexora-text-secondary)' }}
            aria-label="Close PTM Management Settings"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Status Summary */}
        <div
          className="p-3.5 rounded-xl border space-y-2 text-xs font-sans"
          style={{
            backgroundColor: 'var(--nexora-surface-deep, #0b0d0e)',
            borderColor: 'var(--nexora-border)',
          }}
        >
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <span style={{ color: 'var(--nexora-text-muted)' }}>Main Hub Status:</span>
            <span
              className="px-2.5 py-0.5 rounded border font-mono-code font-bold text-[11px]"
              style={{
                backgroundColor: isEnabled
                  ? 'color-mix(in srgb, var(--nexora-secondary) 16%, transparent)'
                  : 'color-mix(in srgb, var(--nexora-accent) 16%, transparent)',
                borderColor: 'var(--nexora-border-strong)',
                color: isEnabled ? 'var(--nexora-secondary-light)' : 'var(--nexora-accent)',
              }}
            >
              {isEnabled ? 'Enabled (Visible on Main Hub)' : 'Disabled (Hidden — Content Saved)'}
            </span>
          </div>

          <div className="flex items-center justify-between gap-2 flex-wrap">
            <span style={{ color: 'var(--nexora-text-muted)' }}>Saved PTM Data:</span>
            <span className="font-mono-code text-[11px]" style={{ color: 'var(--nexora-text-primary)' }}>
              {hasCustomContent ? 'Custom saved PTM content present' : 'Official Saturday PTM template'}
            </span>
          </div>

          <div className="flex items-center justify-between gap-2 flex-wrap">
            <span style={{ color: 'var(--nexora-text-muted)' }}>Scheduled Event:</span>
            <span className="font-mono-code text-[11px]" style={{ color: 'var(--nexora-accent)' }}>
              {content.meetingDate} • {content.meetingTime}
            </span>
          </div>
        </div>

        {feedback && (
          <div
            className="p-3 rounded-xl border flex items-start gap-2 text-xs font-sans"
            style={{
              backgroundColor: 'color-mix(in srgb, var(--nexora-main-deep) 70%, var(--nexora-surface))',
              borderColor: 'var(--nexora-border-strong)',
              color: 'var(--nexora-text-primary)',
            }}
          >
            <CheckCircle2
              className="w-4 h-4 shrink-0 mt-0.5"
              style={{ color: 'var(--nexora-accent)' }}
            />
            <span>{feedback}</span>
          </div>
        )}

        {/* Primary Site Owner Controls */}
        {!isDeleteConfirmOpen ? (
          <div className="space-y-3">
            <div
              className="p-3.5 rounded-xl border space-y-2.5"
              style={{
                backgroundColor: 'var(--nexora-surface-elevated, #171a1c)',
                borderColor: 'var(--nexora-border)',
              }}
            >
              <div>
                <h4 className="font-hud font-bold text-xs uppercase tracking-wider">
                  Main Hub Visibility (Manual Only)
                </h4>
                <p
                  className="text-xs font-sans mt-0.5"
                  style={{ color: 'var(--nexora-text-secondary)' }}
                >
                  Hide PTM from the Main Hub after Saturday without erasing your saved text. PTM never auto-disables by date.
                </p>
              </div>
              <button
                type="button"
                onClick={handleToggleEnabled}
                data-testid="ptm-mgmt-toggle-visibility-btn"
                className="w-full py-2.5 px-4 rounded-xl border text-xs font-hud font-bold uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer hover:brightness-110 transition"
                style={{
                  backgroundColor: 'var(--nexora-main-deep)',
                  borderColor: 'var(--nexora-border-strong)',
                  color: 'var(--nexora-accent)',
                }}
              >
                {isEnabled ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                <span>{isEnabled ? 'Disable PTM (Hide from Hub)' : 'Enable PTM on Main Hub'}</span>
              </button>
            </div>

            <div
              className="p-3.5 rounded-xl border space-y-2.5 bg-red-950/20 border-red-500/35"
            >
              <div>
                <h4 className="font-hud font-bold text-xs uppercase tracking-wider text-red-200">
                  Permanent Content Cleanup
                </h4>
                <p className="text-xs font-sans mt-0.5 text-red-200/80">
                  Permanently remove saved PTM customizations and hide PTM from the Main Hub. Requires confirmation.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  audioFX.playClick();
                  setIsDeleteConfirmOpen(true);
                }}
                data-testid="ptm-mgmt-delete-btn"
                className="w-full py-2.5 px-4 rounded-xl border text-xs font-hud font-bold uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer hover:brightness-110 bg-red-950/45 border-red-500/45 text-red-200 transition"
              >
                <Trash2 className="w-4 h-4" />
                <span>Delete PTM Content Permanently</span>
              </button>
            </div>
          </div>
        ) : (
          <div
            role="alertdialog"
            aria-labelledby="ptm-delete-confirm-heading"
            data-testid="ptm-mgmt-delete-confirm-box"
            className="p-4 rounded-xl border bg-red-950/35 border-red-500/50 space-y-3"
          >
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-red-950/60 border border-red-500/40 flex items-center justify-center shrink-0 text-red-300">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h4
                  id="ptm-delete-confirm-heading"
                  className="font-hud font-bold text-sm text-red-100"
                >
                  Confirm Permanent PTM Deletion
                </h4>
                <p className="text-xs font-sans mt-1 text-red-200/90 leading-relaxed">
                  This will permanently delete all saved PTM content, announcements, and edits, and hide PTM from the Main Hub. Other NEXORA modules and school records remain untouched.
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-red-500/25">
              <button
                type="button"
                onClick={() => {
                  audioFX.playClick();
                  setIsDeleteConfirmOpen(false);
                }}
                className="px-3.5 py-2 rounded-xl border text-xs font-hud font-bold uppercase cursor-pointer"
                style={{
                  backgroundColor: 'var(--nexora-surface-elevated)',
                  borderColor: 'var(--nexora-border)',
                  color: 'var(--nexora-text-primary)',
                }}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmPermanentDelete}
                data-testid="ptm-mgmt-confirm-delete-btn"
                className="px-4 py-2 rounded-xl border text-xs font-hud font-bold uppercase cursor-pointer bg-red-700 hover:bg-red-600 border-red-400/50 text-white"
              >
                Confirm Delete
              </button>
            </div>
          </div>
        )}

        {/* Footer */}
        <div
          className="flex items-center justify-between gap-2 pt-3 border-t"
          style={{ borderColor: 'var(--nexora-border)' }}
        >
          {isEnabled && onOpenPTMPage ? (
            <button
              type="button"
              onClick={() => {
                audioFX.playClick();
                onClose();
                onOpenPTMPage();
              }}
              className="px-3 py-2 rounded-xl border text-xs font-hud font-bold uppercase tracking-wider flex items-center gap-1.5 cursor-pointer hover:brightness-110"
              style={{
                backgroundColor: 'var(--nexora-surface-elevated)',
                borderColor: 'var(--nexora-border)',
                color: 'var(--nexora-accent)',
              }}
            >
              <span>Open PTM Page</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          ) : (
            <span className="text-[11px] font-mono-code" style={{ color: 'var(--nexora-text-muted)' }}>
              NEXORA PTM Controls
            </span>
          )}

          <button
            type="button"
            onClick={() => {
              audioFX.playClick();
              onClose();
            }}
            className="px-4 py-2 rounded-xl border text-xs font-hud font-bold uppercase cursor-pointer"
            style={{
              backgroundColor: 'var(--nexora-surface-elevated)',
              borderColor: 'var(--nexora-border)',
              color: 'var(--nexora-text-primary)',
            }}
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
