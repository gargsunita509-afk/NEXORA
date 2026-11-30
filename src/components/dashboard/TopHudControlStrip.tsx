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
    <header
      className="relative z-30 w-full max-w-full px-2.5 sm:px-6 py-2 sm:py-2.5 backdrop-blur-md border-b flex items-center justify-between gap-2 shadow-[0_4px_24px_rgba(0,0,0,0.45)] min-w-0"
      style={{
        backgroundColor: 'color-mix(in srgb, var(--nexora-surface-deep) 92%, transparent)',
        borderColor: 'var(--nexora-border)',
      }}
    >
      {/* Top accent line */}
      <div
        className="absolute top-0 left-0 right-0 h-[2px] opacity-75 pointer-events-none"
        style={{
          background: 'linear-gradient(90deg, transparent 0%, var(--nexora-accent) 50%, transparent 100%)',
        }}
      />

      {/* Left: Menu Toggle + NEXORA Logo + Class 11th Badge */}
      <div className="flex items-center gap-2 sm:gap-3.5 shrink-0 min-w-0">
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
            aria-label="Toggle navigation menu"
            title="Navigation Menu"
          >
            <Menu className="w-4 h-4 sm:w-5 sm:h-5" />
          </button>
        )}

        <div className="flex items-center gap-2 sm:gap-2.5 select-none min-w-0">
          <NexoraLogo size={30} glow={true} />
          <div className="flex flex-col min-w-0">
            <div className="flex items-center gap-1.5 leading-none">
              <span
                className="font-hud font-black text-xs sm:text-base tracking-[0.14em] sm:tracking-[0.18em] truncate"
                style={{ color: 'var(--nexora-text-primary)' }}
              >
                NEXORA
              </span>
            </div>
            <div className="flex items-center gap-1 mt-0.5">
              <span
                className="px-1.5 py-0.5 rounded text-[9px] sm:text-[10px] font-hud font-bold tracking-wider uppercase border whitespace-nowrap"
                style={{
                  backgroundColor: 'color-mix(in srgb, var(--nexora-main-deep) 82%, transparent)',
                  borderColor: 'var(--nexora-border)',
                  color: 'var(--nexora-accent)',
                }}
              >
                CLASS 11TH
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Center / Right: Live Clock + Control Buttons */}
      <div className="flex items-center gap-1 sm:gap-2 flex-wrap justify-end min-w-0">
        <div
          className="px-2 sm:px-3 py-1 rounded-lg border font-mono-code text-[11px] sm:text-sm font-bold tracking-wider flex items-center gap-1.5 whitespace-nowrap"
          style={{
            backgroundColor: 'var(--nexora-surface)',
            borderColor: 'var(--nexora-border)',
            color: 'var(--nexora-accent)',
          }}
        >
          <span
            className="w-1.5 h-1.5 rounded-full hidden sm:inline-block"
            style={{ backgroundColor: 'var(--nexora-secondary)' }}
          />
          <span>{timeString}</span>
        </div>

        {/* Theme Studio */}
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
            className="px-2 sm:px-2.5 py-1.5 rounded-lg border hover:brightness-110 transition cursor-pointer flex items-center gap-1.5 text-xs font-hud font-bold"
            aria-label="Theme Studio"
          >
            <Palette className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            <span className="hidden md:inline">THEME</span>
          </button>
        )}

        {/* Audio Mute/Unmute */}
        <button
          onClick={handleMuteToggle}
          title={isMuted ? 'Unmute Sound Effects' : 'Mute Sound Effects'}
          style={
            isMuted
              ? {
                  backgroundColor: 'var(--nexora-surface)',
                  borderColor: 'var(--nexora-border)',
                  color: 'var(--nexora-text-muted)',
                }
              : {
                  backgroundColor: 'color-mix(in srgb, var(--nexora-main-deep) 80%, transparent)',
                  borderColor: 'var(--nexora-border)',
                  color: 'var(--nexora-secondary-light)',
                }
          }
          className="p-1.5 sm:p-2 rounded-lg border hover:brightness-110 transition cursor-pointer"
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
          style={{
            backgroundColor: 'var(--nexora-surface-elevated)',
            borderColor: 'var(--nexora-border)',
            color: 'var(--nexora-secondary)',
          }}
          className="p-1.5 sm:p-2 rounded-lg border hover:brightness-110 transition cursor-pointer"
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
            style={{
              backgroundColor: 'var(--nexora-surface-elevated)',
              borderColor: 'var(--nexora-border)',
              color: 'var(--nexora-text-secondary)',
            }}
            className="p-1.5 sm:p-2 rounded-lg border hover:brightness-110 transition cursor-pointer hidden sm:flex items-center"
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
            style={{
              backgroundColor: isSmartBoardModeActive
                ? 'color-mix(in srgb, var(--nexora-main-deep) 85%, transparent)'
                : 'var(--nexora-surface-elevated)',
              borderColor: isSmartBoardModeActive ? 'var(--nexora-border-strong)' : 'var(--nexora-border)',
              color: isSmartBoardModeActive ? 'var(--nexora-accent)' : 'var(--nexora-secondary-light)',
            }}
            className="px-2 sm:px-2.5 py-1.5 rounded-lg border text-xs font-hud font-bold transition flex items-center gap-1.5 cursor-pointer hover:brightness-110"
          >
            {isSmartBoardModeActive ? (
              <>
                <Smartphone className="w-3.5 h-3.5" />
                <span className="hidden md:inline">MOBILE VIEW</span>
              </>
            ) : (
              <>
                <Monitor className="w-3.5 h-3.5" />
                <span className="hidden md:inline">SMART BOARD</span>
              </>
            )}
          </button>
        )}

        {/* STATUS Button */}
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
          style={{
            background: 'linear-gradient(90deg, var(--nexora-main) 0%, var(--nexora-main-bright) 100%)',
            borderColor: 'var(--nexora-border-strong)',
            color: 'var(--nexora-on-main)',
          }}
          className="px-2 sm:px-3 py-1 sm:py-1.5 rounded-lg border font-hud font-extrabold text-[10.5px] sm:text-xs tracking-wider transition hover:brightness-110 cursor-pointer flex items-center gap-1.5 shrink-0"
        >
          <span>STATUS</span>
        </button>

        {/* Fullscreen Button */}
        <button
          onClick={handleFullscreenToggle}
          title={isFullscreen ? 'Exit Full Screen' : 'Enter Full Screen'}
          style={{
            backgroundColor: 'var(--nexora-surface-elevated)',
            borderColor: 'var(--nexora-border)',
            color: 'var(--nexora-text-secondary)',
          }}
          className="p-1.5 sm:p-2 rounded-lg border hover:brightness-110 transition cursor-pointer"
          aria-label="Toggle Fullscreen"
        >
          {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
        </button>
      </div>
    </header>
  );
};
