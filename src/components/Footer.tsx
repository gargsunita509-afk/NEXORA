import React from 'react';

export const Footer: React.FC = () => {
  return (
    <footer className="no-print print:hidden w-full py-4 px-4 text-center border-t border-[#789c80]/20 bg-[#050507]/85 backdrop-blur-md relative z-20">
      <div className="flex flex-col sm:flex-row items-center justify-center gap-2 text-xs font-mono-code text-[#9c968a]">
        <span className="text-[#9c968a] hidden sm:inline">
          THE ABHINAV SCHOOL • CLASS 11TH • CLASS IN-CHARGE: DIKSHA MAM
        </span>
        <span className="hidden sm:inline text-[#c9a24d]/50">•</span>
        <span className="text-[#e2dcd0] transition-all duration-300 hover:text-[#c9a24d] cursor-default font-medium tracking-wider">
          By <strong className="text-[#c9a24d] font-semibold font-hud">Vansh</strong>
        </span>
      </div>
    </footer>
  );
};
