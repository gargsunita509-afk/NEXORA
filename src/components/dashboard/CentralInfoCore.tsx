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
  onActivate: () => void;
  onViewTimetable: () => void;
  diameter?: number;
}

export const CentralInfoCore: React.FC<CentralInfoCoreProps> = ({
  isDeployed,
  isActivating,
  onActivate,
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
    if (!isDeployed && !isActivating) {
      audioFX.playClick();
      onActivate();
    }
  };

  const handleTimetableClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    audioFX.playClick();
    onViewTimetable();
  };

  const resolvedDiameter = diameter ?? (isDeployed ? 320 : 440);
  const isCompactCore = resolvedDiameter <= 315;

  return (
    <div
      onClick={handleCoreClick}
      style={{
        width: `${resolvedDiameter}px`,
        height: `${resolvedDiameter}px`,
      }}
      className={`relative z-10 flex items-center justify-center transition-[width,height,transform] duration-700 ease-out select-none shrink-0 ${
        !isDeployed ? 'cursor-pointer hover:scale-[1.015]' : 'cursor-default'
      }`}
      title={!isDeployed ? 'Click to Deploy NEXORA Orbital Command Center' : undefined}
    >
      {/* Clean Architectural Concentric Rings (no idle spin) */}
      <div className="absolute inset-[-12px] rounded-full border border-[#789c80]/20 pointer-events-none" />
      <div className="absolute inset-[-5px] rounded-full border border-[#c9a24d]/35 pointer-events-none shadow-[0_0_28px_rgba(31,79,57,0.3)]" />

      {/* Energy Pulse Wave on Activation */}
      {isActivating && (
        <div className="absolute inset-[-32px] rounded-full border-2 border-[#c9a24d] animate-ping pointer-events-none duration-700" />
      )}

      {/* Main Circular Disc Container with safe inner padding (px-[13%]) so text never touches circle curvature */}
      <div
        className={`relative w-full h-full rounded-full bg-gradient-to-b from-[#161b19]/95 via-[#0f1312]/96 to-[#070908]/98 border-2 border-[#c9a24d]/60 shadow-[0_18px_45px_rgba(0,0,0,0.75),inset_0_0_26px_rgba(45,106,79,0.22)] backdrop-blur-xl flex flex-col items-center justify-center text-center overflow-hidden ${
          isCompactCore ? 'px-[13%] py-[11%] gap-1' : 'px-[13%] py-[11%] gap-1.5'
        }`}
      >
        {/* Subtle inner ambient tone */}
        <div className="absolute inset-6 rounded-full bg-[#1f4f39]/15 pointer-events-none" />

        {/* 1. Header Identity */}
        <div className="relative z-10 flex flex-col items-center shrink-0 max-w-full">
          <div className="px-2.5 py-0.5 rounded-full bg-[#153929]/85 border border-[#789c80]/40 text-[#e0be6f] font-mono-code text-[9px] sm:text-[10px] font-bold uppercase tracking-wider truncate max-w-full">
            NEXORA COMMAND CENTER
          </div>
          <span className="text-[8.5px] sm:text-[9.5px] font-mono-code text-[#9c968a] uppercase tracking-widest mt-0.5 truncate max-w-full">
            THE ABHINAV SCHOOL
          </span>
        </div>

        {/* 2. Title */}
        <h2
          className={`relative z-10 font-hud font-black text-[#f3efe6] tracking-wide uppercase leading-tight shrink-0 ${
            isCompactCore ? 'text-sm sm:text-base' : 'text-lg sm:text-xl'
          }`}
        >
          CLASS 11<span className="text-[#c9a24d]">TH</span> SMART BOARD OS
        </h2>

        {/* 3. Live Clock */}
        <div className="relative z-10 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#050507]/85 border border-[#789c80]/35 text-[#e0be6f] shrink-0 max-w-full">
          <Clock className="w-3 h-3 text-[#789c80] shrink-0" />
          <span className="font-mono-code font-bold text-[11px] sm:text-xs text-[#f3efe6] tracking-wider whitespace-nowrap">
            {localTimeStr}
          </span>
          <span className="text-[8.5px] font-mono-code text-[#b6cfb9] font-extrabold px-1 rounded bg-[#153929] border border-[#789c80]/35">
            LIVE
          </span>
          {!isCompactCore && (
            <span className="text-[9px] font-mono-code text-[#9c968a] hidden sm:inline whitespace-nowrap">
              {localDateStr}
            </span>
          )}
        </div>

        {/* 4. Class In-Charge & Streams */}
        <div className="relative z-10 max-w-full shrink-0">
          <div className={`${isCompactCore ? 'text-[10.5px]' : 'text-xs'} text-[#e2dcd0] font-sans truncate`}>
            <span>Class In-Charge: </span>
            <span className="font-semibold text-[#c9a24d]">Diksha Mam</span>
          </div>
          {!isCompactCore && (
            <p className="text-[10px] text-[#9c968a] font-sans leading-snug line-clamp-2 mt-0.5">
              Smart hub for PCM, PCB, Humanities &amp; Commerce streams.
            </p>
          )}
        </div>

        {/* 5. Today's Schedule */}
        <div className="relative z-10 w-full px-2.5 py-1.5 rounded-xl bg-[#050507]/75 border border-[#789c80]/25 shrink-0">
          <div className="flex items-center justify-center gap-1 text-[9px] sm:text-[10px] font-mono-code truncate">
            <span className="w-1.5 h-1.5 rounded-full bg-[#789c80] shrink-0" />
            <span className="text-[#b6cfb9] font-bold uppercase tracking-wider truncate">
              {liveWeekday.toUpperCase()}
            </span>
            <span className="text-[#9c968a] truncate">
              • {isSundayToday ? 'OFF DAY' : timetableMeta.hoursLabel}
            </span>
          </div>

          <div className="text-[9.5px] sm:text-[11px] text-[#e2dcd0] truncate font-sans mt-0.5">
            {isSundayToday ? (
              <span className="text-[#e0be6f]">Sunday — Campus Closed</span>
            ) : activePeriod ? (
              <span className="font-semibold text-[#f3efe6]">
                {activePeriod.title} ({formatTime12h(activePeriod.startTime)} – {formatTime12h(activePeriod.endTime)})
              </span>
            ) : (
              <span className="text-[#9c968a]">Ready for next class session</span>
            )}
          </div>
        </div>

        {/* 6. View Full Timetable Action */}
        <button
          onClick={handleTimetableClick}
          className="relative z-10 px-3 py-1 rounded-full bg-[#153929]/90 hover:bg-[#1f4f39] border border-[#c9a24d]/50 text-[#e0be6f] hover:text-[#f3efe6] text-[10px] sm:text-[11px] font-hud font-bold tracking-wider transition flex items-center gap-1 cursor-pointer shrink-0"
        >
          <span>VIEW TIMETABLE</span>
          <ArrowRight className="w-3 h-3" />
        </button>

        {/* Activation Prompt before deployment */}
        {!isDeployed && (
          <div className="relative z-10 mt-0.5 flex items-center gap-1 text-[9px] sm:text-[10px] font-mono-code text-[#c9a24d]">
            <Sparkles className="w-3 h-3 text-[#e0be6f] shrink-0" />
            <span>CLICK CORE TO DEPLOY HUB</span>
          </div>
        )}
      </div>
    </div>
  );
};
