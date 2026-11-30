import React from 'react';
import { Home, Maximize2, Minimize2, Volume2, VolumeX, Menu, Palette } from 'lucide-react';
import { audioFX } from '../../services/audio';

interface FullScreenModuleHeaderProps {
  moduleTitle: string;
  onGoHome: () => void;
  isPresentationMode?: boolean;
  onTogglePresentation?: () => void;
  onToggleSidebar?: () => void;
  onOpenBackgroundStudio?: () => void;
}

export const FullScreenModuleHeader: React.FC<FullScreenModuleHeaderProps> = ({
  moduleTitle,
  onGoHome,
  isPresentationMode,
  onTogglePresentation,
  onToggleSidebar,
  onOpenBackgroundStudio,
}) => {
  const [isMuted, setIsMuted] = React.useState<boolean>(audioFX.getMuted());
  const [isFullscreen, setIsFullscreen] = React.useState<boolean>(() => {
    if (typeof document !== 'undefined') {
      return Boolean(document.fullscreenElement);
    }
    return false;
  });

  const handleMuteToggle = () => {
    const muted = audioFX.toggleMute();
    setIsMuted(muted);
    if (!muted) audioFX.playClick();
  };

  const handleFullscreenToggle = async () => {
    audioFX.playClick();
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
        setIsFullscreen(true);
      } else {
        await document.exitFullscreen();
        setIsFullscreen(false);
      }
    } catch {}
  };

  return (
    <div
      className="no-print print:hidden sticky top-0 z-40 w-full max-w-full px-2.5 sm:px-6 py-2 sm:py-2.5 backdrop-blur-md border-b flex items-center justify-between gap-2 sm:gap-3 shadow-[0_4px_20px_rgba(0,0,0,0.4)] min-w-0"
      style={{
        backgroundColor: 'color-mix(in srgb, var(--nexora-surface-deep) 95%, transparent)',
        borderColor: 'var(--nexora-border)',
      }}
    >
      {/* Top Accent line */}
      <div
        className="absolute top-0 left-0 right-0 h-[2px] opacity-75 pointer-events-none"
        style={{
          background: 'linear-gradient(90deg, transparent 0%, var(--nexora-accent) 50%, transparent 100%)',
        }}
      />

      {/* Left: Drawer Button + Home Button + Module Title */}
      <div className="flex items-center gap-2 sm:gap-3 min-w-0">
        {onToggleSidebar && (
          <button
            onClick={() => {
              audioFX.playClick();
              onToggleSidebar();
            }}
            style={{
              backgroundColor: 'var(--nexora-surface-elevated)',
              borderColor: 'var(--nexora-border)',
              color: 'var(--nexora-accent)',
            }}
            className="p-1.5 sm:p-2 rounded-lg border hover:brightness-110 transition cursor-pointer shrink-0"
            title="Open Modules Drawer"
            aria-label="Open Modules Drawer"
          >
            <Menu className="w-4 h-4 sm:w-5 sm:h-5" />
          </button>
        )}

        <button
          onClick={() => {
            audioFX.playClick();
            onGoHome();
          }}
          style={{
            backgroundColor: 'var(--nexora-main-deep)',
            borderColor: 'var(--nexora-border-strong)',
            color: 'var(--nexora-on-main)',
          }}
          className="px-2.5 sm:px-3 py-1.5 rounded-xl border hover:brightness-110 font-hud font-bold text-xs tracking-wider transition flex items-center gap-1.5 cursor-pointer group shrink-0"
          title="Return to NEXORA Orbital Command Center"
        >
          <Home className="w-4 h-4 sm:w-5 sm:h-5 group-hover:scale-110 transition" style={{ color: 'var(--nexora-accent)' }} />
          <span className="hidden sm:inline">HOME</span>
        </button>

        <div
          className="h-4 w-px hidden sm:block shrink-0"
          style={{ backgroundColor: 'var(--nexora-border)' }}
        />

        <div className="flex items-center gap-2 min-w-0">
          <span
            className="font-hud font-bold text-xs sm:text-base tracking-wide truncate"
            style={{ color: 'var(--nexora-text-primary)' }}
          >
            {moduleTitle}
          </span>
          <span
            className="text-[10px] font-mono-code font-bold px-1.5 py-0.5 rounded border hidden md:inline shrink-0"
            style={{
              backgroundColor: 'var(--nexora-surface-elevated)',
              borderColor: 'var(--nexora-border)',
              color: 'var(--nexora-secondary)',
            }}
          >
            FULL SCREEN
          </span>
        </div>
      </div>

      {/* Right: Quick actions */}
      <div className="flex items-center gap-1 sm:gap-2 shrink-0">
        {onOpenBackgroundStudio && (
          <button
            onClick={() => {
              audioFX.playClick();
              onOpenBackgroundStudio();
            }}
            title="Theme & Appearance Studio"
            style={{
              backgroundColor: 'var(--nexora-surface-elevated)',
              borderColor: 'var(--nexora-border-strong)',
              color: 'var(--nexora-accent)',
            }}
            className="p-1.5 sm:p-2 rounded-lg border hover:brightness-110 transition cursor-pointer"
          >
            <Palette className="w-4 h-4" />
          </button>
        )}

        <button
          onClick={handleMuteToggle}
          title={isMuted ? 'Unmute Sound Effects' : 'Mute Sound Effects'}
          style={{
            backgroundColor: 'var(--nexora-surface-elevated)',
            borderColor: 'var(--nexora-border)',
            color: 'var(--nexora-secondary-light)',
          }}
          className="p-1.5 sm:p-2 rounded-lg border hover:brightness-110 transition cursor-pointer"
        >
          {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
        </button>

        {onTogglePresentation && (
          <button
            onClick={() => {
              audioFX.playClick();
              onTogglePresentation();
            }}
            title={isPresentationMode ? 'Exit Presentation Mode' : '16:9 Presentation Mode'}
            style={{
              backgroundColor: 'var(--nexora-surface-elevated)',
              borderColor: 'var(--nexora-border)',
              color: 'var(--nexora-text-secondary)',
            }}
            className="p-1.5 sm:p-2 rounded-lg border hover:brightness-110 transition cursor-pointer hidden sm:block"
          >
            {isPresentationMode ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>
        )}

        <button
          onClick={handleFullscreenToggle}
          title={isFullscreen ? 'Exit Full Screen' : 'Enter Full Screen'}
          style={{
            backgroundColor: 'var(--nexora-surface-elevated)',
            borderColor: 'var(--nexora-border)',
            color: 'var(--nexora-text-secondary)',
          }}
          className="p-1.5 sm:p-2 rounded-lg border hover:brightness-110 transition cursor-pointer"
        >
          {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
        </button>
      </div>
    </div>
  );
};
