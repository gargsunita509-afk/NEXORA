import React, { useState, useEffect } from 'react';
import {
  CalendarDays,
  Youtube,
  PenTool,
  BookOpen,
  StickyNote,
  Timer,
  Trophy,
  Gamepad2,
  Bot,
  Users,
  Calculator,
  ArrowRight,
  Clock,
  Sparkles,
  ShieldCheck,
  Lock,
} from 'lucide-react';
import { NavModule, StaffUser, Student, StreamType } from '../../types';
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
import { QuickNotesFAB } from '../QuickNotesFAB';
import { StudentProfileModal } from '../StudentProfileModal';
import { useDeviceMode } from '../../hooks/useDeviceMode';
import { OrbitalCommandCenter } from '../dashboard/OrbitalCommandCenter';

interface DashboardModuleProps {
  onNavigate: (module: NavModule) => void;
  staffUser?: StaffUser | null;
  onOpenStaffPortal?: () => void;
  onOpenDiagnostics?: () => void;
  onToggleSidebar?: () => void;
  onOpenBackgroundStudio?: () => void;
}

const STREAM_COLORS: Record<StreamType, { border: string; bg: string; badge: string; text: string }> = {
  PCM: {
    border: 'border-[#789c80]/35 hover:border-[#c9a24d]',
    bg: 'bg-[#111315]/85 hover:bg-[#153929]/45',
    badge: 'bg-[#1f4f39]/60 text-[#b6cfb9] border-[#789c80]/40',
    text: 'text-[#f3efe6]',
  },
  PCB: {
    border: 'border-[#2d6a4f]/45 hover:border-[#c9a24d]',
    bg: 'bg-[#111315]/85 hover:bg-[#153929]/55',
    badge: 'bg-[#153929]/80 text-[#9ab8a0] border-[#2d6a4f]/50',
    text: 'text-[#f3efe6]',
  },
  HUMANITIES: {
    border: 'border-[#c9a24d]/35 hover:border-[#e0be6f]',
    bg: 'bg-[#111315]/85 hover:bg-[#1f1c15]/60',
    badge: 'bg-[#c9a24d]/15 text-[#e0be6f] border-[#c9a24d]/40',
    text: 'text-[#f3efe6]',
  },
  COMMERCE: {
    border: 'border-[#9c968a]/35 hover:border-[#c9a24d]',
    bg: 'bg-[#111315]/85 hover:bg-[#1a1d1f]/80',
    badge: 'bg-[#2c3339]/70 text-[#e2dcd0] border-[#9c968a]/40',
    text: 'text-[#f3efe6]',
  },
};

