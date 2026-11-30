import React, { useState, useEffect, useRef } from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  Maximize2,
  Minimize2,
  Volume2,
  VolumeX,
  Flag,
  Clock,
} from 'lucide-react';
import { audioFX } from '../../services/audio';

const PRESETS = [
  { label: '1 Min', seconds: 60 },
  { label: '5 Min', seconds: 300 },
  { label: '10 Min', seconds: 600 },
  { label: '15 Min', seconds: 900 },
  { label: '25 Min (Pomodoro)', seconds: 1500 },
  { label: '45 Min (Period)', seconds: 2700 },
];

interface LapRecord {
  lap: number;
  splitTimeMs: number;
  overallTimeMs: number;
}

export const TimerModule: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'timer' | 'stopwatch'>('timer');

  const [totalTimerDurationSec, setTotalTimerDurationSec] = useState<number>(300);
  const [timerRemainingMs, setTimerRemainingMs] = useState<number>(300 * 1000);
  const [isTimerRunning, setIsTimerRunning] = useState<boolean>(false);
  const [isTimerFullScreen, setIsTimerFullScreen] = useState<boolean>(false);

  const [customHours, setCustomHours] = useState(0);
  const [customMinutes, setCustomMinutes] = useState(5);
  const [customSeconds, setCustomSeconds] = useState(0);

  const timerEndTimestampRef = useRef<number | null>(null);

  const [isStopwatchRunning, setIsStopwatchRunning] = useState<boolean>(false);
  const [stopwatchElapsedMs, setStopwatchElapsedMs] = useState<number>(0);
  const [laps, setLaps] = useState<LapRecord[]>([]);
  const stopwatchStartRef = useRef<number | null>(null);
  const stopwatchAccumulatedRef = useRef<number>(0);

  const [isMuted, setIsMuted] = useState<boolean>(audioFX.getMuted());

  useEffect(() => {
    let animId: number;

    const tick = () => {
      if (isTimerRunning && timerEndTimestampRef.current !== null) {
        const remaining = Math.max(0, timerEndTimestampRef.current - Date.now());
        setTimerRemainingMs(remaining);

        if (remaining <= 0) {
          setIsTimerRunning(false);
          timerEndTimestampRef.current = null;
          audioFX.playTimerAlarm();
        }
      }

      if (isStopwatchRunning && stopwatchStartRef.current !== null) {
        const currentDelta = Date.now() - stopwatchStartRef.current;
        setStopwatchElapsedMs(stopwatchAccumulatedRef.current + currentDelta);
      }

      if (isTimerRunning || isStopwatchRunning) {
        animId = requestAnimationFrame(tick);
      }
    };

    if (isTimerRunning || isStopwatchRunning) {
      animId = requestAnimationFrame(tick);
    }

    const handleVisibilityChange = () => {
      if (!document.hidden) {
        if (isTimerRunning && timerEndTimestampRef.current !== null) {
          const rem = Math.max(0, timerEndTimestampRef.current - Date.now());
          setTimerRemainingMs(rem);
          if (rem <= 0) {
            setIsTimerRunning(false);
            timerEndTimestampRef.current = null;
            audioFX.playTimerAlarm();
          }
        }
        if (isStopwatchRunning && stopwatchStartRef.current !== null) {
          const delta = Date.now() - stopwatchStartRef.current;
          setStopwatchElapsedMs(stopwatchAccumulatedRef.current + delta);
        }
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      cancelAnimationFrame(animId);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [isTimerRunning, isStopwatchRunning]);

  const startTimer = () => {
    audioFX.playClick();
    const targetEnd = Date.now() + timerRemainingMs;
    timerEndTimestampRef.current = targetEnd;
    setIsTimerRunning(true);
  };

  const pauseTimer = () => {
    audioFX.playClick();
    if (timerEndTimestampRef.current !== null) {
      const remaining = Math.max(0, timerEndTimestampRef.current - Date.now());
      setTimerRemainingMs(remaining);
      timerEndTimestampRef.current = null;
    }
    setIsTimerRunning(false);
  };

  const resetTimer = () => {
    audioFX.playClick();
    setIsTimerRunning(false);
    timerEndTimestampRef.current = null;
    setTimerRemainingMs(totalTimerDurationSec * 1000);
  };

  const restartTimer = () => {
    audioFX.playClick();
    setIsTimerRunning(false);
    const ms = totalTimerDurationSec * 1000;
    setTimerRemainingMs(ms);
    timerEndTimestampRef.current = Date.now() + ms;
    setIsTimerRunning(true);
  };

  const selectPreset = (sec: number) => {
    audioFX.playClick();
    setIsTimerRunning(false);
    timerEndTimestampRef.current = null;
    setTotalTimerDurationSec(sec);
    setTimerRemainingMs(sec * 1000);
  };

  const applyCustomDuration = (e: React.FormEvent) => {
    e.preventDefault();
    audioFX.playClick();
    const total = customHours * 3600 + customMinutes * 60 + customSeconds;
    if (total <= 0) return;
    setIsTimerRunning(false);
    timerEndTimestampRef.current = null;
    setTotalTimerDurationSec(total);
    setTimerRemainingMs(total * 1000);
  };

  const startStopwatch = () => {
    audioFX.playClick();
    stopwatchStartRef.current = Date.now();
    setIsStopwatchRunning(true);
  };

  const pauseStopwatch = () => {
    audioFX.playClick();
    if (stopwatchStartRef.current !== null) {
      stopwatchAccumulatedRef.current += Date.now() - stopwatchStartRef.current;
      stopwatchStartRef.current = null;
    }
    setIsStopwatchRunning(false);
  };

  const resetStopwatch = () => {
    audioFX.playClick();
    setIsStopwatchRunning(false);
    stopwatchStartRef.current = null;
    stopwatchAccumulatedRef.current = 0;
    setStopwatchElapsedMs(0);
    setLaps([]);
  };

  const recordLap = () => {
    if (!isStopwatchRunning) return;
    audioFX.playClick();
    const lastLapOverall = laps.length > 0 ? laps[0].overallTimeMs : 0;
    const split = stopwatchElapsedMs - lastLapOverall;
    const newLap: LapRecord = {
      lap: laps.length + 1,
      splitTimeMs: split,
      overallTimeMs: stopwatchElapsedMs,
    };
    setLaps([newLap, ...laps]);
  };

  const formatTimerDisplay = (ms: number) => {
    const totalSec = Math.ceil(ms / 1000);
    const h = Math.floor(totalSec / 3600);
    const m = Math.floor((totalSec % 3600) / 60);
    const s = totalSec % 60;
    if (h > 0) {
      return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
    }
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const formatStopwatchDisplay = (ms: number) => {
    const totalSec = Math.floor(ms / 1000);
    const m = Math.floor(totalSec / 60);
    const s = totalSec % 60;
    const millis = Math.floor((ms % 1000) / 10);
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}.${String(millis).padStart(2, '0')}`;
  };

  return (
    <div className={`space-y-6 ${isTimerFullScreen ? 'fixed inset-0 z-50 bg-[#050507] p-6' : ''}`}>
      {/* Header Banner */}
      {!isTimerFullScreen && (
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-4 sm:p-6 rounded-2xl jarvis-panel border border-[#789c80]/30">
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded bg-[#153929]/90 border border-[#789c80]/40 text-[#e0be6f] font-mono-code text-xs font-bold uppercase">
                MODULE 05
              </span>
              <span className="text-xs font-mono-code text-[#9c968a]">CLASSROOM CHRONOMETER</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-bold font-hud text-[#f3efe6] mt-1">
              TIMER &amp; SMART STOPWATCH
            </h2>
            <p className="text-xs sm:text-sm text-[#c9c2b6] font-sans mt-0.5">
              Elapsed delta timing • Background tab resilient • Synthetic audio chimes
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 min-w-0 max-w-full">
            <div className="flex flex-wrap items-center p-1 rounded-xl bg-[#111315] border border-[#789c80]/25 gap-1 max-w-full">
              <button
                onClick={() => {
                  audioFX.playClick();
                  setActiveTab('timer');
                }}
                className={`px-3 sm:px-4 py-2 rounded-lg font-hud text-xs font-bold transition cursor-pointer ${
                  activeTab === 'timer'
                    ? 'bg-[#c9a24d] text-[#050507]'
                    : 'text-[#9c968a] hover:text-[#f3efe6]'
                }`}
              >
                COUNTDOWN TIMER
              </button>
              <button
                onClick={() => {
                  audioFX.playClick();
                  setActiveTab('stopwatch');
                }}
                className={`px-3 sm:px-4 py-2 rounded-lg font-hud text-xs font-bold transition cursor-pointer ${
                  activeTab === 'stopwatch'
                    ? 'bg-[#c9a24d] text-[#050507]'
                    : 'text-[#9c968a] hover:text-[#f3efe6]'
                }`}
              >
                STOPWATCH &amp; LAPS
              </button>
            </div>

            <button
              onClick={() => {
                const muted = audioFX.toggleMute();
                setIsMuted(muted);
              }}
              title={isMuted ? 'Unmute timer alert chime' : 'Mute timer chime'}
              className="p-2.5 rounded-xl bg-[#171a1c] border border-[#789c80]/30 text-[#c9a24d] hover:bg-[#153929]/70 cursor-pointer"
            >
              {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
          </div>
        </div>
      )}

      {/* COUNTDOWN TIMER VIEW */}
      {activeTab === 'timer' && (
        <div className="space-y-6">
          <div className="p-6 sm:p-12 rounded-3xl jarvis-panel border border-[#789c80]/30 text-center relative overflow-hidden flex flex-col items-center justify-center">
            <div className="flex items-center gap-2 text-xs font-mono-code text-[#c9a24d] uppercase tracking-widest mb-3">
              <Clock className="w-4 h-4 text-[#789c80]" />
              <span>
                {isTimerRunning ? 'TIMER RUNNING' : timerRemainingMs === 0 ? 'TIME EXPIRED' : 'READY'}
              </span>
            </div>

            <div
              className={`font-mono-code font-black tracking-wider transition-all max-w-full break-all ${
                isTimerFullScreen
                  ? 'text-5xl sm:text-8xl md:text-[11rem]'
                  : 'text-5xl sm:text-8xl md:text-9xl'
              } ${timerRemainingMs <= 10000 && timerRemainingMs > 0 ? 'text-[#e0be6f]' : 'text-[#f3efe6]'}`}
            >
              {formatTimerDisplay(timerRemainingMs)}
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3 mt-8">
              {!isTimerRunning ? (
                <button
                  onClick={startTimer}
                  className="flex items-center gap-2 px-8 py-3.5 rounded-2xl bg-[#c9a24d] hover:bg-[#e0be6f] text-[#050507] font-hud text-base font-bold transition cursor-pointer"
                >
                  <Play className="w-5 h-5 fill-current" />
                  <span>START</span>
                </button>
              ) : (
                <button
                  onClick={pauseTimer}
                  className="flex items-center gap-2 px-8 py-3.5 rounded-2xl bg-[#1f4f39] hover:bg-[#2d6a4f] border border-[#c9a24d]/50 text-[#f3efe6] font-hud text-base font-bold transition cursor-pointer"
                >
                  <Pause className="w-5 h-5 fill-current" />
                  <span>PAUSE</span>
                </button>
              )}

              <button
                onClick={resetTimer}
                className="flex items-center gap-2 px-5 py-3.5 rounded-2xl bg-[#171a1c] hover:bg-[#1f2428] border border-[#2c3339] text-[#c9c2b6] hover:text-[#f3efe6] font-hud text-sm font-bold transition cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>RESET</span>
              </button>

              <button
                onClick={restartTimer}
                className="flex items-center gap-2 px-5 py-3.5 rounded-2xl bg-[#171a1c] hover:bg-[#1f2428] border border-[#789c80]/30 text-[#e0be6f] font-hud text-sm font-bold transition cursor-pointer"
              >
                <span>RESTART</span>
              </button>

              <button
                onClick={() => {
                  audioFX.playClick();
                  setIsTimerFullScreen(!isTimerFullScreen);
                }}
                className="p-3.5 rounded-2xl bg-[#153929]/80 border border-[#789c80]/35 text-[#e0be6f] hover:bg-[#1f4f39] transition cursor-pointer"
                title={isTimerFullScreen ? 'Exit full screen' : 'Full screen timer for classroom'}
              >
                {isTimerFullScreen ? <Minimize2 className="w-5 h-5" /> : <Maximize2 className="w-5 h-5" />}
              </button>
            </div>
          </div>

          {!isTimerFullScreen && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 sm:p-5 rounded-2xl jarvis-panel border border-[#789c80]/25">
                <h3 className="font-hud font-bold text-sm text-[#c9a24d] uppercase mb-3">
                  Classroom Presets
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {PRESETS.map((pr) => (
                    <button
                      key={pr.seconds}
                      onClick={() => selectPreset(pr.seconds)}
                      className={`p-3 rounded-xl border text-xs font-hud font-bold transition cursor-pointer ${
                        totalTimerDurationSec === pr.seconds
                          ? 'bg-[#153929] text-[#e0be6f] border-[#c9a24d]'
                          : 'bg-[#171a1c]/80 border-[#2c3339] text-[#c9c2b6] hover:border-[#789c80]/50'
                      }`}
                    >
                      {pr.label}
                    </button>
                  ))}
                </div>
              </div>

              <form
                onSubmit={applyCustomDuration}
                className="p-4 sm:p-5 rounded-2xl jarvis-panel border border-[#789c80]/25"
              >
                <h3 className="font-hud font-bold text-sm text-[#c9a24d] uppercase mb-3">
                  Custom Duration
                </h3>
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="block text-[10px] font-mono-code text-[#9c968a] mb-1">
                      Hours
                    </label>
                    <input
                      type="number"
                      min="0"
                      max="23"
                      value={customHours}
                      onChange={(e) => setCustomHours(Number(e.target.value))}
                      className="w-full p-2.5 rounded-lg bg-[#171a1c] border border-[#789c80]/30 text-[#f3efe6] text-center font-mono-code font-bold outline-none focus:border-[#c9a24d]"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-mono-code text-[#9c968a] mb-1">
                      Minutes
                    </label>
                    <input
                      type="number"
                      min="0"
                      max="59"
                      value={customMinutes}
                      onChange={(e) => setCustomMinutes(Number(e.target.value))}
                      className="w-full p-2.5 rounded-lg bg-[#171a1c] border border-[#789c80]/30 text-[#f3efe6] text-center font-mono-code font-bold outline-none focus:border-[#c9a24d]"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-mono-code text-[#9c968a] mb-1">
                      Seconds
                    </label>
                    <input
                      type="number"
                      min="0"
                      max="59"
                      value={customSeconds}
                      onChange={(e) => setCustomSeconds(Number(e.target.value))}
                      className="w-full p-2.5 rounded-lg bg-[#171a1c] border border-[#789c80]/30 text-[#f3efe6] text-center font-mono-code font-bold outline-none focus:border-[#c9a24d]"
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  className="w-full mt-3 py-2 rounded-xl bg-[#153929]/80 hover:bg-[#1f4f39] border border-[#789c80]/40 text-[#e0be6f] font-hud text-xs font-bold transition cursor-pointer"
                >
                  SET CUSTOM TIME
                </button>
              </form>
            </div>
          )}
        </div>
      )}

      {/* STOPWATCH VIEW */}
      {activeTab === 'stopwatch' && (
        <div className="space-y-6">
          <div className="p-5 sm:p-12 rounded-3xl jarvis-panel border border-[#789c80]/30 text-center flex flex-col items-center justify-center overflow-hidden">
            <div className="text-xs font-mono-code text-[#c9a24d] uppercase tracking-widest mb-3">
              STOPWATCH &amp; HIGH-PRECISION LAP TIMER
            </div>

            <div className="text-5xl sm:text-8xl md:text-9xl font-mono-code font-black text-[#f3efe6] tracking-wider max-w-full">
              {formatStopwatchDisplay(stopwatchElapsedMs)}
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3 mt-8">
              {!isStopwatchRunning ? (
                <button
                  onClick={startStopwatch}
                  className="flex items-center gap-2 px-8 py-3.5 rounded-2xl bg-[#c9a24d] hover:bg-[#e0be6f] text-[#050507] font-hud text-base font-bold transition cursor-pointer"
                >
                  <Play className="w-5 h-5 fill-current" />
                  <span>START</span>
                </button>
              ) : (
                <button
                  onClick={pauseStopwatch}
                  className="flex items-center gap-2 px-8 py-3.5 rounded-2xl bg-[#1f4f39] hover:bg-[#2d6a4f] border border-[#c9a24d]/50 text-[#f3efe6] font-hud text-base font-bold transition cursor-pointer"
                >
                  <Pause className="w-5 h-5 fill-current" />
                  <span>PAUSE</span>
                </button>
              )}

              <button
                onClick={recordLap}
                disabled={!isStopwatchRunning}
                className="flex items-center gap-2 px-6 py-3.5 rounded-2xl bg-[#153929]/80 border border-[#789c80]/40 text-[#e0be6f] disabled:opacity-40 font-hud text-sm font-bold transition cursor-pointer"
              >
                <Flag className="w-4 h-4" />
                <span>LAP</span>
              </button>

              <button
                onClick={resetStopwatch}
                className="flex items-center gap-2 px-6 py-3.5 rounded-2xl bg-[#171a1c] border border-[#2c3339] text-[#c9c2b6] hover:text-[#f3efe6] font-hud text-sm font-bold transition cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>RESET</span>
              </button>
            </div>
          </div>

          {laps.length > 0 && (
            <div className="p-4 sm:p-5 rounded-2xl jarvis-panel border border-[#789c80]/25">
              <h3 className="font-hud font-bold text-sm text-[#c9a24d] uppercase mb-3">
                Recorded Laps ({laps.length})
              </h3>
              <div className="max-h-60 overflow-y-auto space-y-2">
                {laps.map((lap) => (
                  <div
                    key={lap.lap}
                    className="p-3 rounded-xl bg-[#0b0d0e]/85 border border-[#789c80]/20 flex flex-wrap items-center justify-between gap-1.5 text-xs font-mono-code"
                  >
                    <span className="font-hud font-bold text-[#c9a24d]">
                      LAP #{String(lap.lap).padStart(2, '0')}
                    </span>
                    <span className="text-[#c9c2b6]">
                      Split: {formatStopwatchDisplay(lap.splitTimeMs)}
                    </span>
                    <span className="font-bold text-[#f3efe6]">
                      Overall: {formatStopwatchDisplay(lap.overallTimeMs)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
