import React, { useState, useEffect } from 'react';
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
    <header className="relative z-30 border-b border-[#789c80]/25 bg-[#0b0d0e]/90 backdrop-blur-md px-3 sm:px-6 py-2.5 transition-all">
      {/* Top subtle Sage & Warm Gold accent line */}
      <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-transparent via-[#c9a24d] to-transparent opacity-70" />

      <div className="flex items-center justify-between gap-3">
        {/* Left: NEXORA Logo + School Identity */}
        <div className="flex items-center gap-3">
          <button
            onClick={() => {
              audioFX.playClick();
              onToggleMobileMenu();
            }}
            className="md:hidden p-2 rounded-lg bg-[#171a1c] border border-[#789c80]/30 text-[#c9a24d] hover:text-[#f3efe6] transition cursor-pointer"
            aria-label="Toggle navigation menu"
          >
            <Layers className="w-5 h-5" />
          </button>

          <div id="nexora-header-brand" className="flex items-center gap-2.5">
            <NexoraLogo size={38} glow={true} />
            <div>
              <div className="flex items-center gap-1.5">
                <span className="font-hud font-extrabold text-base sm:text-lg tracking-[0.16em] text-[#f3efe6]">
                  NEXORA
                </span>
                <span className="text-[10px] sm:text-xs font-semibold tracking-[0.15em] text-[#789c80] uppercase font-mono-code hidden sm:inline">
                  • THE ABHINAV SCHOOL
                </span>
              </div>
              <div className="flex items-center gap-1.5 text-xs">
                <span className="font-hud font-bold text-[#c9a24d]">
                  CLASS 11<span className="text-[#e0be6f]">TH</span>
                </span>
                <span className="text-[#9c968a] text-[11px] hidden xs:inline">
                  • Class In-Charge:
                </span>
                <span className="font-semibold text-[#b6cfb9] text-[11px] hidden xs:inline">
                  Diksha Mam
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Center / Right: Live Clock & Quick Controls */}
        <div className="flex items-center gap-2 sm:gap-3">
          <div className="flex items-center gap-2 sm:gap-3 px-2.5 sm:px-4 py-1.5 rounded-lg bg-[#111315] border border-[#789c80]/25 shadow-inner">
            <div className="text-right">
              <div className="flex items-center justify-end gap-1.5 text-xs sm:text-sm font-semibold font-mono-code text-[#e0be6f] tracking-wider">
                <Clock className="w-3.5 h-3.5 text-[#789c80]" />
                <button
                  onClick={() => setIs24Hour(!is24Hour)}
                  title="Click to toggle 12h / 24h format"
                  className="hover:text-[#f3efe6] transition cursor-pointer"
                >
                  {formattedTime}
                </button>
              </div>
              <div className="hidden sm:flex items-center justify-end gap-1 text-[10px] text-[#9c968a] font-mono-code">
                <Calendar className="w-3 h-3 text-[#789c80]" />
                <span>{formattedDate}</span>
                <span className="text-[#789c80] font-bold ml-1">IST</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1 sm:gap-2">
            {/* Background Studio Button */}
            {onOpenBackgroundStudio && (
              <button
                onClick={() => {
                  audioFX.playClick();
                  onOpenBackgroundStudio();
                }}
                title="Custom Background Studio"
                className="p-2 rounded-lg bg-[#171a1c] border border-[#c9a24d]/35 text-[#e0be6f] hover:bg-[#153929]/60 hover:text-[#f3efe6] transition flex items-center gap-1.5 cursor-pointer"
                aria-label="Background Settings"
              >
                <Palette className="w-4 h-4" />
                <span className="hidden xl:inline text-xs font-mono-code font-medium">Background</span>
              </button>
            )}

            {/* Audio Toggle */}
            <button
              onClick={handleMuteToggle}
              title={isMuted ? 'Unmute Sound Effects' : 'Mute Sound Effects'}
              className={`p-2 rounded-lg border transition cursor-pointer ${
                isMuted
                  ? 'bg-[#111315] border-[#2c3339] text-[#9c968a] hover:text-[#f3efe6]'
                  : 'bg-[#153929]/70 border-[#789c80]/35 text-[#b6cfb9] hover:bg-[#1f4f39]'
              }`}
              aria-label={isMuted ? 'Unmute audio' : 'Mute audio'}
            >
              {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>

            {/* Diagnostics Runner */}
            <button
              onClick={() => {
                audioFX.playClick();
                onOpenDiagnostics();
              }}
              title="Run Verification Tests"
              className="p-2 rounded-lg bg-[#171a1c] border border-[#789c80]/30 text-[#789c80] hover:text-[#f3efe6] hover:bg-[#153929]/60 transition flex items-center gap-1.5 cursor-pointer"
              aria-label="System Diagnostics"
            >
              <ShieldAlert className="w-4 h-4 text-[#789c80]" />
              <span className="hidden xl:inline text-xs font-mono-code font-medium">Verify</span>
            </button>

            {/* Backup & Restore */}
            <button
              onClick={() => {
                audioFX.playClick();
                onOpenBackup();
              }}
              title="Backup / Restore Class Data"
              className="p-2 rounded-lg bg-[#171a1c] border border-[#789c80]/30 text-[#c9c2b6] hover:text-[#f3efe6] hover:bg-[#153929]/60 transition flex items-center gap-1.5 cursor-pointer"
              aria-label="Backup and Restore"
            >
              <Database className="w-4 h-4" />
              <span className="hidden xl:inline text-xs font-mono-code font-medium">Backup</span>
            </button>

            <PWAInstallButton />

            {/* Smart Board / Mobile Mode Toggle */}
            <button
              onClick={() => {
                audioFX.playClick();
                toggleSmartBoardMode();
              }}
              title={
                isOrbitalActive
                  ? 'Switch to Mobile Dashboard'
                  : 'Activate Smart Board Orbital View'
              }
              className={`p-2 sm:px-2.5 sm:py-2 rounded-lg border transition flex items-center gap-1.5 text-xs font-semibold cursor-pointer ${
                isOrbitalActive
                  ? 'bg-[#153929]/80 border-[#c9a24d]/50 text-[#e0be6f]'
                  : 'bg-[#171a1c] border-[#789c80]/35 text-[#b6cfb9] hover:bg-[#153929]/60'
              }`}
            >
              {isOrbitalActive ? (
                <Smartphone className="w-4 h-4 text-[#e0be6f]" />
              ) : (
                <Monitor className="w-4 h-4 text-[#789c80]" />
              )}
              <span className="hidden lg:inline font-hud">
                {isOrbitalActive ? 'MOBILE' : 'SMART BOARD'}
              </span>
            </button>

            {/* 16:9 Presentation Mode */}
            <button
              onClick={() => {
                audioFX.playClick();
                onTogglePresentation();
              }}
              title={isPresentationMode ? 'Exit Presentation Mode' : '16:9 Presentation Mode'}
              className={`p-2 sm:px-3 sm:py-2 rounded-lg border transition flex items-center gap-1.5 text-xs font-semibold cursor-pointer ${
                isPresentationMode
                  ? 'bg-[#c9a24d]/20 border-[#c9a24d] text-[#e0be6f]'
                  : 'bg-gradient-to-r from-[#153929] to-[#1f4f39] border-[#789c80]/40 text-[#f3efe6] hover:border-[#c9a24d]/60'
              }`}
            >
              {isPresentationMode ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
              <span className="hidden md:inline font-hud">
                {isPresentationMode ? 'EXIT HUD' : 'PRESENT 16:9'}
              </span>
            </button>
          </div>
        </div>
      </div>
    </header>
  );
};
