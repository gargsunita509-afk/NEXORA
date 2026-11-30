import React, { useEffect } from 'react';
import { WifiOff, AlertTriangle, X } from 'lucide-react';
import { audioFX } from '../services/audio';

interface OfflineWarningModalProps {
  isOpen: boolean;
  onClose: () => void;
  featureName?: string;
}

export const OfflineWarningModal: React.FC<OfflineWarningModalProps> = ({
  isOpen,
  onClose,
  featureName,
}) => {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    if (isOpen) {
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="offline-dialog-title"
      aria-describedby="offline-dialog-desc"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-md rounded-2xl bg-gradient-to-br from-[#171a1c] via-[#111315] to-[#050507] border border-[#c9a24d]/45 p-6 text-[#f3efe6] shadow-[0_0_40px_rgba(201,162,77,0.18)]"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={() => {
            audioFX.playClick();
            onClose();
          }}
          className="absolute top-4 right-4 p-1.5 rounded-lg bg-[#050507]/60 hover:bg-[#1f2428] text-[#9c968a] hover:text-[#f3efe6] border border-[#2c3339] transition cursor-pointer"
          aria-label="Close"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="flex items-center gap-3 mb-4">
          <div className="w-12 h-12 rounded-xl bg-[#c9a24d]/15 border border-[#c9a24d]/40 flex items-center justify-center text-[#e0be6f] shrink-0 shadow-[0_0_15px_rgba(201,162,77,0.25)]">
            <WifiOff className="w-6 h-6 animate-pulse" />
          </div>
          <div>
            <span className="text-[10px] font-mono-code uppercase tracking-widest text-[#e0be6f] font-bold">
              {featureName ? `${featureName.toUpperCase()} • ` : ''}CONNECTION REQUIRED
            </span>
            <h3 id="offline-dialog-title" className="font-hud font-bold text-lg text-[#f3efe6]">
              Internet Required
            </h3>
          </div>
        </div>

        {/* Exact required warning text */}
        <div className="p-4 rounded-xl bg-[#050507]/70 border border-[#c9a24d]/30 mb-5">
          <p id="offline-dialog-desc" className="text-sm font-sans text-[#e2dcd0] font-medium leading-relaxed">
            No internet access. Connect to the internet and try again.
          </p>
        </div>

        <div className="flex items-center justify-end gap-2">
          <button
            onClick={() => {
              audioFX.playClick();
              onClose();
            }}
            className="px-5 py-2 rounded-xl bg-[#c9a24d] hover:bg-[#e0be6f] text-[#050507] font-hud font-bold text-xs uppercase tracking-wider transition cursor-pointer shadow-lg shadow-[#c9a24d]/20"
          >
            OK
          </button>
        </div>
      </div>
    </div>
  );
};
