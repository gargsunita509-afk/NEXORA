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
  CalendarCheck2,
} from 'lucide-react';
import { NavModule, StaffUser } from '../../types';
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
import { useDeviceMode } from '../../hooks/useDeviceMode';
import { OrbitalCommandCenter } from '../dashboard/OrbitalCommandCenter';
import { ptmService } from '../../services/ptmService';

interface DashboardModuleProps {
  onNavigate: (module: NavModule) => void;
  staffUser?: StaffUser | null;
  onOpenStaffPortal?: () => void;
  onOpenDiagnostics?: () => void;
  onToggleSidebar?: () => void;
  onOpenBackgroundStudio?: () => void;
}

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

export const PTM_MODULE_CARD: (typeof ALL_MODULE_CARDS)[number] = {
  id: 'ptm',
  title: 'PTM',
  subtitle: 'Saturday Parent-Teacher Meeting presentation, agenda & editable parent briefing',
  badge: 'Saturday PTM',
  icon: CalendarCheck2,
  gradient: 'from-[#171d18]/90 via-[#111315]/90 to-[#0b0d0e]/95',
  accent: 'border-[#c9a24d]/40 group-hover:border-[#e0be6f]',
};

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
  const [ptmEnabled, setPtmEnabled] = useState<boolean>(() => ptmService.isEnabled());

  useEffect(() => {
    return ptmService.subscribe(() => {
      setPtmEnabled(ptmService.isEnabled());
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
        {isStaffAuthorized && <QuickNotesFAB onOpenFullModule={() => onNavigate('quick_notes')} />}
      </div>
    );
  }

  const MODULE_CARDS = ptmEnabled
    ? [...ALL_MODULE_CARDS, PTM_MODULE_CARD]
    : ALL_MODULE_CARDS;

  return (
    <div className="space-y-6 w-full max-w-full min-w-0">
      {/* HERO COMMAND CENTER BANNER */}
      <div className="relative p-4 sm:p-8 md:p-10 rounded-2xl sm:rounded-3xl jarvis-panel-glow border overflow-hidden">
        <div
          className="absolute top-0 right-0 w-80 h-80 rounded-full blur-3xl pointer-events-none opacity-20"
          style={{ backgroundColor: 'var(--nexora-main)' }}
        />
        <div
          className="absolute bottom-0 left-1/3 w-64 h-64 rounded-full blur-2xl pointer-events-none opacity-15"
          style={{ backgroundColor: 'var(--nexora-accent)' }}
        />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-5 sm:gap-6 min-w-0">
          <div className="space-y-2 max-w-2xl min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className="px-2.5 py-0.5 rounded border font-mono-code text-[11px] sm:text-xs font-bold uppercase tracking-wider nexora-keep-on-main"
                style={{
                  backgroundColor: 'var(--nexora-main)',
                  borderColor: 'var(--nexora-border-strong)',
                  color: 'var(--nexora-on-main)',
                }}
              >
                NEXORA COMMAND CENTER
              </span>
              <span className="text-[11px] sm:text-xs font-mono-code" style={{ color: 'var(--nexora-text-muted)' }}>
                • THE ABHINAV SCHOOL
              </span>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center items-start gap-2.5 sm:gap-4 pt-0.5">
              <h2
                className="text-xl sm:text-3xl md:text-4xl font-extrabold font-hud tracking-tight sm:tracking-wide min-w-0 break-words leading-snug sm:leading-tight"
                style={{ color: 'var(--nexora-text-primary)' }}
              >
                CLASS 11<span style={{ color: 'var(--nexora-accent)' }}>TH</span> SMART BOARD OS
              </h2>

              <div
                className="inline-flex items-center gap-2 sm:gap-2.5 px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-xl border backdrop-blur-md shrink-0"
                style={{
                  backgroundColor: 'color-mix(in srgb, var(--nexora-surface-deep) 92%, transparent)',
                  borderColor: 'var(--nexora-border)',
                  color: 'var(--nexora-accent)',
                }}
                title="Current Local Time & Date"
              >
                <div
                  className="w-6 h-6 sm:w-7 sm:h-7 rounded-lg border flex items-center justify-center shrink-0"
                  style={{
                    backgroundColor: 'var(--nexora-main-deep)',
                    borderColor: 'var(--nexora-border)',
                    color: 'var(--nexora-accent)',
                  }}
                >
                  <Clock className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                </div>
                <div className="flex flex-col">
                  <div
                    className="flex items-baseline gap-1.5 font-mono-code text-xs sm:text-sm font-bold tracking-wider"
                    style={{ color: 'var(--nexora-text-primary)' }}
                  >
                    <span>{localTimeStr}</span>
                    <span
                      className="text-[9px] sm:text-[10px] font-bold px-1 rounded border nexora-keep-on-main"
                      style={{
                        backgroundColor: 'var(--nexora-main)',
                        borderColor: 'var(--nexora-border)',
                        color: 'var(--nexora-on-main)',
                      }}
                    >
                      LIVE
                    </span>
                  </div>
                  <div className="text-[9px] font-mono-code leading-tight" style={{ color: 'var(--nexora-text-muted)' }}>
                    {localDateStr}
                  </div>
                </div>
              </div>
            </div>

            <div
              className="flex flex-wrap items-baseline gap-x-2 gap-y-1 text-xs sm:text-sm md:text-base font-sans pt-0.5"
              style={{ color: 'var(--nexora-text-secondary)' }}
            >
              <span className="font-medium" style={{ color: 'var(--nexora-text-secondary)' }}>
                Class In-Charge:
              </span>
              <span
                className="text-sm sm:text-base md:text-lg font-semibold tracking-wide"
                style={{ color: 'var(--nexora-accent)' }}
              >
                Diksha Mam
              </span>
              <span className="text-xs hidden sm:inline" style={{ color: 'var(--nexora-text-muted)' }}>
                •
              </span>
              <span className="text-xs sm:text-sm" style={{ color: 'var(--nexora-text-secondary)' }}>
                Dedicated smart command hub supporting PCM, PCB, Humanities, and Commerce streams.
              </span>
            </div>

            {/* Smart Board / Orbital View Switcher */}
            <div className="pt-2 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  audioFX.playClick();
                  requestSmartBoardMode();
                }}
                className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl border font-hud font-bold text-xs uppercase tracking-wider transition hover:brightness-110 cursor-pointer nexora-keep-on-main"
                style={{
                  background: 'linear-gradient(90deg, var(--nexora-main-deep) 0%, var(--nexora-main) 55%, var(--nexora-main-bright) 100%)',
                  borderColor: 'var(--nexora-border-strong)',
                  color: 'var(--nexora-on-main)',
                }}
                title="Switch back to NEXORA Orbital Command Center"
              >
                <Sparkles className="w-3.5 h-3.5" style={{ color: 'var(--nexora-accent)' }} />
                <span>Launch Smart Board View</span>
              </button>
            </div>
          </div>

          {/* Real-Time Lecture Status Panel */}
          <div
            className="shrink-0 p-4 sm:p-5 rounded-2xl border shadow-xl w-full md:w-auto md:max-w-xs"
            style={{
              backgroundColor: 'color-mix(in srgb, var(--nexora-surface-deep) 92%, transparent)',
              borderColor: 'var(--nexora-border)',
            }}
          >
            <div className="flex items-center justify-between text-xs font-mono-code mb-2">
              <span
                className="font-bold flex items-center gap-1.5"
                style={{ color: isSundayToday ? 'var(--nexora-accent)' : 'var(--nexora-secondary-light)' }}
              >
                {!isSundayToday && (
                  <span
                    className="w-2 h-2 rounded-full"
                    style={{ backgroundColor: 'var(--nexora-secondary)' }}
                  />
                )}
                {liveWeekday.toUpperCase()} {isSundayToday ? 'STATUS' : 'SCHEDULE'}
              </span>
              <span style={{ color: 'var(--nexora-text-muted)' }}>
                {isSundayToday ? 'OFF DAY' : timetableMeta.hoursLabel}
              </span>
            </div>

            {isSundayToday ? (
              <div className="space-y-1">
                <div className="font-hud font-bold text-sm sm:text-base" style={{ color: 'var(--nexora-accent)' }}>
                  Sunday — No Regular School Timetable
                </div>
                <p className="text-xs font-sans leading-relaxed" style={{ color: 'var(--nexora-text-muted)' }}>
                  School campus is closed on Sundays. Access the full Monday–Saturday timetable below.
                </p>
              </div>
            ) : activePeriod ? (
              <div>
                <div className="font-hud font-bold text-base truncate" style={{ color: 'var(--nexora-text-primary)' }}>
                  {activePeriod.title}
                </div>
                <div className="text-xs font-mono-code mt-0.5" style={{ color: 'var(--nexora-accent)' }}>
                  {formatTime12h(activePeriod.startTime)} – {formatTime12h(activePeriod.endTime)}
                </div>
              </div>
            ) : (
              <div className="text-xs font-sans" style={{ color: 'var(--nexora-text-muted)' }}>
                No lecture currently running. Ready for next session.
              </div>
            )}

            <button
              type="button"
              onClick={() => {
                audioFX.playClick();
                onNavigate('timetable');
              }}
              className="w-full mt-3 py-1.5 rounded-lg border text-xs font-hud font-bold transition hover:brightness-110 flex items-center justify-center gap-1 cursor-pointer nexora-keep-on-main"
              style={{
                backgroundColor: 'var(--nexora-main-deep)',
                borderColor: 'var(--nexora-border-strong)',
                color: 'var(--nexora-on-main)',
              }}
            >
              <span>VIEW FULL TIMETABLE</span>
              <ArrowRight className="w-3.5 h-3.5" style={{ color: 'var(--nexora-accent)' }} />
            </button>
          </div>
        </div>
      </div>

      {/* STAFF SECURITY VAULT BANNER */}
      {isStaffAuthorized && staffUser && (
        <div
          className="p-4 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-4 jarvis-panel"
          style={{
            borderColor: 'var(--nexora-border-strong)',
          }}
        >
          <div className="flex items-center gap-3">
            <div
              className="w-10 h-10 rounded-xl border flex items-center justify-center shrink-0"
              style={{
                backgroundColor: 'var(--nexora-main-deep)',
                borderColor: 'var(--nexora-border)',
                color: 'var(--nexora-accent)',
              }}
            >
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-sm font-bold" style={{ color: 'var(--nexora-text-primary)' }}>
                  Staff Security Vault Unlocked: {staffUser.displayName}
                </span>
                <span
                  className="px-2 py-0.5 rounded border text-[10px] font-mono"
                  style={{
                    backgroundColor: 'color-mix(in srgb, var(--nexora-accent) 16%, transparent)',
                    borderColor: 'var(--nexora-border-strong)',
                    color: 'var(--nexora-accent)',
                  }}
                >
                  {staffUser.roleLabel}
                </span>
              </div>
              <p className="text-xs" style={{ color: 'var(--nexora-text-secondary)' }}>
                Protected Class Diary uploads and Private Staff Quick Notes are active and synchronized across Web &amp; APK.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onNavigate('diary')}
              className="px-3.5 py-2 rounded-xl border text-xs font-bold flex items-center gap-1.5 cursor-pointer hover:brightness-110 nexora-keep-on-main"
              style={{
                backgroundColor: 'var(--nexora-main)',
                borderColor: 'var(--nexora-border)',
                color: 'var(--nexora-on-main)',
              }}
            >
              <BookOpen className="w-3.5 h-3.5" style={{ color: 'var(--nexora-accent)' }} />
              Open Protected Diary
            </button>
            <button
              type="button"
              onClick={() => onNavigate('quick_notes')}
              className="px-3.5 py-2 rounded-xl border text-xs font-bold flex items-center gap-1.5 cursor-pointer hover:brightness-110"
              style={{
                backgroundColor: 'var(--nexora-surface-elevated)',
                borderColor: 'var(--nexora-border-strong)',
                color: 'var(--nexora-accent)',
              }}
            >
              <StickyNote className="w-3.5 h-3.5" />
              Staff Quick Notes
            </button>
            {onOpenStaffPortal && (
              <button
                type="button"
                onClick={onOpenStaffPortal}
                className="px-3 py-2 rounded-xl border text-xs font-semibold cursor-pointer"
                style={{
                  backgroundColor: 'var(--nexora-surface)',
                  borderColor: 'var(--nexora-border)',
                  color: 'var(--nexora-text-secondary)',
                }}
              >
                Session / Roles
              </button>
            )}
          </div>
        </div>
      )}

      {/* CORE MODULES INTERACTIVE GRID */}
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h3
            className="font-hud font-bold text-base uppercase tracking-wider flex items-center gap-2"
            style={{ color: 'var(--nexora-accent)' }}
          >
            <Sparkles className="w-4 h-4" style={{ color: 'var(--nexora-secondary)' }} />
            <span>Classroom Operating Modules</span>
          </h3>
          <span className="text-xs font-mono-code" style={{ color: 'var(--nexora-text-muted)' }}>
            {MODULE_CARDS.length} Functional Workspaces
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4">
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
                className="p-5 rounded-2xl border backdrop-blur-md shadow-lg cursor-pointer transition-all duration-200 group flex flex-col justify-between jarvis-panel-interactive"
                style={{
                  background: 'var(--nexora-glass-bg)',
                  borderColor: isLockedStaffCard ? 'var(--nexora-border-strong)' : 'var(--nexora-border)',
                }}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <div
                      className="w-10 h-10 rounded-xl border flex items-center justify-center group-hover:scale-105 transition shrink-0"
                      style={{
                        backgroundColor: 'var(--nexora-surface-deep)',
                        borderColor: isLockedStaffCard ? 'var(--nexora-border-strong)' : 'var(--nexora-border)',
                        color: 'var(--nexora-accent)',
                      }}
                    >
                      <Icon className="w-5 h-5" />
                    </div>

                    {card.badge && (
                      <span
                        className="px-2 py-0.5 rounded-full border text-[10px] font-mono-code font-bold flex items-center gap-1"
                        style={
                          isLockedStaffCard
                            ? {
                                backgroundColor: 'color-mix(in srgb, var(--nexora-accent) 16%, transparent)',
                                borderColor: 'var(--nexora-border-strong)',
                                color: 'var(--nexora-accent)',
                              }
                            : {
                                backgroundColor: 'var(--nexora-main-deep)',
                                borderColor: 'var(--nexora-border)',
                                color: 'var(--nexora-on-main)',
                              }
                        }
                      >
                        {isLockedStaffCard ? (
                          <>
                            <Lock className="w-2.5 h-2.5" style={{ color: 'var(--nexora-accent)' }} />
                            <span>Staff Login Required</span>
                          </>
                        ) : (
                          card.badge
                        )}
                      </span>
                    )}
                  </div>

                  <h4
                    className="font-hud font-bold text-lg transition"
                    style={{ color: 'var(--nexora-text-primary)' }}
                  >
                    {card.title}
                  </h4>

                  <p className="text-xs font-sans mt-1.5 leading-relaxed" style={{ color: 'var(--nexora-text-muted)' }}>
                    {card.subtitle}
                  </p>
                </div>

                <div
                  className="mt-4 pt-3 border-t flex items-center justify-between text-xs font-hud font-bold"
                  style={{
                    borderColor: 'var(--nexora-border)',
                    color: isLockedStaffCard ? 'var(--nexora-accent)' : 'var(--nexora-secondary)',
                  }}
                >
                  <span>{isLockedStaffCard ? 'SIGN IN TO ACCESS' : 'LAUNCH WORKSPACE'}</span>
                  {isLockedStaffCard ? (
                    <Lock className="w-4 h-4 group-hover:scale-110 transition" style={{ color: 'var(--nexora-accent)' }} />
                  ) : (
                    <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition" />
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Staff-only Quick Notes FAB */}
      {isStaffAuthorized && <QuickNotesFAB onOpenFullModule={() => onNavigate('quick_notes')} />}
    </div>
  );
};
