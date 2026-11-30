import React, { useState, useEffect } from 'react';
import {
  Clock,
  Filter,
  User,
  Lock,
  CalendarDays,
  Printer,
  Download,
  CheckCircle,
} from 'lucide-react';
import { PrintableTimetable } from '../PrintableTimetable';
import {
  downloadTimetablePdf,
  openSavedAndroidPdf,
  isAndroidApkEnvironment,
} from '../../utils/pdfGenerator';
import { DayOfWeek, StreamType, TimetableSchedule, SubjectAllocation } from '../../types';
import {
  DAYS_OF_WEEK,
  TimetableVersion,
  getWinterTimetable,
  getSummerTimetable,
  getActiveTimetableVersion,
  setActiveTimetableVersion,
  subscribeTimetableVersion,
  getActiveClassInCharge,
  getActiveTimetableMetadata,
} from '../../data/initialTimetable';
import {
  getCurrentAndNextPeriod,
  getTodayDayOfWeek,
  getLiveWeekday,
  isSunday,
  formatTime12h,
} from '../../utils/timetableHelper';
import { audioFX } from '../../services/audio';

const STREAMS: { id: StreamType | 'ALL'; label: string }[] = [
  { id: 'ALL', label: 'All Streams' },
  { id: 'PCM', label: 'PCM' },
  { id: 'PCB', label: 'PCB' },
  { id: 'HUMANITIES', label: 'Humanities' },
  { id: 'COMMERCE', label: 'Commerce' },
];

