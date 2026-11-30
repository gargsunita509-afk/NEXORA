import React, { useState, useEffect, useRef } from 'react';
import {
  Clock,
  Calendar,
  Volume2,
  VolumeX,
  Maximize2,
  Minimize2,
  Database,
  Layers,
  ShieldAlert,
  Monitor,
  Smartphone,
  Palette,
  MoreVertical,
} from 'lucide-react';
import { audioFX } from '../services/audio';
import { NexoraLogo } from './NexoraLogo';
import { PWAInstallButton } from './PWAInstallButton';
import { StaffUser } from '../types';
import { useDeviceMode } from '../hooks/useDeviceMode';

interface HeaderProps {
  currentModule: string;
  isPresentationMode: boolean;
  onTogglePresentation: () => void;
  onOpenBackup: () => void;
  onOpenDiagnostics: () => void;
  isMobileMenuOpen: boolean;
  onToggleMobileMenu: () => void;
  staffUser?: StaffUser | null;
  onOpenStaffPortal?: () => void;
  onOpenBackgroundStudio?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  isPresentationMode,
  onTogglePresentation,
  onOpenBackup,
  onOpenDiagnostics,
  onToggleMobileMenu,
  onOpenBackgroundStudio,
}) => {
  const [time, setTime] = useState<Date>(new Date());
  const [isMuted, setIsMuted] = useState<boolean>(audioFX.getMuted());
  const [is24Hour, setIs24Hour] = useState<boolean>(false);
  const [isMoreOpen, setIsMoreOpen] = useState<boolean>(false);
  const moreMenuRef = useRef<HTMLDivElement>(null);
  const { isOrbitalActive, toggleSmartBoardMode } = useDeviceMode();

  useEffect(() => {
    const updateTime = () => setTime(new Date());
    const intervalId = setInterval(updateTime, 1000);

    const handleVisibility = () => {
      if (!document.hidden) updateTime();
    };

    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('focus', updateTime);

    return () => {
      clearInterval(intervalId);
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('focus', updateTime);
    };
  }, []);

  useEffect(() => {
    if (!isMoreOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (moreMenuRef.current && !moreMenuRef.current.contains(e.target as Node)) {
        setIsMoreOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsMoreOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleKey);
    };
  }, [isMoreOpen]);

  const handleMuteToggle = () => {
    const muted = audioFX.toggleMute();
    setIsMuted(muted);
    if (!muted) audioFX.playClick();
  };

  const formattedDate = time.toLocaleDateString('en-IN', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  const formattedTime = time.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: !is24Hour,
  });

  return (
    <header
      className="relative z-30 w-full max-w-full border-b backdrop-blur-md px-2.5 sm:px-6 py-2 sm:py-2.5 transition-all"
      style={{
        backgroundColor: 'var(--nexora-surface-deep, #0b0d0e)',
        borderColor: 'var(--nexora-border, rgba(120, 156, 128, 0.25))',
      }}
    >
      {/* Top subtle accent line */}
      <div
        className="absolute top-0 left-0 right-0 h-[2px] opacity-75 pointer-events-none"
        style={{
          background: 'linear-gradient(90deg, transparent, var(--nexora-accent, #c9a24d), transparent)',
        }}
      />

      <div className="flex items-center justify-between gap-1.5 sm:gap-3 min-w-0 w-full">
        {/* Left: Menu Toggle + NEXORA Logo + School Identity */}
        <div className="flex items-center gap-2 sm:gap-3 min-w-0 shrink">
          <button
            type="button"
            onClick={() => {
              audioFX.playClick();
              onToggleMobileMenu();
            }}
            className="md:hidden p-1.5 sm:p-2 rounded-lg border transition cursor-pointer shrink-0 min-w-[36px] min-h-[36px] flex items-center justify-center"
            style={{
              backgroundColor: 'var(--nexora-surface-elevated, #171a1c)',
              borderColor: 'var(--nexora-border)',
              color: 'var(--nexora-accent, #c9a24d)',
            }}
            aria-label="Toggle navigation menu"
          >
            <Layers className="w-4 h-4 sm:w-5 sm:h-5" />
          </button>

          <div id="nexora-header-brand" className="flex items-center gap-2 sm:gap-2.5 min-w-0">
            <div className="shrink-0 scale-90 sm:scale-100 origin-left">
              <NexoraLogo size={34} glow={true} />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 min-w-0">
                <span
                  className="font-hud font-extrabold text-sm sm:text-lg tracking-[0.12em] sm:tracking-[0.16em] truncate"
                  style={{ color: 'var(--nexora-text-primary, #f3efe6)' }}
                >
                  NEXORA
                </span>
                <span
                  className="text-[10px] sm:text-xs font-semibold tracking-[0.15em] uppercase font-mono-code hidden sm:inline truncate"
                  style={{ color: 'var(--nexora-secondary, #789c80)' }}
                >
                  • THE ABHINAV SCHOOL
                </span>
              </div>
              <div className="flex items-center gap-1 text-[10px] sm:text-xs leading-tight">
                <span className="font-hud font-bold" style={{ color: 'var(--nexora-accent, #c9a24d)' }}>
                  CLASS 11TH
                </span>
                <span className="hidden sm:inline" style={{ color: 'var(--nexora-text-muted)' }}>
                  • THE ABHINAV SCHOOL
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Right: Compact Live Clock + Theme Studio + Sound + Desktop Controls / Mobile More Menu */}
        <div className="flex items-center gap-1 sm:gap-2.5 shrink-0">
          {/* Live Clock */}
          <div
            className="flex items-center gap-1.5 sm:gap-2.5 px-2 sm:px-3.5 py-1 sm:py-1.5 rounded-lg border shadow-inner shrink-0"
            style={{
              backgroundColor: 'var(--nexora-surface, #111315)',
              borderColor: 'var(--nexora-border)',
            }}
          >
            <div className="text-right">
              <div
                className="flex items-center justify-end gap-1 text-[11px] sm:text-sm font-semibold font-mono-code tracking-tight sm:tracking-wider tabular-nums"
                style={{ color: 'var(--nexora-accent, #c9a24d)' }}
              >
                <Clock className="w-3 h-3 sm:w-3.5 sm:h-3.5 hidden xs:inline" style={{ color: 'var(--nexora-secondary)' }} />
                <button
                  type="button"
                  onClick={() => setIs24Hour(!is24Hour)}
                  title="Click to toggle 12h / 24h format"
                  className="hover:opacity-80 transition cursor-pointer whitespace-nowrap"
                >
                  {formattedTime}
                </button>
              </div>
              <div
                className="hidden sm:flex items-center justify-end gap-1 text-[10px] font-mono-code"
                style={{ color: 'var(--nexora-text-muted)' }}
              >
                <Calendar className="w-3 h-3" style={{ color: 'var(--nexora-secondary)' }} />
                <span>{formattedDate}</span>
                <span className="font-bold ml-1" style={{ color: 'var(--nexora-secondary)' }}>
                  IST
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
            {/* Theme & Background Studio Button (always visible) */}
            {onOpenBackgroundStudio && (
              <button
                type="button"
                onClick={() => {
                  audioFX.playClick();
                  onOpenBackgroundStudio();
                }}
                title="Theme & Background Studio"
                className="p-1.5 sm:p-2 rounded-lg border transition flex items-center gap-1.5 cursor-pointer min-w-[36px] min-h-[36px] justify-center"
                style={{
                  backgroundColor: 'var(--nexora-surface-elevated)',
                  borderColor: 'var(--nexora-border-strong)',
                  color: 'var(--nexora-accent)',
                }}
                aria-label="Theme Settings"
              >
                <Palette className="w-4 h-4" />
                <span className="hidden xl:inline text-xs font-mono-code font-medium">Theme</span>
              </button>
            )}

            {/* Audio Toggle (always visible) */}
            <button
              type="button"
              onClick={handleMuteToggle}
              title={isMuted ? 'Unmute Sound Effects' : 'Mute Sound Effects'}
              className="p-1.5 sm:p-2 rounded-lg border transition cursor-pointer min-w-[36px] min-h-[36px] flex items-center justify-center"
              style={{
                backgroundColor: isMuted ? 'var(--nexora-surface)' : 'var(--nexora-main)',
                borderColor: 'var(--nexora-border)',
                color: isMuted ? 'var(--nexora-text-muted)' : 'var(--nexora-on-main)',
              }}
              aria-label={isMuted ? 'Unmute audio' : 'Mute audio'}
            >
              {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>

            {/* Desktop/Tablet Inline Secondary Controls (md+) */}
            <div className="hidden md:flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  audioFX.playClick();
                  onOpenDiagnostics();
                }}
                title="Run Verification Tests"
                className="p-2 rounded-lg border transition flex items-center gap-1.5 cursor-pointer"
                style={{
                  backgroundColor: 'var(--nexora-surface-elevated)',
                  borderColor: 'var(--nexora-border)',
                  color: 'var(--nexora-secondary)',
                }}
                aria-label="System Diagnostics"
              >
                <ShieldAlert className="w-4 h-4" />
                <span className="hidden xl:inline text-xs font-mono-code font-medium">Verify</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  audioFX.playClick();
                  onOpenBackup();
                }}
                title="Backup / Restore Class Data"
                className="p-2 rounded-lg border transition flex items-center gap-1.5 cursor-pointer"
                style={{
                  backgroundColor: 'var(--nexora-surface-elevated)',
                  borderColor: 'var(--nexora-border)',
                  color: 'var(--nexora-text-secondary)',
                }}
                aria-label="Backup and Restore"
              >
                <Database className="w-4 h-4" />
                <span className="hidden xl:inline text-xs font-mono-code font-medium">Backup</span>
              </button>

              <PWAInstallButton />

              <button
                type="button"
                onClick={() => {
                  audioFX.playClick();
                  toggleSmartBoardMode();
                }}
                title={
                  isOrbitalActive
                    ? 'Switch to Mobile Dashboard'
                    : 'Activate Smart Board Orbital View'
                }
                className="p-2 sm:px-2.5 sm:py-2 rounded-lg border transition flex items-center gap-1.5 text-xs font-semibold cursor-pointer"
                style={{
                  backgroundColor: isOrbitalActive ? 'var(--nexora-main)' : 'var(--nexora-surface-elevated)',
                  borderColor: isOrbitalActive ? 'var(--nexora-accent)' : 'var(--nexora-border)',
                  color: isOrbitalActive ? 'var(--nexora-on-main)' : 'var(--nexora-text-secondary)',
                }}
              >
                {isOrbitalActive ? (
                  <Smartphone className="w-4 h-4" />
                ) : (
                  <Monitor className="w-4 h-4" style={{ color: 'var(--nexora-secondary)' }} />
                )}
                <span className="hidden lg:inline font-hud">
                  {isOrbitalActive ? 'MOBILE' : 'SMART BOARD'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  audioFX.playClick();
                  onTogglePresentation();
                }}
                title={isPresentationMode ? 'Exit Presentation Mode' : '16:9 Presentation Mode'}
                className="p-2 sm:px-3 sm:py-2 rounded-lg border transition flex items-center gap-1.5 text-xs font-semibold cursor-pointer nexora-keep-on-main"
                style={{
                  backgroundColor: isPresentationMode ? 'var(--nexora-accent)' : 'var(--nexora-main)',
                  borderColor: 'var(--nexora-border-strong)',
                  color: isPresentationMode ? 'var(--nexora-on-accent)' : 'var(--nexora-on-main)',
                }}
              >
                {isPresentationMode ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
                <span className="hidden md:inline font-hud">
                  {isPresentationMode ? 'EXIT HUD' : 'PRESENT 16:9'}
                </span>
              </button>
            </div>

            {/* Mobile (<md) More Menu for Secondary Controls — keeps every feature accessible with zero horizontal scroll */}
            <div ref={moreMenuRef} className="relative md:hidden">
              <button
                type="button"
                onClick={() => {
                  audioFX.playClick();
                  setIsMoreOpen((v) => !v);
                }}
                className="p-1.5 rounded-lg border transition cursor-pointer min-w-[36px] min-h-[36px] flex items-center justify-center"
                style={{
                  backgroundColor: isMoreOpen ? 'var(--nexora-main)' : 'var(--nexora-surface-elevated)',
                  borderColor: isMoreOpen ? 'var(--nexora-accent)' : 'var(--nexora-border)',
                  color: isMoreOpen ? 'var(--nexora-on-main)' : 'var(--nexora-text-primary)',
                }}
                aria-label="More header controls"
                aria-expanded={isMoreOpen}
              >
                <MoreVertical className="w-4 h-4" />
              </button>

              {isMoreOpen && (
                <div
                  className="absolute right-0 top-full mt-2 w-56 max-w-[calc(100vw-1rem)] rounded-xl border shadow-2xl p-2 space-y-1 z-50 backdrop-blur-xl"
                  style={{
                    backgroundColor: 'var(--nexora-surface, #111315)',
                    borderColor: 'var(--nexora-border-strong)',
                    color: 'var(--nexora-text-primary)',
                  }}
                >
                  <button
                    type="button"
                    onClick={() => {
                      audioFX.playClick();
                      setIsMoreOpen(false);
                      onOpenDiagnostics();
                    }}
                    className="w-full px-3 py-2 rounded-lg text-left text-xs font-hud font-semibold flex items-center gap-2.5 hover:bg-white/5 cursor-pointer"
                  >
                    <ShieldAlert className="w-4 h-4" style={{ color: 'var(--nexora-secondary)' }} />
                    <span>Run Verification Tests</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      audioFX.playClick();
                      setIsMoreOpen(false);
                      onOpenBackup();
                    }}
                    className="w-full px-3 py-2 rounded-lg text-left text-xs font-hud font-semibold flex items-center gap-2.5 hover:bg-white/5 cursor-pointer"
                  >
                    <Database className="w-4 h-4" style={{ color: 'var(--nexora-accent)' }} />
                    <span>Backup &amp; Restore</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      audioFX.playClick();
                      setIsMoreOpen(false);
                      toggleSmartBoardMode();
                    }}
                    className="w-full px-3 py-2 rounded-lg text-left text-xs font-hud font-semibold flex items-center gap-2.5 hover:bg-white/5 cursor-pointer"
                  >
                    {isOrbitalActive ? (
                      <Smartphone className="w-4 h-4" style={{ color: 'var(--nexora-accent)' }} />
                    ) : (
                      <Monitor className="w-4 h-4" style={{ color: 'var(--nexora-secondary)' }} />
                    )}
                    <span>{isOrbitalActive ? 'Switch to Mobile Mode' : 'Smart Board Mode'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      audioFX.playClick();
                      setIsMoreOpen(false);
                      onTogglePresentation();
                    }}
                    className="w-full px-3 py-2 rounded-lg text-left text-xs font-hud font-semibold flex items-center gap-2.5 hover:bg-white/5 cursor-pointer"
                  >
                    {isPresentationMode ? (
                      <Minimize2 className="w-4 h-4" style={{ color: 'var(--nexora-accent)' }} />
                    ) : (
                      <Maximize2 className="w-4 h-4" style={{ color: 'var(--nexora-accent)' }} />
                    )}
                    <span>{isPresentationMode ? 'Exit HUD Mode' : 'Present 16:9'}</span>
                  </button>

                  <div className="pt-1 border-t flex items-center justify-between px-2 py-1" style={{ borderColor: 'var(--nexora-border)' }}>
                    <span className="text-[11px] font-mono-code" style={{ color: 'var(--nexora-text-muted)' }}>
                      App / APK
                    </span>
                    <PWAInstallButton />
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </header>
  );
};
