import React, { useState, useEffect, useRef } from 'react';
import { NexoraLogo } from './NexoraLogo';
import { audioFX } from '../services/audio';

interface WelcomeAnimationProps {
  onComplete: () => void;
}

export const WelcomeAnimation: React.FC<WelcomeAnimationProps> = ({ onComplete }) => {
  // Phase sequence: 'enter' (0-900ms) -> 'hold' (900-3200ms) -> 'dock' (3200-4300ms) -> 'reveal' (4300-4900ms)
  const [phase, setPhase] = useState<'enter' | 'hold' | 'dock' | 'reveal'>('enter');
  const [glideCoords, setGlideCoords] = useState<{ dx: number; dy: number; scale: number }>({
    dx: 0,
    dy: 0,
    scale: 1,
  });

  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;
  const isCompletedRef = useRef(false);

  const finish = () => {
    if (isCompletedRef.current) return;
    isCompletedRef.current = true;
    onCompleteRef.current();
  };

  useEffect(() => {
    // Respect reduced motion preference immediately
    if (typeof window !== 'undefined') {
      const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (prefersReducedMotion) {
        finish();
        return;
      }
    }

    // Play subtle entrance chime
    try {
      audioFX.playClick();
    } catch {}

    // 1. Enter to Hold transition at 900ms
    const tHold = setTimeout(() => {
      setPhase('hold');
    }, 900);

    // 2. Prepare Dock transition at 3200ms
    const tDock = setTimeout(() => {
      const headerBrand = document.getElementById('nexora-header-brand');
      const centerX = window.innerWidth / 2;
      const centerY = window.innerHeight / 2;

      let targetX = 36;
      let targetY = 28;
      let targetScale = 0.42;

      if (headerBrand) {
        const rect = headerBrand.getBoundingClientRect();
        targetX = rect.left + 22;
        targetY = rect.top + rect.height / 2;
        targetScale = 38 / 92;
      }

      setGlideCoords({
        dx: targetX - centerX,
        dy: targetY - centerY,
        scale: targetScale,
      });

      setPhase('dock');
    }, 3200);

    // 3. Fade out overlay to reveal dashboard at 4300ms
    const tReveal = setTimeout(() => {
      setPhase('reveal');
    }, 4300);

    // 4. Complete sequence and unmount at 4950ms
    const tFinish = setTimeout(() => {
      finish();
    }, 4950);

    // 5. Hard failsafe watchdog
    const tWatchdog = setTimeout(() => {
      finish();
    }, 5800);

    return () => {
      clearTimeout(tHold);
      clearTimeout(tDock);
      clearTimeout(tReveal);
      clearTimeout(tFinish);
      clearTimeout(tWatchdog);
    };
  }, []);

  const handleSkip = () => {
    try {
      audioFX.playClick();
    } catch {}
    finish();
  };

  const isDocking = phase === 'dock' || phase === 'reveal';

  return (
    <div
      className={`fixed inset-0 z-50 overflow-hidden flex items-center justify-center transition-opacity duration-600 ease-out select-none ${
        phase === 'reveal' ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
      style={{
        background: 'radial-gradient(circle at center, #14241c 0%, #0a0c0d 55%, #050507 100%)',
      }}
      aria-label="Welcome Presentation"
    >
      {/* Soft Forest & Warm Gold atmospheric glow */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[520px] sm:w-[700px] h-[520px] sm:h-[700px] rounded-full bg-[#1f4f39]/15 blur-3xl" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[280px] sm:w-[400px] h-[280px] sm:h-[400px] rounded-full bg-[#c9a24d]/10 blur-2xl" />
      </div>

      {/* Skip Button */}
      <button
        onClick={handleSkip}
        className="absolute top-4 right-4 z-50 px-3 py-1.5 rounded-lg bg-[#111315]/80 hover:bg-[#153929] border border-[#789c80]/35 text-[#e2dcd0] hover:text-[#e0be6f] font-mono-code text-xs transition backdrop-blur-md cursor-pointer"
        aria-label="Skip entrance presentation"
      >
        SKIP INTRO →
      </button>

      {/* Central Moving Container */}
      <div
        className="flex flex-col items-center justify-center text-center will-change-transform"
        style={{
          transform: isDocking
            ? `translate3d(${glideCoords.dx}px, ${glideCoords.dy}px, 0) scale(${glideCoords.scale})`
            : phase === 'enter'
            ? 'scale(0.94)'
            : 'scale(1)',
          transition: isDocking
            ? 'transform 1050ms cubic-bezier(0.16, 1, 0.3, 1)'
            : 'transform 800ms cubic-bezier(0.16, 1, 0.3, 1), opacity 800ms ease-out',
          opacity: phase === 'enter' ? 0.3 : 1,
        }}
      >
        <div className="mb-4">
          <NexoraLogo size={92} glow={true} />
        </div>

        <h1
          className="font-hud font-extrabold tracking-[0.16em] sm:tracking-[0.24em] text-[#f3efe6] text-3xl sm:text-6xl uppercase px-4"
          style={{
            textShadow: '0 4px 24px rgba(201, 162, 77, 0.35), 0 0 40px rgba(45, 106, 79, 0.35)',
          }}
        >
          NEXORA
        </h1>

        <div
          className="transition-all duration-400 ease-out mt-3 px-4 max-w-full"
          style={{
            opacity: isDocking ? 0 : 1,
            transform: isDocking ? 'translateY(12px) scale(0.95)' : 'translateY(0) scale(1)',
            pointerEvents: isDocking ? 'none' : 'auto',
          }}
        >
          <p className="font-hud text-sm sm:text-xl text-[#e2dcd0] font-medium tracking-[0.12em] sm:tracking-[0.16em]">
            “A New Beginning of Life”
          </p>

          <p className="font-mono-code uppercase font-semibold tracking-[0.16em] sm:tracking-[0.28em] text-[#c9a24d] text-[10px] sm:text-xs mt-2 opacity-90">
            CLASS 11 COMMAND CENTER • THE ABHINAV SCHOOL
          </p>
        </div>
      </div>
    </div>
  );
};
