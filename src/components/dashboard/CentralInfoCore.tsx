import React, { useState, useEffect } from 'react';
import { Clock, ArrowRight, Sparkles } from 'lucide-react';
import { storage } from '../../services/storage';
import { getActiveTimetableMetadata } from '../../data/initialTimetable';
import {
  getCurrentAndNextPeriod,
  getTodayDayOfWeek,
  getLiveWeekday,
  isSunday,
  formatTime12h,
} from '../../utils/timetableHelper';
import { audioFX } from '../../services/audio';

interface CentralInfoCoreProps {
  isDeployed: boolean;
  isActivating: boolean;
  isReady?: boolean;
  onActivate: () => void;
  onOpenNormalDashboard?: () => void;
  onViewTimetable: () => void;
  diameter?: number;
}

export const CentralInfoCore: React.FC<CentralInfoCoreProps> = ({
  isDeployed,
  isActivating,
  isReady = false,
  onActivate,
  onOpenNormalDashboard,
  onViewTimetable,
  diameter,
}) => {
  const [liveDate, setLiveDate] = useState<Date>(new Date());
  const [currentTimeMinutes, setCurrentTimeMinutes] = useState<number>(() => {
    const now = new Date();
    return now.getHours() * 60 + now.getMinutes();
  });

  useEffect(() => {
    const update = () => {
      const now = new Date();
      setLiveDate(now);
      setCurrentTimeMinutes(now.getHours() * 60 + now.getMinutes());
    };
    const interval = setInterval(update, 1000);
    const handleVis = () => {
      if (!document.hidden) update();
    };
    document.addEventListener('visibilitychange', handleVis);
    window.addEventListener('focus', update);
    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', handleVis);
      window.removeEventListener('focus', update);
    };
  }, []);

  const timetable = storage.getTimetable();
  const timetableMeta = getActiveTimetableMetadata();
  const liveWeekday = getLiveWeekday(liveDate);
  const isSundayToday = isSunday(liveDate);
  const todayDay = isSundayToday ? null : getTodayDayOfWeek(liveDate);
  const todayPeriods = todayDay && timetable[todayDay] ? timetable[todayDay] : [];
  const { current: activePeriod } = isSundayToday
    ? { current: null }
    : getCurrentAndNextPeriod(todayPeriods, currentTimeMinutes);

  const localTimeStr = liveDate.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  });

  const localDateStr = liveDate.toLocaleDateString([], {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });

  const handleCoreClick = () => {
    if (isActivating) return;
    if (!isDeployed) {
      audioFX.playClick();
      onActivate();
      return;
    }
    if (isReady && onOpenNormalDashboard) {
      audioFX.playClick();
      onOpenNormalDashboard();
    }
  };

  const handleTimetableClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    audioFX.playClick();
    onViewTimetable();
  };

  const resolvedDiameter = diameter ?? (isDeployed ? 320 : 440);
  const isCompactCore = resolvedDiameter <= 315;
  const isClickableCore = !isDeployed || Boolean(isReady && onOpenNormalDashboard);

  return (
    <div
      data-testid="nexora-central-core"
      onClick={handleCoreClick}
      style={{
        width: `${resolvedDiameter}px`,
        height: `${resolvedDiameter}px`,
      }}
      className={`relative z-10 flex items-center justify-center transition-[width,height,transform] duration-700 ease-out select-none shrink-0 ${
        isClickableCore ? 'cursor-pointer hover:scale-[1.015]' : 'cursor-default'
      }`}
      title={
        !isDeployed
          ? 'Click to Deploy NEXORA Orbital Command Center'
          : isReady && onOpenNormalDashboard
          ? 'Click Central Core to Open Normal Dashboard View'
          : undefined
      }
    >
      {/* Clean Architectural Concentric Rings (no idle spin) */}
      <div
        className="absolute inset-[-12px] rounded-full border pointer-events-none"
        style={{ borderColor: 'color-mix(in srgb, var(--nexora-secondary) 24%, transparent)' }}
      />
      <div
        className="absolute inset-[-5px] rounded-full border pointer-events-none"
        style={{
          borderColor: 'color-mix(in srgb, var(--nexora-accent) 42%, transparent)',
          boxShadow: '0 0 28px color-mix(in srgb, var(--nexora-main) 32%, transparent)',
        }}
      />

      {/* Energy Pulse Wave on Activation */}
      {isActivating && (
        <div
          className="absolute inset-[-32px] rounded-full border-2 animate-ping pointer-events-none duration-700"
          style={{ borderColor: 'var(--nexora-accent)' }}
        />
      )}

      {/* Main Circular Disc Container with safe inner padding (px-[13%]) so text never touches circle curvature */}
      <div
        style={{
          background:
            'linear-gradient(180deg, color-mix(in srgb, var(--nexora-surface-elevated) 96%, transparent) 0%, color-mix(in srgb, var(--nexora-surface) 97%, transparent) 55%, color-mix(in srgb, var(--nexora-bg) 99%, transparent) 100%)',
          borderColor: 'color-mix(in srgb, var(--nexora-accent) 62%, transparent)',
          boxShadow:
            '0 18px 45px rgba(0,0,0,0.65), inset 0 0 26px color-mix(in srgb, var(--nexora-main) 24%, transparent)',
        }}
        className={`relative w-full h-full rounded-full border-2 backdrop-blur-xl flex flex-col items-center justify-center text-center overflow-hidden ${
          isCompactCore ? 'px-[12%] py-[10%] gap-1' : 'px-[13%] py-[11%] gap-1.5'
        }`}
      >
        {/* Subtle inner ambient tone */}
        <div
          className="absolute inset-6 rounded-full pointer-events-none"
          style={{ background: 'color-mix(in srgb, var(--nexora-main) 14%, transparent)' }}
        />

        {/* 1. Header Identity */}
        <div className="relative z-10 flex flex-col items-center shrink-0 max-w-full">
          <div
            className="px-2.5 py-0.5 rounded-full border font-mono-code text-[9px] sm:text-[10px] font-bold uppercase tracking-wider truncate max-w-full"
            style={{
              backgroundColor: 'color-mix(in srgb, var(--nexora-main-deep) 88%, transparent)',
              borderColor: 'color-mix(in srgb, var(--nexora-accent) 48%, transparent)',
              color: 'var(--nexora-on-main)',
            }}
          >
            NEXORA COMMAND CENTER
          </div>
          <span
            className="text-[8.5px] sm:text-[9.5px] font-mono-code uppercase tracking-widest mt-0.5 truncate max-w-full"
            style={{ color: 'var(--nexora-text-muted)' }}
          >
            THE ABHINAV SCHOOL
          </span>
        </div>

        {/* 2. Title */}
        <h2
          className={`relative z-10 font-hud font-black tracking-wide uppercase leading-tight shrink-0 max-w-full ${
            isCompactCore ? 'text-xs sm:text-base' : 'text-base sm:text-xl'
          }`}
          style={{ color: 'var(--nexora-text-primary)' }}
        >
          CLASS 11<span style={{ color: 'var(--nexora-accent)' }}>TH</span> SMART BOARD OS
        </h2>

        {/* 3. Live Clock */}
        <div
          className="relative z-10 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border shrink-0 max-w-full"
          style={{
            backgroundColor: 'color-mix(in srgb, var(--nexora-bg) 85%, transparent)',
            borderColor: 'color-mix(in srgb, var(--nexora-secondary) 38%, transparent)',
            color: 'var(--nexora-accent)',
          }}
        >
          <Clock className="w-3 h-3 shrink-0" style={{ color: 'var(--nexora-secondary)' }} />
          <span
            className="font-mono-code font-bold text-[10.5px] sm:text-xs tracking-wider whitespace-nowrap"
            style={{ color: 'var(--nexora-text-primary)' }}
          >
            {localTimeStr}
          </span>
          <span
            className="text-[8px] font-mono-code font-extrabold px-1 rounded border"
            style={{
              backgroundColor: 'var(--nexora-main-deep)',
              borderColor: 'color-mix(in srgb, var(--nexora-secondary) 38%, transparent)',
              color: 'var(--nexora-on-main)',
            }}
          >
            LIVE
          </span>
          {!isCompactCore && (
            <span
              className="text-[9px] font-mono-code hidden sm:inline whitespace-nowrap"
              style={{ color: 'var(--nexora-text-muted)' }}
            >
              {localDateStr}
            </span>
          )}
        </div>

        {/* 4. Class In-Charge & Streams (ONLY Hub Core Instance) */}
        <div className="relative z-10 max-w-full shrink-0">
          <div
            className={`${isCompactCore ? 'text-[10px]' : 'text-xs'} font-sans truncate`}
            style={{ color: 'var(--nexora-text-secondary)' }}
          >
            <span>Class In-Charge: </span>
            <span className="font-semibold" style={{ color: 'var(--nexora-accent)' }}>
              Diksha Mam
            </span>
          </div>
          {!isCompactCore && (
            <p
              className="text-[10px] font-sans leading-snug line-clamp-2 mt-0.5"
              style={{ color: 'var(--nexora-text-muted)' }}
            >
              Smart hub for PCM, PCB, Humanities &amp; Commerce streams.
            </p>
          )}
        </div>

        {/* 5. Today's Schedule */}
        <div
          className="relative z-10 w-full px-2.5 py-1.5 rounded-xl border shrink-0"
          style={{
            backgroundColor: 'color-mix(in srgb, var(--nexora-bg) 78%, transparent)',
            borderColor: 'color-mix(in srgb, var(--nexora-secondary) 28%, transparent)',
          }}
        >
          <div className="flex items-center justify-center gap-1 text-[9px] sm:text-[10px] font-mono-code truncate">
            <span
              className="w-1.5 h-1.5 rounded-full shrink-0"
              style={{ backgroundColor: 'var(--nexora-secondary)' }}
            />
            <span
              className="font-bold uppercase tracking-wider truncate"
              style={{ color: 'var(--nexora-secondary-light)' }}
            >
              {liveWeekday.toUpperCase()}
            </span>
            <span className="truncate" style={{ color: 'var(--nexora-text-muted)' }}>
              • {isSundayToday ? 'OFF DAY' : timetableMeta.hoursLabel}
            </span>
          </div>

          <div
            className="text-[9.5px] sm:text-[11px] truncate font-sans mt-0.5"
            style={{ color: 'var(--nexora-text-secondary)' }}
          >
            {isSundayToday ? (
              <span style={{ color: 'var(--nexora-accent)' }}>Sunday — Campus Closed</span>
            ) : activePeriod ? (
              <span className="font-semibold" style={{ color: 'var(--nexora-text-primary)' }}>
                {activePeriod.title} ({formatTime12h(activePeriod.startTime)} – {formatTime12h(activePeriod.endTime)})
              </span>
            ) : (
              <span style={{ color: 'var(--nexora-text-muted)' }}>Ready for next class session</span>
            )}
          </div>
        </div>

        {/* 6. View Full Timetable Action */}
        <button
          onClick={handleTimetableClick}
          style={{
            backgroundColor: 'var(--nexora-main-deep)',
            borderColor: 'color-mix(in srgb, var(--nexora-accent) 52%, transparent)',
            color: 'var(--nexora-on-main)',
          }}
          className="relative z-10 px-3 py-1 rounded-full border text-[10px] sm:text-[11px] font-hud font-bold tracking-wider transition hover:brightness-110 flex items-center gap-1 cursor-pointer shrink-0"
        >
          <span>VIEW TIMETABLE</span>
          <ArrowRight className="w-3 h-3" />
        </button>

        {/* Activation / Mode-Switch Prompt */}
        {!isDeployed ? (
          <div
            className="relative z-10 mt-0.5 flex items-center gap-1 text-[9px] sm:text-[10px] font-mono-code"
            style={{ color: 'var(--nexora-accent)' }}
          >
            <Sparkles className="w-3 h-3 shrink-0" />
            <span>CLICK CORE TO DEPLOY HUB</span>
          </div>
        ) : isReady && onOpenNormalDashboard ? (
          <div
            className="relative z-10 mt-0.5 flex items-center gap-1 text-[8.5px] sm:text-[9.5px] font-mono-code opacity-85"
            style={{ color: 'var(--nexora-secondary-light)' }}
          >
            <Sparkles className="w-2.5 h-2.5 shrink-0" />
            <span>CLICK CORE FOR DASHBOARD</span>
          </div>
        ) : null}
      </div>
    </div>
  );
};
