import React from 'react';
import { ArrowLeft } from 'lucide-react';
import { audioFX } from '../services/audio';

interface UniversalBackButtonProps {
  label?: string;
  sublabel?: string;
  onClick: () => void;
  className?: string;
}

export const UniversalBackButton: React.FC<UniversalBackButtonProps> = ({
  label = 'BACK TO COMMAND CENTER',
  sublabel,
  onClick,
  className = '',
}) => {
  return (
    <button
      onClick={(e) => {
        e.stopPropagation();
        audioFX.playClick();
        onClick();
      }}
      className={`group inline-flex items-center gap-2.5 px-3.5 py-2 min-h-[44px] rounded-xl bg-[#111315]/90 hover:bg-[#153929]/75 border border-[#789c80]/30 hover:border-[#c9a24d]/70 text-[#f3efe6] hover:text-[#e0be6f] shadow-[0_6px_18px_rgba(0,0,0,0.45)] transition-all cursor-pointer select-none active:scale-95 ${className}`}
      aria-label={label}
      title={label}
    >
      <div className="w-6 h-6 rounded-lg bg-[#1f4f39]/60 group-hover:bg-[#2d6a4f] border border-[#789c80]/30 flex items-center justify-center transition shrink-0">
        <ArrowLeft className="w-4 h-4 text-[#c9a24d] group-hover:text-[#f3efe6] transition-transform group-hover:-translate-x-0.5" />
      </div>
      <div className="text-left leading-tight">
        <span className="font-hud text-xs sm:text-sm font-bold tracking-wider uppercase block">
          {label}
        </span>
        {sublabel && (
          <span className="text-[10px] text-[#9c968a] font-mono-code block mt-0.5">
            {sublabel}
          </span>
        )}
      </div>
    </button>
  );
};
