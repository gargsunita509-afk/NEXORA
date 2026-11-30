import React from 'react';

interface NexoraLogoProps {
  className?: string;
  size?: number;
  glow?: boolean;
}

export const NexoraLogo: React.FC<NexoraLogoProps> = ({
  className = '',
  size = 40,
  glow = true,
}) => {
  return (
    <div
      className={`relative inline-flex items-center justify-center shrink-0 ${className}`}
      style={{ width: size, height: size }}
    >
      {/* Subtle Forest & Warm Gold halo */}
      {glow && (
        <div
          className="absolute inset-0 rounded-full bg-[#2d6a4f]/25 blur-md pointer-events-none"
          style={{ transform: 'scale(1.15)' }}
        />
      )}

      {/* Futuristic SVG Emblem in Forest Green, Sage Green, Warm Gold, and Ivory */}
      <svg
        viewBox="0 0 100 100"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-full relative z-10 drop-shadow-[0_4px_10px_rgba(201,162,77,0.28)]"
      >
        <defs>
          <linearGradient id="nexoraGrad1" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#e0be6f" />
            <stop offset="50%" stopColor="#789c80" />
            <stop offset="100%" stopColor="#2d6a4f" />
          </linearGradient>
          <radialGradient id="nexoraCoreGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#f3efe6" stopOpacity="0.95" />
            <stop offset="45%" stopColor="#c9a24d" stopOpacity="0.65" />
            <stop offset="100%" stopColor="#1f4f39" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Outer Hexagonal Shield */}
        <polygon
          points="50,6 88,28 88,72 50,94 12,72 12,28"
          stroke="url(#nexoraGrad1)"
          strokeWidth="3.5"
          strokeLinejoin="round"
          fill="rgba(17, 19, 21, 0.88)"
        />

        {/* Inner Architectural Ring */}
        <circle
          cx="50"
          cy="50"
          r="30"
          stroke="rgba(120, 156, 128, 0.45)"
          strokeWidth="1.5"
          strokeDasharray="4 3"
        />

        {/* Stylized 'N' Prism Core */}
        <path
          d="M34,68 L34,32 L44,32 L60,56 L60,32 L68,32 L68,68 L58,68 L42,44 L42,68 Z"
          fill="url(#nexoraGrad1)"
        />

        {/* Central Beacon Dot */}
        <circle cx="50" cy="50" r="5" fill="url(#nexoraCoreGlow)" />
        <circle cx="50" cy="50" r="2" fill="#f3efe6" />

        {/* Corner Precision Nodes */}
        <circle cx="50" cy="6" r="2.2" fill="#c9a24d" />
        <circle cx="88" cy="28" r="2.2" fill="#789c80" />
        <circle cx="88" cy="72" r="2.2" fill="#c9a24d" />
        <circle cx="50" cy="94" r="2.2" fill="#789c80" />
        <circle cx="12" cy="72" r="2.2" fill="#c9a24d" />
        <circle cx="12" cy="28" r="2.2" fill="#789c80" />
      </svg>
    </div>
  );
};
