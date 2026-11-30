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
    <div className="no-print print:hidden sticky top-0 z-40 w-full px-3 sm:px-6 py-2 sm:py-2.5 bg-[#0b0d0e]/95 backdrop-blur-md border-b border-[#789c80]/25 flex items-center justify-between gap-3 shadow-[0_4px_20px_rgba(0,0,0,0.5)]">
      {/* Top Warm Gold accent line */}
      <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-transparent via-[#c9a24d] to-transparent opacity-75" />

      {/* Left: Drawer Button + Home Button + Module Title */}
      <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
        {onToggleSidebar && (
          <button
            onClick={() => {
              audioFX.playClick();
              onToggleSidebar();
            }}
            className="p-1.5 sm:p-2 rounded-lg bg-[#171a1c] border border-[#789c80]/30 text-[#c9a24d] hover:text-[#f3efe6] hover:bg-[#153929]/70 transition cursor-pointer shrink-0"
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
          className="px-3 py-1.5 rounded-xl bg-[#153929]/80 hover:bg-[#1f4f39] border border-[#c9a24d]/45 text-[#e0be6f] hover:text-[#f3efe6] font-hud font-bold text-xs tracking-wider transition flex items-center gap-1.5 cursor-pointer group shrink-0"
          title="Return to NEXORA Orbital Command Center"
        >
          <Home className="w-4 h-4 sm:w-5 sm:h-5 text-[#c9a24d] group-hover:scale-110 transition" />
          <span className="hidden sm:inline">HOME</span>
        </button>

        <div className="h-4 w-px bg-[#789c80]/30 hidden sm:block shrink-0" />

        <div className="flex items-center gap-2 min-w-0">
          <span className="font-hud font-bold text-sm sm:text-base text-[#f3efe6] tracking-wide truncate">
            {moduleTitle}
          </span>
          <span className="text-[10px] font-mono-code font-bold px-1.5 py-0.5 rounded bg-[#171a1c] border border-[#789c80]/30 text-[#789c80] hidden md:inline shrink-0">
            FULL SCREEN
          </span>
        </div>
      </div>

      {/* Right: Quick actions */}
      <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
        {onOpenBackgroundStudio && (
          <button
            onClick={() => {
              audioFX.playClick();
              onOpenBackgroundStudio();
            }}
            title="Custom Background Studio"
            className="p-1.5 sm:p-2 rounded-lg bg-[#171a1c] border border-[#c9a24d]/35 text-[#e0be6f] hover:text-[#f3efe6] hover:bg-[#153929]/70 transition cursor-pointer"
          >
            <Palette className="w-4 h-4" />
          </button>
        )}

        <button
          onClick={handleMuteToggle}
          title={isMuted ? 'Unmute Sound Effects' : 'Mute Sound Effects'}
          className="p-1.5 sm:p-2 rounded-lg bg-[#171a1c] border border-[#789c80]/30 text-[#b6cfb9] hover:text-[#f3efe6] transition cursor-pointer"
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
            className="p-1.5 sm:p-2 rounded-lg bg-[#171a1c] border border-[#789c80]/30 text-[#c9c2b6] hover:text-[#e0be6f] transition cursor-pointer hidden sm:block"
          >
            {isPresentationMode ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>
        )}

        <button
          onClick={handleFullscreenToggle}
          title={isFullscreen ? 'Exit Full Screen' : 'Enter Full Screen'}
          className="p-1.5 sm:p-2 rounded-lg bg-[#171a1c] border border-[#789c80]/30 text-[#c9c2b6] hover:text-[#e0be6f] transition cursor-pointer"
        >
          {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
        </button>
      </div>
    </div>
  );
};