export const TimetableModule: React.FC = () => {
  const [timetableVersion, setTimetableVersionState] = useState<TimetableVersion>(() =>
    getActiveTimetableVersion()
  );
  const [currentDate, setCurrentDate] = useState<Date>(() => new Date());
  const [selectedDay, setSelectedDay] = useState<DayOfWeek>(() => getTodayDayOfWeek() || 'Monday');
  const [selectedStream, setSelectedStream] = useState<StreamType | 'ALL'>('ALL');
  const [currentTimeMinutes, setCurrentTimeMinutes] = useState<number>(() => {
    const now = new Date();
    return now.getHours() * 60 + now.getMinutes();
  });

  useEffect(() => {
    return subscribeTimetableVersion((v) => {
      setTimetableVersionState(v);
    });
  }, []);

  const handleSelectTimetableVersion = (version: TimetableVersion) => {
    audioFX.playClick();
    setActiveTimetableVersion(version);
    setTimetableVersionState(version);
  };

  const schedule: TimetableSchedule =
    timetableVersion === 'summer' ? getSummerTimetable() : getWinterTimetable();
  const activeInCharge = getActiveClassInCharge(timetableVersion);
  const timetableMeta = getActiveTimetableMetadata(timetableVersion);

  const isSundayToday = isSunday(currentDate);
  const liveWeekday = getLiveWeekday(currentDate);
  const todayDayOfWeek = isSundayToday ? null : getTodayDayOfWeek(currentDate);

  // Sync current minute & date
  useEffect(() => {
    const updateMinute = () => {
      const now = new Date();
      setCurrentDate(now);
      setCurrentTimeMinutes(now.getHours() * 60 + now.getMinutes());
    };
    const interval = setInterval(updateMinute, 10000);
    return () => clearInterval(interval);
  }, []);

  const currentDayPeriods = schedule[selectedDay] || [];
  const isViewingToday = !isSundayToday && selectedDay === todayDayOfWeek;
  const { current: activePeriod, next: upcomingPeriod } = isViewingToday
    ? getCurrentAndNextPeriod(currentDayPeriods, currentTimeMinutes)
    : { current: null, next: null };

  const [isExportingPdf, setIsExportingPdf] = useState<boolean>(false);
  const [pdfSuccessMessage, setPdfSuccessMessage] = useState<string | null>(null);
  const [savedPdfMeta, setSavedPdfMeta] = useState<{ savedUri?: string; filename?: string; isError?: boolean } | null>(null);

  const handlePrintTimetable = () => {
    audioFX.playClick();
    window.print();
  };

  const handleDownloadPdf = async () => {
    audioFX.playClick();
    setIsExportingPdf(true);
    setSavedPdfMeta(null);
    try {
      const res = await downloadTimetablePdf({ version: timetableVersion });
      const label = timetableVersion === 'summer' ? 'Summer Timetable' : 'Winter Timetable';
      const locLabel = res.storageLocation || `Downloads/${res.filename}`;
      setPdfSuccessMessage(`${label} PDF saved to Downloads (${locLabel})`);
      setSavedPdfMeta({ savedUri: res.savedUri, filename: res.filename, isError: false });
      setTimeout(() => setPdfSuccessMessage(null), 8000);
    } catch (err: any) {
      console.error('Failed to generate timetable PDF:', err);
      setPdfSuccessMessage(`PDF export error: ${err.message || 'Please try again'}`);
      setSavedPdfMeta({ isError: true });
      setTimeout(() => setPdfSuccessMessage(null), 6000);
    } finally {
      setIsExportingPdf(false);
    }
  };

  return (
    <>
      {/* On-Screen Interactive Timetable Workspace (Hidden during print) */}
      <div className="no-print print:hidden space-y-6 animate-in fade-in">
        {/* Module Title & Quick Summary Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-4 sm:p-6 rounded-2xl jarvis-panel border border-[#789c80]/30">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="px-2.5 py-0.5 rounded bg-[#153929]/90 border border-[#789c80]/40 text-[#e0be6f] font-mono-code text-xs font-bold uppercase">
                MODULE 01
              </span>
              <span className="text-xs font-mono-code text-[#9c968a]">CLASS 11TH SCHEDULE</span>
              <span className="px-2.5 py-0.5 rounded bg-[#153929]/70 border border-[#2d6a4f]/50 text-[#b6cfb9] font-mono-code text-xs flex items-center gap-1 font-semibold">
                <Lock className="w-3 h-3 text-[#789c80]" />
                <span>PERMANENTLY READ-ONLY</span>
              </span>
              <span
                className={`px-2.5 py-0.5 rounded font-mono-code text-xs font-bold uppercase border ${
                  timetableVersion === 'winter'
                    ? 'bg-[#153929]/80 border-[#789c80]/50 text-[#b6cfb9]'
                    : 'bg-[#c9a24d]/20 border-[#c9a24d]/50 text-[#e0be6f]'
                }`}
              >
                {timetableMeta.label} ACTIVE
              </span>
            </div>

            <h2 className="text-xl sm:text-2xl font-bold font-hud text-[#f3efe6] mt-1">
              CLASS TIMETABLE &amp; STREAM MATRIX
            </h2>

            <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1 text-xs sm:text-sm text-[#e2dcd0] font-sans mt-0.5">
              <span>Class In-Charge:</span>
              <strong className="text-[#c9a24d] text-sm font-semibold tracking-wide">
                {activeInCharge}
              </strong>
              <span className="text-[#9c968a] hidden sm:inline">•</span>
              <span className="text-[#9c968a]">
                {timetableMeta.description}
              </span>
            </div>

            {/* WINTER TIMETABLE / SUMMER TIMETABLE Switcher */}
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <div
                role="group"
                aria-label="Timetable Version Selector"
                className="inline-flex items-center p-1 rounded-xl bg-[#0b0d0e]/90 border border-[#789c80]/30 gap-1"
              >
                <button
                  type="button"
                  onClick={() => handleSelectTimetableVersion('winter')}
                  aria-pressed={timetableVersion === 'winter'}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-hud font-bold tracking-wider uppercase transition cursor-pointer ${
                    timetableVersion === 'winter'
                      ? 'bg-[#153929] border border-[#789c80]/60 text-[#f3efe6]'
                      : 'text-[#9c968a] hover:text-[#e2dcd0] border border-transparent'
                  }`}
                >
                  WINTER TIMETABLE
                </button>
                <button
                  type="button"
                  onClick={() => handleSelectTimetableVersion('summer')}
                  aria-pressed={timetableVersion === 'summer'}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-hud font-bold tracking-wider uppercase transition cursor-pointer ${
                    timetableVersion === 'summer'
                      ? 'bg-[#c9a24d]/25 border border-[#c9a24d] text-[#e0be6f]'
                      : 'text-[#9c968a] hover:text-[#e0be6f] border border-transparent'
                  }`}
                >
                  SUMMER TIMETABLE
                </button>
              </div>
              <span className="text-[11px] font-mono-code text-[#9c968a]">
                {timetableVersion === 'winter'
                  ? 'Winter Schedule • 8:00 AM – 2:30 PM (Default)'
                  : 'Summer Schedule • 7:30 AM – 2:00 PM'}
              </span>
            </div>
          </div>

          {/* Live Period Banner & Actions */}
          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={handlePrintTimetable}
              title="Print official 6-day Class 11 Timetable (Monday to Saturday)"
              className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#171a1c] border border-[#789c80]/40 hover:border-[#c9a24d] text-[#f3efe6] hover:text-[#e0be6f] transition cursor-pointer text-xs font-hud font-bold tracking-wider uppercase active:scale-[0.98]"
              aria-label="Print Timetable"
            >
              <Printer className="w-4 h-4 text-[#c9a24d]" />
              <span>PRINT TIMETABLE</span>
            </button>

            <button
              onClick={handleDownloadPdf}
              disabled={isExportingPdf}
              title="Download official 1-page A4 landscape Timetable PDF (Monday to Saturday)"
              className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-gradient-to-r from-[#153929] to-[#1f4f39] border border-[#c9a24d]/45 hover:border-[#e0be6f] text-[#f3efe6] transition cursor-pointer text-xs font-hud font-bold tracking-wider uppercase active:scale-[0.98] disabled:opacity-50"
              aria-label="Download Timetable PDF"
            >
              <Download className="w-4 h-4 text-[#e0be6f]" />
              <span>{isExportingPdf ? 'GENERATING PDF...' : 'DOWNLOAD PDF'}</span>
            </button>

            {isSundayToday ? (
              <div className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#c9a24d]/15 border border-[#c9a24d]/40 text-[#e0be6f]">
                <CalendarDays className="w-4 h-4 text-[#c9a24d] shrink-0" />
                <div>
                  <div className="text-[10px] font-mono-code text-[#c9a24d] font-bold uppercase">
                    SUNDAY STATUS • OFF DAY
                  </div>
                  <div className="text-xs font-bold text-[#f3efe6] font-hud">
                    Sunday — No Regular School Timetable
                  </div>
                </div>
              </div>
            ) : activePeriod ? (
              <div className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#153929]/70 border border-[#789c80]/45">
                <span className="w-2.5 h-2.5 rounded-full bg-[#789c80]" />
                <div>
                  <div className="text-[10px] font-mono-code text-[#b6cfb9] font-bold uppercase">
                    NOW ACTIVE ({formatTime12h(activePeriod.startTime)} - {formatTime12h(activePeriod.endTime)})
                  </div>
                  <div className="text-xs font-bold text-[#f3efe6] font-hud">
                    {activePeriod.title}
                  </div>
                </div>
              </div>
            ) : (
              <div className="px-3.5 py-2 rounded-xl bg-[#111315] border border-[#2c3339] text-xs font-mono-code text-[#9c968a]">
                No lecture currently in session
              </div>
            )}

            {!isSundayToday && upcomingPeriod && (
              <div className="hidden lg:flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#111315] border border-[#789c80]/25 text-xs font-mono-code text-[#e2dcd0]">
                <span className="text-[#c9a24d] font-bold">NEXT:</span>
                <span>
                  {upcomingPeriod.title} ({formatTime12h(upcomingPeriod.startTime)})
                </span>
              </div>
            )}
          </div>
        </div>

        {/* PDF Download Notice */}
        {pdfSuccessMessage && (
          <div
            className={`p-3 rounded-xl border flex items-center justify-between gap-2.5 text-xs font-mono-code animate-in fade-in ${
              savedPdfMeta?.isError
                ? 'border-red-400/50 bg-red-950/40 text-red-200'
                : 'border-[#789c80]/50 bg-[#153929]/70 text-[#f3efe6]'
            }`}
          >
            <div className="flex items-center gap-2">
              <CheckCircle className="w-4 h-4 text-[#789c80] shrink-0" />
              <span>{pdfSuccessMessage}</span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {!savedPdfMeta?.isError && (savedPdfMeta?.savedUri || isAndroidApkEnvironment()) && (
                <button
                  type="button"
                  onClick={() => openSavedAndroidPdf(savedPdfMeta?.savedUri, savedPdfMeta?.filename)}
                  className="px-2.5 py-1 rounded bg-[#c9a24d]/25 border border-[#c9a24d]/50 text-[#e0be6f] hover:text-[#f3efe6] text-[10px] font-hud font-bold cursor-pointer"
                >
                  OPEN PDF
                </button>
              )}
              <button
                onClick={() => setPdfSuccessMessage(null)}
                className="px-2 py-0.5 rounded bg-[#171a1c] text-[#c9c2b6] hover:text-[#f3efe6] text-[10px] font-bold cursor-pointer"
              >
                DISMISS
              </button>
            </div>
          </div>
        )}

        {/* Sunday Informative Banner */}
        {isSundayToday && (
          <div className="p-3.5 rounded-xl border border-[#c9a24d]/35 bg-[#1f1c14]/70 text-[#e2dcd0] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs">
            <div className="flex items-center gap-2.5">
              <CalendarDays className="w-4 h-4 text-[#c9a24d] shrink-0" />
              <div>
                <span className="font-bold text-[#e0be6f] font-hud text-sm">
                  Sunday — No Regular School Timetable
                </span>
                <span className="text-[#c9c2b6] ml-2">
                  School campus is closed on Sundays. Showing <strong>{selectedDay}</strong>'s schedule for preview.
                </span>
              </div>
            </div>
            <span className="text-[11px] font-mono-code text-[#c9a24d] uppercase font-semibold">
              Monday–Saturday Timetable Accessible
            </span>
          </div>
        )}

        {/* Weekday Tabs & Stream Selector */}
        <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
          {/* Monday - Saturday Tabs */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
            {DAYS_OF_WEEK.map((day) => {
              const isSelected = selectedDay === day;
              const isToday = !isSundayToday && todayDayOfWeek === day;
              return (
                <button
                  key={day}
                  onClick={() => {
                    audioFX.playClick();
                    setSelectedDay(day);
                  }}
                  className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-hud font-bold whitespace-nowrap transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-[#153929] border border-[#c9a24d] text-[#f3efe6]'
                      : 'bg-[#111315]/80 border border-[#789c80]/20 text-[#9c968a] hover:text-[#f3efe6] hover:border-[#789c80]/45'
                  }`}
                >
                  <span>{day}</span>
                  {isToday && <span className="w-1.5 h-1.5 rounded-full bg-[#c9a24d]" />}
                </button>
              );
            })}
          </div>

          {/* Stream Filter Switcher */}
          <div className="flex items-center gap-1 bg-[#111315]/90 border border-[#789c80]/25 rounded-xl p-1 overflow-x-auto">
            <Filter className="w-3.5 h-3.5 text-[#c9a24d] ml-2 mr-1 shrink-0" />
            {STREAMS.map((s) => {
              const isSel = selectedStream === s.id;
              return (
                <button
                  key={s.id}
                  onClick={() => {
                    audioFX.playClick();
                    setSelectedStream(s.id);
                  }}
                  className={`px-2.5 py-1 rounded-lg text-xs font-mono-code font-medium whitespace-nowrap transition cursor-pointer ${
                    isSel
                      ? 'bg-[#c9a24d] text-[#050507] font-bold'
                      : 'text-[#9c968a] hover:text-[#f3efe6]'
                  }`}
                >
                  {s.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Schedule Display */}
        <div className="space-y-4">
          {currentDayPeriods.map((period) => {
            const isCurrent = activePeriod?.id === period.id;
            const isNext = upcomingPeriod?.id === period.id;

            // Morning Routine Cards
            if (period.isMorningRoutine || (period.periodNumber < 0 && !period.isBreak && !period.isAfterSchool)) {
              const isEntry = period.title.toLowerCase().includes('entry');
              return (
                <div
                  key={period.id}
                  className={`p-4 sm:p-5 rounded-2xl border transition-all ${
                    isCurrent
                      ? 'bg-[#153929]/55 border-[#c9a24d]'
                      : isNext
                      ? 'bg-[#171a1c]/85 border-[#789c80]/40'
                      : 'bg-[#111315]/80 border-[#789c80]/20 hover:border-[#789c80]/40'
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-3 border-b border-[#789c80]/20">
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <span className="px-2.5 py-1 rounded bg-[#153929]/80 border border-[#789c80]/40 text-[#b6cfb9] font-mono-code text-xs font-bold uppercase tracking-wider">
                        {isEntry ? 'CAMPUS ARRIVAL' : 'MORNING ASSEMBLY'}
                      </span>
                      <h3 className="font-hud font-bold text-base sm:text-lg text-[#f3efe6]">
                        {period.title}
                      </h3>
                      {isCurrent && (
                        <span className="px-2 py-0.5 rounded bg-[#c9a24d]/20 text-[#e0be6f] border border-[#c9a24d]/45 text-[10px] font-mono-code font-bold uppercase">
                          CURRENTLY ACTIVE
                        </span>
                      )}
                      {isNext && (
                        <span className="px-2 py-0.5 rounded bg-[#171a1c] text-[#c9c2b6] border border-[#2c3339] text-[10px] font-mono-code uppercase">
                          UPCOMING
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-xs font-mono-code text-[#e0be6f] font-semibold bg-[#0b0d0e]/90 px-3 py-1 rounded-lg border border-[#789c80]/30">
                        {formatTime12h(period.startTime)} – {formatTime12h(period.endTime)}
                      </span>
                    </div>
                  </div>

                  <div className="mt-3 text-xs text-[#c9c2b6] font-sans leading-relaxed flex items-start gap-2.5">
                    <div className="w-2.5 h-2.5 rounded-full bg-[#789c80] mt-1 shrink-0" />
                    <div>
                      <div className="font-hud font-bold text-[#e0be6f] uppercase tracking-wide text-xs">
                        {isEntry ? 'Student Arrival & Campus Entry' : 'Morning Assembly & School Prayer'}
                      </div>
                      <p className="text-[#c9c2b6] mt-0.5 leading-relaxed">
                        {period.description || period.notes}
                      </p>
                    </div>
                  </div>
                </div>
              );
            }

            // Break style (Fruit Break or Lunch)
            if (period.isBreak) {
              return (
                <div
                  key={period.id}
                  className={`p-3.5 sm:p-4 rounded-xl border flex items-center justify-between gap-4 transition-all ${
                    isCurrent
                      ? 'bg-[#1f1c14]/85 border-[#c9a24d]'
                      : 'bg-[#111315]/80 border-[#c9a24d]/25'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className="p-2 rounded-lg bg-[#c9a24d]/15 text-[#c9a24d] border border-[#c9a24d]/30">
                      <Clock className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-hud font-bold text-[#e0be6f] text-sm sm:text-base">
                          {period.title.toUpperCase()}
                        </span>
                        {isCurrent && (
                          <span className="px-2 py-0.5 rounded bg-[#c9a24d]/20 text-[#e0be6f] border border-[#c9a24d]/40 text-[10px] font-mono-code font-bold uppercase">
                            ACTIVE BREAK
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-[#9c968a] font-mono-code">
                        {formatTime12h(period.startTime)} — {formatTime12h(period.endTime)}
                      </div>
                    </div>
                  </div>

                  <div className="text-xs font-mono-code text-[#e0be6f] bg-[#171a1c] px-3 py-1 rounded-lg border border-[#c9a24d]/25">
                    Classroom Recess
                  </div>
                </div>
              );
            }

            // After-School Waiting Period Card (Dynamic Winter/Summer timings)
            if (period.isAfterSchool) {
              const startDisp = formatTime12h(period.startTime);
              const endDisp = formatTime12h(period.endTime);

              return (
                <div
                  key={period.id}
                  className={`p-4 sm:p-5 rounded-2xl border transition-all ${
                    isCurrent
                      ? 'bg-[#153929]/60 border-[#c9a24d]'
                      : isNext
                      ? 'bg-[#171a1c]/85 border-[#789c80]/40'
                      : 'bg-[#111315]/85 border-[#789c80]/25 hover:border-[#789c80]/45'
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-3 border-b border-[#789c80]/20">
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <span className="px-2.5 py-1 rounded bg-[#153929]/80 border border-[#789c80]/40 text-[#b6cfb9] font-mono-code text-xs font-bold uppercase tracking-wider">
                        AFTER-SCHOOL WAITING PERIOD
                      </span>
                      <h3 className="font-hud font-bold text-base sm:text-lg text-[#f3efe6]">
                        {period.title}
                      </h3>
                      {isCurrent && (
                        <span className="px-2 py-0.5 rounded bg-[#c9a24d]/20 text-[#e0be6f] border border-[#c9a24d]/45 text-[10px] font-mono-code font-bold uppercase">
                          CURRENTLY ACTIVE
                        </span>
                      )}
                      {isNext && (
                        <span className="px-2 py-0.5 rounded bg-[#171a1c] text-[#c9c2b6] border border-[#2c3339] text-[10px] font-mono-code uppercase">
                          NEXT
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-xs font-mono-code text-[#e0be6f] font-semibold bg-[#0b0d0e]/90 px-3 py-1 rounded-lg border border-[#c9a24d]/35">
                        {startDisp} – {endDisp}
                      </span>
                    </div>
                  </div>

                  <div className="mt-3.5 grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                    <div className="p-3.5 rounded-xl bg-[#0b0d0e]/80 border border-[#2c3339] flex items-start gap-2.5">
                      <div className="w-2.5 h-2.5 rounded-full bg-[#789c80] mt-1 shrink-0" />
                      <div>
                        <div className="font-hud font-bold text-[#b6cfb9] uppercase tracking-wide text-xs">
                          All Regular Classes Finished
                        </div>
                        <p className="text-[#c9c2b6] mt-1 leading-relaxed">
                          Regular academic instruction concludes at <strong>{timetableMeta.classesEndLabel}</strong> (after 6th Lecture).
                        </p>
                      </div>
                    </div>

                    <div className="p-3.5 rounded-xl bg-[#0b0d0e]/80 border border-[#2c3339] flex items-start gap-2.5">
                      <div className="w-2.5 h-2.5 rounded-full bg-[#c9a24d] mt-1 shrink-0" />
                      <div>
                        <div className="font-hud font-bold text-[#e0be6f] uppercase tracking-wide text-xs">
                          Dispersal &amp; Supervised Waiting
                        </div>
                        <p className="text-[#c9c2b6] mt-1 leading-relaxed">
                          Students are free from classes and may wait for their school bus/van, siblings, or parents until departure (Waiting period extends to <strong>{endDisp}</strong>).
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="mt-2.5 text-[11px] text-[#9c968a] font-mono-code">
                    Note: Supervised waiting window. Not an academic lecture. All regular teaching concludes at {timetableMeta.classesEndLabel}.
                  </div>
                </div>
              );
            }

            // Regular Lecture Period Card (Zero, 1st, 2nd, 3rd, 4th, 5th, 6th)
            return (
              <div
                key={period.id}
                className={`p-4 rounded-xl border transition-all ${
                  isCurrent
                    ? 'bg-[#153929]/55 border-[#c9a24d]'
                    : isNext
                    ? 'bg-[#171a1c]/85 border-[#789c80]/40'
                    : 'bg-[#111315]/85 border-[#789c80]/20 hover:border-[#789c80]/45'
                }`}
              >
                {/* Header: Period Title & Time */}
                <div className="flex items-center justify-between gap-3 pb-3 border-b border-[#789c80]/15">
                  <div className="flex items-center gap-2.5">
                    <span className="px-2 py-0.5 rounded bg-[#153929]/80 border border-[#789c80]/35 text-[#e0be6f] font-hud text-xs font-bold">
                      {period.periodNumber === 0 ? 'ZERO' : `P${period.periodNumber}`}
                    </span>
                    <h3 className="font-hud font-bold text-sm sm:text-base text-[#f3efe6]">
                      {period.title}
                    </h3>
                    {isCurrent && (
                      <span className="px-2 py-0.5 rounded bg-[#c9a24d]/20 text-[#e0be6f] border border-[#c9a24d]/45 text-[10px] font-mono-code font-bold uppercase">
                        CURRENT
                      </span>
                    )}
                    {isNext && (
                      <span className="px-2 py-0.5 rounded bg-[#171a1c] text-[#c9c2b6] border border-[#2c3339] text-[10px] font-mono-code uppercase">
                        UPCOMING
                      </span>
                    )}
                  </div>

                  <div>
                    <span className="text-xs font-mono-code text-[#e0be6f] font-semibold bg-[#0b0d0e]/90 px-2.5 py-1 rounded-lg border border-[#789c80]/25">
                      {formatTime12h(period.startTime)} – {formatTime12h(period.endTime)}
                    </span>
                  </div>
                </div>

                {/* Stream Allocations Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 mt-3">
                  {(['PCM', 'PCB', 'COMMERCE', 'HUMANITIES'] as StreamType[]).map((st) => {
                    if (selectedStream !== 'ALL' && selectedStream !== st) {
                      return null;
                    }
                    const alloc: SubjectAllocation = period.allocations[st];
                    const isUnassigned = alloc.unassigned;
                    const isFree = alloc.isFree || alloc.subject.toLowerCase() === 'free';
                    const showTeacher =
                      !isFree &&
                      Boolean(
                        alloc.teacher &&
                          alloc.teacher.trim() !== '' &&
                          alloc.teacher !== '—' &&
                          alloc.teacher !== 'Unconfirmed'
                      );

                    let weekdayVariationNote: string | null = null;
                    if (period.periodNumber === 3 && st === 'HUMANITIES') {
                      weekdayVariationNote = 'Mon–Wed: Political Science • Thu–Sat: History';
                    } else if (
                      timetableVersion === 'summer' &&
                      period.periodNumber === 5 &&
                      (st === 'PCM' || st === 'PCB')
                    ) {
                      weekdayVariationNote = 'Mon–Wed: Physics • Thu–Sat: Chemistry';
                    } else if (period.periodNumber === 6) {
                      weekdayVariationNote =
                        timetableVersion === 'winter'
                          ? 'Mon–Wed: Physical Education • Thu–Sat: Fine Arts (Individual AI option supported)'
                          : 'Mon–Wed: Physical Education • Thu–Sat: Fine Arts';
                    }

                    return (
                      <div
                        key={st}
                        className={`p-3 rounded-lg border text-left transition ${
                          isUnassigned
                            ? 'bg-[#0b0d0e]/60 border-[#2c3339] text-[#9c968a]'
                            : isFree
                            ? 'bg-[#171a1c]/80 border-[#c9a24d]/25 text-[#c9c2b6]'
                            : 'bg-[#171a1c]/85 border-[#789c80]/25 text-[#f3efe6]'
                        }`}
                      >
                        <div className="flex items-center justify-between text-[10px] font-mono-code font-bold uppercase mb-1">
                          <span className="text-[#c9a24d]">{st}</span>
                          {isFree && <span className="text-[#9c968a]">FREE</span>}
                          {isUnassigned && <span className="text-[#9c968a]">UNASSIGNED</span>}
                          {!isFree && weekdayVariationNote && (
                            <span className="text-[9px] text-[#789c80] font-mono-code">
                              {selectedDay === 'Monday' || selectedDay === 'Tuesday' || selectedDay === 'Wednesday'
                                ? 'MON–WED'
                                : 'THU–SAT'}
                            </span>
                          )}
                        </div>

                        <div className="font-hud font-bold text-sm text-[#f3efe6] truncate" title={isFree ? 'Free' : alloc.subject}>
                          {isFree ? 'Free' : alloc.subject}
                        </div>

                        {showTeacher && (
                          <div className="text-xs text-[#9c968a] flex items-center gap-1 mt-1 truncate">
                            <User className="w-3 h-3 text-[#789c80] shrink-0" />
                            <span
                              className={
                                alloc.teacher === activeInCharge
                                  ? 'font-semibold text-[#c9a24d]'
                                  : 'text-[#e2dcd0]'
                              }
                            >
                              {alloc.teacher}
                            </span>
                          </div>
                        )}

                        {weekdayVariationNote && (
                          <div className="text-[10px] text-[#9c968a] font-mono-code mt-1 truncate" title={weekdayVariationNote}>
                            {weekdayVariationNote}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>

        {/* Schedule Footnote */}
        <div className="p-3 rounded-xl border border-[#789c80]/20 bg-[#0b0d0e]/75 text-center">
          <p className="text-xs text-[#9c968a] font-sans leading-relaxed">
            <span className="text-[#e2dcd0] font-medium">Note:</span> This timetable is for regular school days. In case of any school function, special event, or other activities, the timetable may vary for that day or for a few days.
          </p>
        </div>
      </div>

      {/* Dedicated Printable 6-Day Timetable Matrix (Hidden on Screen, Active on Print) */}
      <PrintableTimetable version={timetableVersion} />
    </>
  );
};