export const ALL_MODULE_CARDS: {
  id: NavModule;
  title: string;
  subtitle: string;
  badge?: string;
  icon: React.ElementType;
  gradient: string;
  accent: string;
  staffOnly?: boolean;
}[] = [
  {
    id: 'timetable',
    title: 'Class Timetable',
    subtitle: 'Monday-Saturday Winter & Summer schedule with stream allocation & live tracking',
    badge: 'Live Status',
    icon: CalendarDays,
    gradient: 'from-[#161e1a]/90 via-[#111315]/90 to-[#0b0d0e]/95',
    accent: 'border-[#789c80]/30 group-hover:border-[#c9a24d]',
  },
  {
    id: 'notes',
    title: 'Digital Sketchboard',
    subtitle: 'Interactive whiteboard with Cartesian axes, pens, shapes & PNG export',
    badge: 'Multi-Board',
    icon: PenTool,
    gradient: 'from-[#171a1c]/90 via-[#111315]/90 to-[#0b0d0e]/95',
    accent: 'border-[#789c80]/30 group-hover:border-[#c9a24d]',
  },
  {
    id: 'calculator',
    title: 'Scientific Calculator',
    subtitle: 'Trigonometric, logarithmic & algebraic computing suite with live history',
    badge: 'Precision Mode',
    icon: Calculator,
    gradient: 'from-[#15241c]/90 via-[#111315]/90 to-[#0b0d0e]/95',
    accent: 'border-[#2d6a4f]/40 group-hover:border-[#c9a24d]',
  },
  {
    id: 'quiz',
    title: 'Quiz Arena & Papers',
    subtitle: 'CBSE assessment bank with instant feedback, live leaderboard & PDF exports',
    badge: 'Official CBSE',
    icon: Trophy,
    gradient: 'from-[#1d1a14]/90 via-[#111315]/90 to-[#0b0d0e]/95',
    accent: 'border-[#c9a24d]/35 group-hover:border-[#e0be6f]',
  },
  {
    id: 'gemini',
    title: 'NEXSOLVE',
    subtitle: 'Academic intelligence for doubt solving, NCERT concept clarity & exam tips',
    badge: 'AI Copilot',
    icon: Bot,
    gradient: 'from-[#15261e]/90 via-[#111315]/90 to-[#0b0d0e]/95',
    accent: 'border-[#789c80]/35 group-hover:border-[#c9a24d]',
  },
  {
    id: 'games',
    title: 'Retro Arcade Lounge',
    subtitle: 'Classic retro breakout, arcade snake & speed reaction training games',
    badge: 'Mind Refresh',
    icon: Gamepad2,
    gradient: 'from-[#1a1817]/90 via-[#111315]/90 to-[#0b0d0e]/95',
    accent: 'border-[#789c80]/30 group-hover:border-[#c9a24d]',
  },
  {
    id: 'timer',
    title: 'Study Focus Timer',
    subtitle: 'Pomodoro timer, exam countdowns & interval stopwatch for focused revision',
    badge: 'Focus Track',
    icon: Timer,
    gradient: 'from-[#171c19]/90 via-[#111315]/90 to-[#0b0d0e]/95',
    accent: 'border-[#789c80]/30 group-hover:border-[#c9a24d]',
  },
  {
    id: 'youtube',
    title: 'YouTube Gateway',
    subtitle: 'Direct launcher and validated Class 11 video lectures & playlists',
    badge: 'Direct Launch',
    icon: Youtube,
    gradient: 'from-[#1c1716]/90 via-[#111315]/90 to-[#0b0d0e]/95',
    accent: 'border-[#789c80]/30 group-hover:border-[#c9a24d]',
  },
  {
    id: 'intro',
    title: 'Class Showcase',
    subtitle: 'Interactive student roster, academic profiles & stream allocations',
    badge: '21 Students',
    icon: Users,
    gradient: 'from-[#191d19]/90 via-[#111315]/90 to-[#0b0d0e]/95',
    accent: 'border-[#c9a24d]/30 group-hover:border-[#e0be6f]',
  },
];

