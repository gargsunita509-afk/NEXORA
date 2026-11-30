import React from 'react';
import { Monitor, Smartphone } from 'lucide-react';
import { audioFX } from '../../services/audio';

interface LandscapeRotationPromptProps {
  onReturnToMobile?: () => void;
  onSwitchToMobile?: () => void;
  onDismiss?: () => void;
}

export const LandscapeRotationPrompt: React.FC<LandscapeRotationPromptProps> = ({
  onReturnToMobile,
  onSwitchToMobile,
  onDismiss,
}) => {
  const handleReturn = () => {
    audioFX.playClick();
    if (onSwitchToMobile) {
      onSwitchToMobile();
    } else if (onReturnToMobile) {
      onReturnToMobile();
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#050507]/95 backdrop-blur-xl flex flex-col items-center justify-center p-6 text-center text-[#f3efe6]">
      <div className="relative max-w-sm w-full p-6 sm:p-8 rounded-3xl bg-gradient-to-b from-[#171a1c] to-[#0b0d0e] border border-[#c9a24d]/45 shadow-2xl flex flex-col items-center">
        <div className="w-14 h-14 mb-4 rounded-2xl bg-[#153929] border border-[#789c80]/40 flex items-center justify-center text-[#e0be6f]">
          <Monitor className="w-7 h-7" />
        </div>

        <span className="px-3 py-1 rounded-full bg-[#153929]/80 border border-[#789c80]/35 text-[#b6cfb9] font-mono-code text-[11px] font-bold uppercase tracking-widest mb-2">
          SMART BOARD VIEW
        </span>

        <h3 className="text-xl font-hud font-black text-[#f3efe6] tracking-wide mb-2">
          SMART BOARD INTERFACE READY
        </h3>

        <p className="text-xs sm:text-sm text-[#c9c2b6] font-sans leading-relaxed mb-6">
          You can rotate your device horizontally if you prefer a wider orbital layout, or continue directly in your current orientation.
        </p>

        <div className="flex flex-col w-full gap-2.5">
          {onDismiss && (
            <button
              onClick={() => {
                audioFX.playClick();
                onDismiss();
              }}
              className="w-full py-2.5 rounded-xl bg-[#1f4f39] hover:bg-[#2d6a4f] border border-[#c9a24d]/45 text-[#f3efe6] font-hud font-bold text-xs tracking-wider transition flex items-center justify-center gap-2 cursor-pointer"
            >
              <Monitor className="w-4 h-4 text-[#e0be6f]" />
              <span>CONTINUE IN SMART BOARD MODE</span>
            </button>
          )}

          <button
            onClick={handleReturn}
            className="w-full py-2.5 rounded-xl bg-[#111315] hover:bg-[#171a1c] border border-[#2c3339] text-[#c9c2b6] font-hud font-semibold text-xs tracking-wider transition flex items-center justify-center gap-2 cursor-pointer"
          >
            <Smartphone className="w-4 h-4 text-[#789c80]" />
            <span>RETURN TO MOBILE DASHBOARD</span>
          </button>
        </div>
      </div>
    </div>
  );
};
