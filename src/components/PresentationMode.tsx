import React, { useState, useEffect } from 'react';
import { X, Maximize2, Minimize2, Download, Check, Tv, HelpCircle } from 'lucide-react';
import { audioFX } from '../services/audio';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { PWAInstallModal } from './PWAInstallModal';
import { UniversalBackButton } from './UniversalBackButton';

interface PresentationModeProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
}

export const PresentationMode: React.FC<PresentationModeProps> = ({
  isOpen,
  onClose,
  title,
  children,
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [isInstallModalOpen, setIsInstallModalOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  // Sync fullscreen state
  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
  }, []);

  // ESC key listener to exit presentation mode
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        audioFX.playClick();
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const handleToggleFullscreen = () => {
    audioFX.playClick();
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
    } else {
      document.exitFullscreen().catch(() => {});
    }
  };

  const handleSmartBoardInstallClick = async () => {
    audioFX.playClick();
    if (isInstallable) {
      const outcome = await install();
      if (!outcome) {
        setIsInstallModalOpen(true);
      }
    } else {
      setIsInstallModalOpen(true);
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col overflow-hidden animate-in fade-in duration-200"
      style={{ backgroundColor: 'var(--nexora-bg)', color: 'var(--nexora-text-primary)' }}
    >
      {/* High-tech Top Bar for 16:9 Presentation */}
      <div
        className="flex flex-wrap items-center justify-between px-2.5 sm:px-6 py-2.5 sm:py-3 border-b backdrop-blur-md gap-2 min-w-0"
        style={{
          borderColor: 'var(--nexora-border)',
          backgroundColor: 'color-mix(in srgb, var(--nexora-surface) 95%, transparent)',
        }}
      >
        <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1">
          <UniversalBackButton
            label="BACK"
            sublabel="Exit HUD"
            onClick={onClose}
            className="shrink-0"
          />
          <div className="hidden sm:inline-block px-2.5 py-1 rounded bg-[#153929]/70 border border-[#789c80]/40 text-[#9ab8a0] font-mono-code text-[11px] sm:text-xs font-bold tracking-widest uppercase shrink-0">
            16:9 SMART-BOARD HUD
          </div>
          <h2 className="text-sm sm:text-xl md:text-2xl font-bold font-hud tracking-wide truncate flex items-center gap-2 min-w-0">
            <span className="truncate">{title}</span>
            <span className="text-xs font-normal text-[#e0be6f] font-mono-code hidden lg:inline shrink-0">
              — THE ABHINAV SCHOOL • CLASS 11TH
            </span>
          </h2>
        </div>

        {/* Right Action Bar: Install Action + Fullscreen + Exit */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {/* Smart Board Installation Option */}
          <button
            onClick={handleSmartBoardInstallClick}
            title={
              isInstalled
                ? 'NEXORA is installed (Click for standalone mode info)'
                : isInstallable
                ? 'Install NEXORA app directly on this Smart Board'
                : 'Smart Board installation guide'
            }
            className={`px-2 sm:px-2.5 py-1.5 rounded-lg border text-xs font-hud font-semibold flex items-center gap-1.5 transition cursor-pointer ${
              isInstalled
                ? 'bg-[#153929]/60 border-[#789c80]/40 text-[#9ab8a0] hover:bg-[#1f4f39]'
                : isInstallable
                ? 'bg-gradient-to-r from-[#1f4f39] to-[#255d43] border-[#c9a24d]/50 text-[#f3efe6] hover:brightness-110 shadow-[0_0_12px_rgba(201,162,77,0.2)]'
                : 'bg-[#171a1c] border-[#2c3339] text-[#e0be6f] hover:border-[#c9a24d]/50'
            }`}
          >
            {isInstalled ? (
              <>
                <Check className="w-3.5 h-3.5 text-[#9ab8a0]" />
                <span className="hidden sm:inline font-mono-code text-[11px]">INSTALLED</span>
              </>
            ) : isInstallable ? (
              <>
                <Download className="w-3.5 h-3.5 animate-bounce text-[#e0be6f]" />
                <span className="hidden sm:inline">INSTALL ON SMART BOARD</span>
                <span className="sm:hidden">INSTALL</span>
              </>
            ) : (
              <>
                <Tv className="w-3.5 h-3.5 text-[#c9a24d]" />
                <span className="hidden sm:inline font-mono-code text-[11px]">INSTALL APP</span>
              </>
            )}
          </button>

          {/* Borderless Fullscreen for Smart Board Touch Stylus */}
          <button
            onClick={handleToggleFullscreen}
            title={isFullscreen ? 'Exit Fullscreen' : 'Enter Borderless Fullscreen'}
            className="p-1.5 sm:px-2.5 sm:py-1.5 rounded-lg bg-[#171a1c] border border-[#2c3339] hover:border-[#789c80]/50 text-[#e2dcd0] hover:text-[#f3efe6] text-xs font-hud font-semibold flex items-center gap-1.5 transition cursor-pointer"
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            <span className="hidden md:inline">{isFullscreen ? 'WINDOWED' : 'FULLSCREEN'}</span>
          </button>

          {/* Exit Presentation Mode Button */}
          <button
            onClick={() => {
              audioFX.playClick();
              onClose();
            }}
            className="flex items-center gap-1.5 px-2.5 py-1.5 sm:px-4 sm:py-2 rounded-xl bg-red-950/40 hover:bg-red-900/60 border border-red-500/40 text-red-300 hover:text-white font-hud font-bold text-xs sm:text-sm tracking-wider shadow-[0_0_15px_rgba(239,68,68,0.25)] transition cursor-pointer whitespace-nowrap"
          >
            <X className="w-4 h-4" />
            <span>EXIT HUD</span>
          </button>
        </div>
      </div>

      {/* Presentation Content Workspace */}
      <div className="flex-1 overflow-y-auto overflow-x-hidden p-3 sm:p-6 md:p-8 flex flex-col min-w-0">
        {children}
      </div>

      {/* Reused Installation Modal */}
      <PWAInstallModal
        isOpen={isInstallModalOpen}
        onClose={() => setIsInstallModalOpen(false)}
        canDirectInstall={isInstallable}
        onDirectInstall={install}
        isInstalled={isInstalled}
        isIOS={isIOS}
      />
    </div>
  );
};
