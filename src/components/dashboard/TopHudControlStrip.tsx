import React, { useState, useEffect } from 'react';
import {
  Menu,
  Volume2,
  VolumeX,
  Maximize2,
  Minimize2,
  ShieldCheck,
  BookOpen,
  Smartphone,
  Monitor,
  Palette,
} from 'lucide-react';
import { audioFX } from '../../services/audio';
import { NexoraLogo } from '../NexoraLogo';
import { StaffUser } from '../../types';

interface TopHudControlStripProps {
  onToggleSidebar?: () => void;
  onOpenDiagnostics: () => void;
  onOpenUpdateModal?: () => void;
  onOpenDiary?: () => void;
  onOpenBackgroundStudio?: () => void;
  staffUser?: StaffUser | null;
  onToggleSmartBoardMode?: () => void;
  isSmartBoardModeActive?: boolean;
  isMobileDevice?: boolean;
}

export const TopHudControlStrip: React.FC<TopHudControlStripProps> = ({
  onToggleSidebar,
  onOpenDiagnostics,
  onOpenUpdateModal,
  onOpenDiary,
  onOpenBackgroundStudio,
  onToggleSmartBoardMode,
  isSmartBoardModeActive,
}) => {
  const [time, setTime] = useState<Date>(new Date());
  const [isMuted, setIsMuted] = useState<boolean>(audioFX.getMuted());
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);

  useEffect(() => {
    const update = () => setTime(new Date());
    const id = setInterval(update, 1000);
    const handleFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', handleFsChange);
    return () => {
      clearInterval(id);
      document.removeEventListener('fullscreenchange', handleFsChange);
    };
  }, []);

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
      } else {
        await document.exitFullscreen();
      }
    } catch {}
  };

  const timeString = time
    .toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: true,
    })
    .toLowerCase();

  return (
    <header className="relative z-30 w-full px-3 sm:px-6 py-2 sm:py-2.5 bg-[#0b0d0e]/90 backdrop-blur-md border-b border-[#789c80]/25 flex items-center justify-between gap-3 shadow-[0_4px_24px_rgba(0,0,0,0.55)]">
      {/* Top Warm Gold accent line */}
      <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-transparent via-[#c9a24d] to-transparent opacity-75" />

      {/* Left: Menu Toggle + NEXORA Logo + Class 11th Badge */}
      <div className="flex items-center gap-2.5 sm:gap-3.5 shrink-0">
        {onToggleSidebar && (
          <button
            onClick={() => {
              audioFX.playClick();
              onToggleSidebar();
            }}
            className="p-1.5 sm:p-2 rounded-lg bg-[#171a1c] border border-[#789c80]/30 text-[#c9a24d] hover:text-[#f3efe6] hover:bg-[#153929]/70 transition cursor-pointer"
            aria-label="Toggle navigation menu"
            title="Navigation Menu"
          >
            <Menu className="w-4 h-4 sm:w-5 sm:h-5" />
          </button>
        )}

        <div className="flex items-center gap-2 sm:gap-2.5 select-none">
          <NexoraLogo size={32} glow={true} />
          <div className="flex flex-col">
            <div className="flex items-center gap-1.5 leading-none">
              <span className="font-hud font-black text-sm sm:text-base tracking-[0.18em] text-[#f3efe6]">
                NEXORA
              </span>
            </div>
            <div className="flex items-center gap-1 mt-0.5">
              <span className="px-1.5 py-0.5 rounded text-[9px] sm:text-[10px] font-hud font-bold tracking-wider uppercase bg-[#153929]/80 text-[#c9a24d] border border-[#789c80]/35">
                CLASS 11<span className="text-[#e0be6f]">TH</span>
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Center / Right: Live Clock + Control Buttons */}
      <div className="flex items-center gap-1.5 sm:gap-2.5 flex-wrap justify-end">
        <div className="px-2.5 sm:px-3 py-1 rounded-lg bg-[#111315] border border-[#789c80]/30 text-[#e0be6f] font-mono-code text-xs sm:text-sm font-bold tracking-wider flex items-center gap-1.5">
          <span className="w-1.5 h-1.5 rounded-full bg-[#789c80] hidden xs:inline-block" />
          <span>{timeString}</span>
        </div>

        {/* Custom Background Studio */}
        {onOpenBackgroundStudio && (
          <button
            onClick={() => {
              audioFX.playClick();
              onOpenBackgroundStudio();
            }}
            title="Background Studio"
            className="px-2 sm:px-2.5 py-1.5 rounded-lg bg-[#171a1c] border border-[#c9a24d]/35 text-[#e0be6f] hover:bg-[#153929]/70 hover:text-[#f3efe6] transition cursor-pointer flex items-center gap-1.5 text-xs font-hud font-bold"
            aria-label="Background Studio"
          >
            <Palette className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            <span className="hidden md:inline">BG</span>
          </button>
        )}

        {/* Audio Mute/Unmute */}
        <button
          onClick={handleMuteToggle}
          title={isMuted ? 'Unmute Sound Effects' : 'Mute Sound Effects'}
          className={`p-1.5 sm:p-2 rounded-lg border transition cursor-pointer ${
            isMuted
              ? 'bg-[#111315] border-[#2c3339] text-[#9c968a] hover:text-[#f3efe6]'
              : 'bg-[#153929]/70 border-[#789c80]/35 text-[#b6cfb9] hover:bg-[#1f4f39]'
          }`}
          aria-label={isMuted ? 'Unmute audio' : 'Mute audio'}
        >
          {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
        </button>

        {/* Security / Verification */}
        <button
          onClick={() => {
            audioFX.playClick();
            onOpenDiagnostics();
          }}
          title="Run Verification Tests"
          className="p-1.5 sm:p-2 rounded-lg bg-[#171a1c] border border-[#789c80]/30 text-[#789c80] hover:text-[#f3efe6] hover:bg-[#153929]/60 transition cursor-pointer"
          aria-label="Security and Diagnostics"
        >
          <ShieldCheck className="w-4 h-4" />
        </button>

        {/* Protected Diary / Staff Portal */}
        {onOpenDiary && (
          <button
            onClick={() => {
              audioFX.playClick();
              onOpenDiary();
            }}
            title="Staff Portal & Classroom Diary"
            className="p-1.5 sm:p-2 rounded-lg bg-[#171a1c] border border-[#789c80]/30 text-[#c9c2b6] hover:text-[#e0be6f] hover:bg-[#153929]/60 transition cursor-pointer hidden sm:flex items-center"
            aria-label="Staff Portal & Daily Diary"
          >
            <BookOpen className="w-4 h-4" />
          </button>
        )}

        {/* Smart Board / Mobile Switcher */}
        {onToggleSmartBoardMode && (
          <button
            onClick={() => {
              audioFX.playClick();
              onToggleSmartBoardMode();
            }}
            title={
              isSmartBoardModeActive
                ? 'Switch back to Mobile Dashboard'
                : 'Activate Smart Board Mode'
            }
            className={`px-2 sm:px-2.5 py-1.5 rounded-lg border text-xs font-hud font-bold transition flex items-center gap-1.5 cursor-pointer ${
              isSmartBoardModeActive
                ? 'bg-[#153929]/80 border-[#c9a24d]/45 text-[#e0be6f]'
                : 'bg-[#171a1c] border-[#789c80]/30 text-[#b6cfb9] hover:bg-[#153929]/60'
            }`}
          >
            {isSmartBoardModeActive ? (
              <>
                <Smartphone className="w-3.5 h-3.5 text-[#e0be6f]" />
                <span className="hidden md:inline">MOBILE VIEW</span>
              </>
            ) : (
              <>
                <Monitor className="w-3.5 h-3.5 text-[#789c80]" />
                <span className="hidden md:inline">SMART BOARD</span>
              </>
            )}
          </button>
        )}

        {/* UPDATE Button */}
        <button
          onClick={() => {
            audioFX.playClick();
            if (onOpenUpdateModal) {
              onOpenUpdateModal();
            } else {
              onOpenDiagnostics();
            }
          }}
          title="NEXORA Verification & Updates"
          className="px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-lg bg-gradient-to-r from-[#1f4f39] to-[#2d6a4f] hover:from-[#255d43] hover:to-[#347a5b] border border-[#c9a24d]/45 text-[#f3efe6] font-hud font-extrabold text-[11px] sm:text-xs tracking-wider transition cursor-pointer flex items-center gap-1.5 shrink-0"
        >
          <span>STATUS</span>
        </button>

        {/* Fullscreen Button */}
        <button
          onClick={handleFullscreenToggle}
          title={isFullscreen ? 'Exit Full Screen' : 'Enter Full Screen'}
          className="p-1.5 sm:p-2 rounded-lg bg-[#171a1c] border border-[#789c80]/30 text-[#c9c2b6] hover:text-[#f3efe6] hover:bg-[#153929]/60 transition cursor-pointer"
          aria-label="Toggle Fullscreen"
        >
          {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
        </button>
      </div>
    </header>
  );
};