export const DashboardModule: React.FC<DashboardModuleProps> = ({
  onNavigate,
  staffUser,
  onOpenStaffPortal,
  onOpenDiagnostics,
  onToggleSidebar,
  onOpenBackgroundStudio,
}) => {
  const [liveDate, setLiveDate] = useState<Date>(new Date());
  const [currentTimeMinutes, setCurrentTimeMinutes] = useState<number>(() => {
    const now = new Date();
    return now.getHours() * 60 + now.getMinutes();
  });

  const [students, setStudents] = useState<Student[]>(() => storage.getStudents());
  const [selectedShowcaseStream, setSelectedShowcaseStream] = useState<StreamType | 'ALL'>('ALL');
  const [selectedStudentForProfile, setSelectedStudentForProfile] = useState<Student | null>(null);

  useEffect(() => {
    storage
      .syncStudentsWithBackend()
      .then((synced) => {
        if (Array.isArray(synced) && synced.length >= 21) {
          setStudents(synced);
        }
      })
      .catch(() => {
        setStudents(storage.getStudents());
      });
  }, []);

  const isStaffAuthorized = Boolean(
    staffUser &&
      (staffUser.role === 'teacher_in_charge' || staffUser.role === 'developer')
  );

  const timetable = storage.getTimetable();
  const timetableMeta = getActiveTimetableMetadata();
  const liveWeekday = getLiveWeekday(liveDate);
  const isSundayToday = isSunday(liveDate);
  const todayDay = isSundayToday ? null : getTodayDayOfWeek(liveDate);
  const todayPeriods = todayDay && timetable[todayDay] ? timetable[todayDay] : [];
  const { current: activePeriod } = isSundayToday
    ? { current: null }
    : getCurrentAndNextPeriod(todayPeriods, currentTimeMinutes);

  useEffect(() => {
    const update = () => {
      const now = new Date();
      setLiveDate(now);
      setCurrentTimeMinutes(now.getHours() * 60 + now.getMinutes());
    };

    const interval = setInterval(update, 1000);
    const handleVisibility = () => {
      if (!document.hidden) update();
    };

    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('focus', update);

    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('focus', update);
    };
  }, []);

  const localTimeStr = liveDate.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  });

  const localDateStr = liveDate.toLocaleDateString([], {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

  const { isOrbitalActive, setDisplayMode, requestSmartBoardMode } = useDeviceMode();

  if (isOrbitalActive) {
    return (
      <div className="relative w-full">
        <OrbitalCommandCenter
          onNavigate={onNavigate}
          staffUser={staffUser}
          onOpenStaffPortal={onOpenStaffPortal}
          onOpenDiagnostics={onOpenDiagnostics}
          onToggleSidebar={onToggleSidebar}
          onOpenBackgroundStudio={onOpenBackgroundStudio}
          onSwitchToMobile={() => setDisplayMode('mobile')}
        />
        <StudentProfileModal
          student={selectedStudentForProfile}
          isOpen={Boolean(selectedStudentForProfile)}
          onClose={() => setSelectedStudentForProfile(null)}
        />
        {isStaffAuthorized && <QuickNotesFAB onOpenFullModule={() => onNavigate('quick_notes')} />}
      </div>
    );
  }

  const MODULE_CARDS = ALL_MODULE_CARDS;

  return (
    <div className="space-y-6">
      {/* HERO COMMAND CENTER BANNER */}
      <div className="relative p-4 sm:p-8 md:p-10 rounded-2xl sm:rounded-3xl jarvis-panel-glow border border-[#c9a24d]/35 overflow-hidden">
        <div className="absolute top-0 right-0 w-80 h-80 rounded-full bg-[#1f4f39]/15 blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-1/3 w-64 h-64 rounded-full bg-[#c9a24d]/10 blur-2xl pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-5 sm:gap-6">
          <div className="space-y-2 max-w-2xl min-w-0">
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded bg-[#153929]/90 border border-[#789c80]/40 text-[#e0be6f] font-mono-code text-[11px] sm:text-xs font-bold uppercase tracking-wider">
                NEXORA COMMAND CENTER
              </span>
              <span className="text-[11px] sm:text-xs font-mono-code text-[#9c968a]">
                • THE ABHINAV SCHOOL
              </span>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center items-start gap-2.5 sm:gap-4 pt-0.5">
              <h2 className="text-xl sm:text-3xl md:text-4xl font-extrabold font-hud tracking-tight sm:tracking-wide text-[#f3efe6] min-w-0 break-words leading-snug sm:leading-tight">
                CLASS 11<span className="text-[#c9a24d]">TH</span> SMART BOARD OS
              </h2>

              <div
                className="inline-flex items-center gap-2 sm:gap-2.5 px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-xl bg-[#0b0d0e]/90 border border-[#789c80]/35 text-[#e0be6f] backdrop-blur-md shrink-0"
                title="Current Local Time & Date"
              >
                <div className="w-6 h-6 sm:w-7 sm:h-7 rounded-lg bg-[#153929]/80 border border-[#789c80]/35 flex items-center justify-center shrink-0">
                  <Clock className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-[#c9a24d]" />
                </div>
                <div className="flex flex-col">
                  <div className="flex items-baseline gap-1.5 font-mono-code text-xs sm:text-sm font-bold tracking-wider text-[#f3efe6]">
                    <span>{localTimeStr}</span>
                    <span className="text-[9px] sm:text-[10px] text-[#b6cfb9] font-bold px-1 rounded bg-[#153929] border border-[#789c80]/35">
                      LIVE
                    </span>
                  </div>
                  <div className="text-[9px] font-mono-code text-[#9c968a] leading-tight">
                    {localDateStr}
                  </div>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1 text-xs sm:text-sm md:text-base text-[#e2dcd0] font-sans pt-0.5">
              <span className="text-[#c9c2b6] font-medium">Class In-Charge:</span>
              <span className="text-sm sm:text-base md:text-lg font-semibold text-[#c9a24d] tracking-wide">
                Diksha Mam
              </span>
              <span className="text-[#9c968a] text-xs hidden sm:inline">•</span>
              <span className="text-xs sm:text-sm text-[#c9c2b6]">
                Dedicated smart command hub supporting PCM, PCB, Humanities, and Commerce streams.
              </span>
            </div>

            {/* Smart Board Mode Launcher */}
            <div className="pt-2 flex flex-wrap items-center gap-2">
              <button
                onClick={requestSmartBoardMode}
                className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-[#153929] via-[#1f4f39] to-[#255d43] border border-[#c9a24d]/45 text-[#f3efe6] hover:border-[#c9a24d] font-hud font-bold text-xs uppercase tracking-wider transition cursor-pointer"
                title="Launch NEXORA Orbital Smart Board View"
              >
                <Sparkles className="w-3.5 h-3.5 text-[#e0be6f]" />
                <span>Launch Smart Board View</span>
              </button>
            </div>
          </div>

          {/* Real-Time Lecture Status Panel */}
          <div className="shrink-0 p-4 sm:p-5 rounded-2xl bg-[#0b0d0e]/90 border border-[#789c80]/30 shadow-xl w-full md:w-auto md:max-w-xs">
            <div className="flex items-center justify-between text-xs font-mono-code mb-2">
              <span
                className={`font-bold flex items-center gap-1.5 ${
                  isSundayToday ? 'text-[#e0be6f]' : 'text-[#b6cfb9]'
                }`}
              >
                {!isSundayToday && <span className="w-2 h-2 rounded-full bg-[#789c80]" />}
                {liveWeekday.toUpperCase()} {isSundayToday ? 'STATUS' : 'SCHEDULE'}
              </span>
              <span className="text-[#9c968a]">
                {isSundayToday ? 'OFF DAY' : timetableMeta.hoursLabel}
              </span>
            </div>

            {isSundayToday ? (
              <div className="space-y-1">
                <div className="font-hud font-bold text-[#e0be6f] text-sm sm:text-base">
                  Sunday — No Regular School Timetable
                </div>
                <p className="text-xs text-[#9c968a] font-sans leading-relaxed">
                  School campus is closed on Sundays. Access the full Monday–Saturday timetable below.
                </p>
              </div>
            ) : activePeriod ? (
              <div>
                <div className="font-hud font-bold text-[#f3efe6] text-base truncate">
                  {activePeriod.title}
                </div>
                <div className="text-xs font-mono-code text-[#c9a24d] mt-0.5">
                  {formatTime12h(activePeriod.startTime)} – {formatTime12h(activePeriod.endTime)}
                </div>
              </div>
            ) : (
              <div className="text-xs text-[#9c968a] font-sans">
                No lecture currently running. Ready for next session.
              </div>
            )}

            <button
              onClick={() => {
                audioFX.playClick();
                onNavigate('timetable');
              }}
              className="w-full mt-3 py-1.5 rounded-lg bg-[#153929]/80 hover:bg-[#1f4f39] border border-[#c9a24d]/40 text-[#e0be6f] text-xs font-hud font-bold transition flex items-center justify-center gap-1 cursor-pointer"
            >
              <span>VIEW FULL TIMETABLE</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* STAFF SECURITY VAULT BANNER */}
      {isStaffAuthorized && staffUser && (
        <div className="p-4 rounded-2xl bg-gradient-to-r from-[#153929]/55 via-[#171a1c]/80 to-[#1f1c14]/65 border border-[#789c80]/35 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#1f4f39]/60 border border-[#789c80]/40 flex items-center justify-center text-[#b6cfb9] shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-sm font-bold text-[#f3efe6]">
                  Staff Security Vault Unlocked: {staffUser.displayName}
                </span>
                <span className="px-2 py-0.5 rounded bg-[#c9a24d]/15 border border-[#c9a24d]/40 text-[#e0be6f] text-[10px] font-mono">
                  {staffUser.roleLabel}
                </span>
              </div>
              <p className="text-xs text-[#c9c2b6]">
                Protected Class Diary uploads and Private Staff Quick Notes are active and synchronized across Web &amp; APK.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onNavigate('diary')}
              className="px-3.5 py-2 rounded-xl bg-[#153929]/80 hover:bg-[#1f4f39] border border-[#789c80]/40 text-[#f3efe6] text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <BookOpen className="w-3.5 h-3.5 text-[#c9a24d]" />
              Open Protected Diary
            </button>
            <button
              type="button"
              onClick={() => onNavigate('quick_notes')}
              className="px-3.5 py-2 rounded-xl bg-[#171a1c] hover:bg-[#1f2428] border border-[#c9a24d]/40 text-[#e0be6f] text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <StickyNote className="w-3.5 h-3.5" />
              Staff Quick Notes
            </button>
            {onOpenStaffPortal && (
              <button
                type="button"
                onClick={onOpenStaffPortal}
                className="px-3 py-2 rounded-xl bg-[#111315] hover:bg-[#171a1c] border border-[#2c3339] text-[#c9c2b6] text-xs font-semibold cursor-pointer"
              >
                Session / Roles
              </button>
            )}
          </div>
        </div>
      )}

      {/* CORE MODULES INTERACTIVE GRID */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-hud font-bold text-base text-[#c9a24d] uppercase tracking-wider flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[#789c80]" />
            <span>Classroom Operating Modules</span>
          </h3>
          <span className="text-xs font-mono-code text-[#9c968a]">
            {MODULE_CARDS.length} Functional Workspaces
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {MODULE_CARDS.map((card) => {
            const Icon = card.icon;
            const isLockedStaffCard = Boolean(card.staffOnly && !isStaffAuthorized);

            return (
              <div
                key={card.id}
                onClick={() => {
                  audioFX.playClick();
                  if (isLockedStaffCard) {
                    onOpenStaffPortal?.();
                  } else {
                    onNavigate(card.id);
                  }
                }}
                className={`p-5 rounded-2xl bg-gradient-to-br ${card.gradient} border ${
                  isLockedStaffCard ? 'border-[#c9a24d]/40 hover:border-[#e0be6f]' : card.accent
                } backdrop-blur-md shadow-lg cursor-pointer transition-all duration-200 group flex flex-col justify-between jarvis-panel-interactive`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <div
                      className={`w-10 h-10 rounded-xl bg-[#0b0d0e]/80 border flex items-center justify-center group-hover:scale-105 transition shrink-0 ${
                        isLockedStaffCard
                          ? 'border-[#c9a24d]/40 text-[#e0be6f]'
                          : 'border-[#789c80]/30 text-[#c9a24d]'
                      }`}
                    >
                      <Icon className="w-5 h-5" />
                    </div>

                    {card.badge && (
                      <span
                        className={`px-2 py-0.5 rounded-full border text-[10px] font-mono-code font-bold flex items-center gap-1 ${
                          isLockedStaffCard
                            ? 'bg-[#c9a24d]/15 text-[#e0be6f] border-[#c9a24d]/40'
                            : 'bg-[#153929]/70 text-[#b6cfb9] border-[#789c80]/30'
                        }`}
                      >
                        {isLockedStaffCard ? (
                          <>
                            <Lock className="w-2.5 h-2.5 text-[#c9a24d]" />
                            <span>Staff Login Required</span>
                          </>
                        ) : (
                          card.badge
                        )}
                      </span>
                    )}
                  </div>

                  <h4
                    className={`font-hud font-bold text-lg text-[#f3efe6] transition ${
                      isLockedStaffCard ? 'group-hover:text-[#e0be6f]' : 'group-hover:text-[#e0be6f]'
                    }`}
                  >
                    {card.title}
                  </h4>

                  <p className="text-xs text-[#9c968a] font-sans mt-1.5 leading-relaxed">
                    {card.subtitle}
                  </p>
                </div>

                <div
                  className={`mt-4 pt-3 border-t flex items-center justify-between text-xs font-hud font-bold ${
                    isLockedStaffCard
                      ? 'border-[#c9a24d]/20 text-[#e0be6f]'
                      : 'border-[#789c80]/20 text-[#789c80] group-hover:text-[#c9a24d]'
                  }`}
                >
                  <span>{isLockedStaffCard ? 'SIGN IN TO ACCESS' : 'LAUNCH WORKSPACE'}</span>
                  {isLockedStaffCard ? (
                    <Lock className="w-4 h-4 text-[#c9a24d] group-hover:scale-110 transition" />
                  ) : (
                    <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition" />
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* CLASS SHOWCASE — INTERACTIVE STUDENT ROSTER SECTION */}
      <div className="space-y-4 pt-4 border-t border-[#789c80]/20">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 sm:p-5 rounded-2xl jarvis-panel border border-[#789c80]/30">
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded bg-[#153929]/90 border border-[#789c80]/40 text-[#e0be6f] font-mono-code text-xs font-bold uppercase">
                CLASS SHOWCASE
              </span>
              <span className="text-xs font-mono-code text-[#9c968a]">
                CLASS 11TH ROSTER • THE ABHINAV SCHOOL
              </span>
            </div>
            <h3 className="text-lg sm:text-xl font-bold font-hud text-[#f3efe6] mt-1">
              STUDENT SHOWCASE &amp; ACADEMIC PROFILES
            </h3>
            <p className="text-xs text-[#c9c2b6] font-sans mt-0.5">
              Click any student card to view their confirmed subject list, stream and academic details.
            </p>
          </div>

          <div className="flex items-center flex-wrap gap-2">
            {/* Stream Filter */}
            <div className="flex items-center gap-1 bg-[#0b0d0e]/90 border border-[#789c80]/25 p-1 rounded-xl overflow-x-auto">
              {(['ALL', 'PCM', 'PCB', 'HUMANITIES', 'COMMERCE'] as (StreamType | 'ALL')[]).map((st) => (
                <button
                  key={st}
                  onClick={() => {
                    audioFX.playClick();
                    setSelectedShowcaseStream(st);
                  }}
                  className={`px-2.5 py-1 rounded-lg text-xs font-mono-code font-bold transition whitespace-nowrap cursor-pointer ${
                    selectedShowcaseStream === st
                      ? 'bg-[#c9a24d] text-[#050507]'
                      : 'text-[#9c968a] hover:text-[#f3efe6]'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>

            <button
              onClick={() => {
                audioFX.playClick();
                onNavigate('intro');
              }}
              className="px-3.5 py-2 rounded-xl bg-[#153929]/80 hover:bg-[#1f4f39] border border-[#c9a24d]/45 text-[#e0be6f] text-xs font-hud font-bold transition flex items-center gap-1.5 cursor-pointer shrink-0"
              title="Open full expanded Class Showcase workspace"
            >
              <span>EXPAND SHOWCASE</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* CLASS IN-CHARGE HIGHLIGHT CARD */}
        <div className="p-4 sm:p-5 rounded-2xl jarvis-panel-glow border border-[#c9a24d]/35 text-center relative overflow-hidden">
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-64 h-24 rounded-full bg-[#1f4f39]/20 blur-2xl pointer-events-none" />
          <div className="relative z-10 flex flex-col items-center justify-center">
            <span className="text-[10px] sm:text-xs font-mono-code text-[#c9a24d] uppercase tracking-[0.2em] font-semibold mb-0.5">
              CLASS IN-CHARGE
            </span>
            <h4 className="text-2xl sm:text-3xl font-hud font-black text-[#f3efe6] tracking-wider">
              Diksha Mam
            </h4>
            <p className="text-xs font-sans text-[#c9c2b6] mt-1">
              Faculty Mentor &amp; Department Coordinator • Class 11th, The Abhinav School
            </p>
          </div>
        </div>

        {/* ALL 21 STUDENTS INTERACTIVE GRID */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
          {students
            .filter((s) => selectedShowcaseStream === 'ALL' || s.stream === selectedShowcaseStream)
            .map((student) => {
              const streamStyle = STREAM_COLORS[student.stream] || STREAM_COLORS.PCM;
              return (
                <div
                  key={student.id}
                  onClick={() => {
                    audioFX.playClick();
                    setSelectedStudentForProfile(student);
                  }}
                  className={`p-4 rounded-xl border backdrop-blur-md transition-all duration-200 flex items-center justify-between gap-3 group jarvis-panel-interactive cursor-pointer select-none hover:shadow-lg ${streamStyle.border} ${streamStyle.bg}`}
                  title={`Click to view ${student.name}'s academic profile & confirmed subjects`}
                >
                  <div className="flex-1 min-w-0">
                    <div className="font-hud font-bold text-base text-[#f3efe6] group-hover:text-[#e0be6f] transition truncate flex items-center gap-1.5">
                      <span>{student.name}</span>
                      <span className="text-[10px] text-[#c9a24d] opacity-0 group-hover:opacity-100 transition">↗</span>
                    </div>
                    <div className="text-xs font-mono-code text-[#9c968a] mt-0.5">
                      Stream: <span className="font-semibold text-[#e2dcd0]">{student.stream}</span>
                    </div>
                  </div>

                  <div
                    className={`px-2.5 py-1 rounded-lg text-xs font-mono-code font-bold uppercase shrink-0 border ${streamStyle.badge}`}
                  >
                    {student.stream}
                  </div>
                </div>
              );
            })}
        </div>

        {/* Footer info banner */}
        <div className="p-3 rounded-xl bg-[#0b0d0e]/75 border border-[#789c80]/20 text-center text-xs font-mono-code text-[#9c968a]">
          Showing {students.filter((s) => selectedShowcaseStream === 'ALL' || s.stream === selectedShowcaseStream).length} of {students.length} verified Class 11th students at The Abhinav School. Click any student to view their confirmed subject list.
        </div>
      </div>

      {/* Student Profile Modal */}
      <StudentProfileModal
        student={selectedStudentForProfile}
        isOpen={Boolean(selectedStudentForProfile)}
        onClose={() => setSelectedStudentForProfile(null)}
      />

      {/* Staff-only Quick Notes FAB */}
      {isStaffAuthorized && <QuickNotesFAB onOpenFullModule={() => onNavigate('quick_notes')} />}
    </div>
  );
};
