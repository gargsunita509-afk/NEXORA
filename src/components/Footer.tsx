import React from 'react';

export const Footer: React.FC = () => {
  return (
    <footer
      className="no-print print:hidden w-full py-4 px-4 text-center border-t backdrop-blur-md relative z-20"
      style={{
        backgroundColor: 'var(--nexora-surface-deep, #050507)',
        borderColor: 'var(--nexora-border, rgba(120, 156, 128, 0.2))',
      }}
    >
      <div
        className="flex flex-col sm:flex-row items-center justify-center gap-2 text-xs font-mono-code"
        style={{ color: 'var(--nexora-text-muted, #9c968a)' }}
      >
        <span className="hidden sm:inline">
          THE ABHINAV SCHOOL • CLASS 11TH
        </span>
        <span className="hidden sm:inline opacity-50" style={{ color: 'var(--nexora-accent)' }}>
          •
        </span>
        <span
          className="transition-all duration-300 cursor-default font-medium tracking-wider"
          style={{ color: 'var(--nexora-text-secondary, #e2dcd0)' }}
        >
          By <strong className="font-semibold font-hud" style={{ color: 'var(--nexora-accent, #c9a24d)' }}>Vansh</strong>
        </span>
      </div>
    </footer>
  );
};
