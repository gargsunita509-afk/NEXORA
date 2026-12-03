import React, { useState, useEffect } from 'react';
import {
  ShieldCheck,
  CheckCircle,
  XCircle,
  X,
  RefreshCw,
  Smartphone,
  Download,
  FileCode,
  AlertCircle,
  CheckCircle2,
  Sparkles,
  SlidersHorizontal,
} from 'lucide-react';
import { runAllVerificationTests, TestResult } from '../utils/tests';
import { audioFX } from '../services/audio';
import { useAppUpdate } from '../hooks/useAppUpdate';

interface DiagnosticsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenPTMManagement?: () => void;
}

export const DiagnosticsModal: React.FC<DiagnosticsModalProps> = ({
  isOpen,
  onClose,
  onOpenPTMManagement,
}) => {
  const [activeTab, setActiveTab] = useState<'tests' | 'apk'>('tests');
  const [isRunning, setIsRunning] = useState(false);
  const [results, setResults] = useState<TestResult[]>([]);
  const [lastRunTime, setLastRunTime] = useState<string | null>(null);
  const [hasManuallyChecked, setHasManuallyChecked] = useState(false);

  const {
    status,
    checkedAt,
    checkError,
    currentVersion,
    currentVersionCode,
    latestVersion,
    latestVersionCode,
    updateAvailable,
    releaseInfo,
    checkForUpdates,
    isChecking,
    downloadAndInstall,
    applyWebUpdate,
    isDownloading,
    downloadProgress,
    downloadSuccess,
    downloadError,
  } = useAppUpdate();

  const executeTests = async () => {
    setIsRunning(true);
    audioFX.playClick();
    try {
      const res = await runAllVerificationTests();
      setResults(res);
      setLastRunTime(new Date().toLocaleTimeString());
      const allPassed = res.every((r) => r.passed);
      if (allPassed) {
        audioFX.playSuccess();
      } else {
        audioFX.playError();
      }
    } finally {
      setIsRunning(false);
    }
  };

  useEffect(() => {
    if (isOpen && results.length === 0) {
      executeTests();
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const total = results.length;
  const passed = results.filter((r) => r.passed).length;
  const failed = total - passed;

  const handleManualUpdateCheck = async () => {
    setHasManuallyChecked(true);
    await checkForUpdates(true);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200">
      <div className="relative w-full max-w-3xl max-h-[90vh] flex flex-col rounded-2xl jarvis-panel border border-[#c9a24d]/40 p-4 sm:p-6 shadow-[0_0_50px_rgba(201,162,77,0.18)]">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-[#2c3339]">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-[#153929]/70 text-[#e0be6f] border border-[#789c80]/35">
              <ShieldCheck className="w-6 h-6 animate-pulse" />
            </div>
            <div>
              <h3 className="font-hud font-bold text-lg sm:text-xl text-[#f3efe6]">
                CLASS OS VERIFICATION &amp; RELEASES
              </h3>
              <p className="text-xs text-[#9c968a] font-sans">
                System Integrity Verification • Official APK &amp; Update Status
              </p>
            </div>
          </div>
          <button
            onClick={() => {
              audioFX.playClick();
              onClose();
            }}
            className="p-2 rounded-lg text-[#9c968a] hover:text-[#f3efe6] hover:bg-[#1f2428] transition cursor-pointer"
            aria-label="Close diagnostics"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Sub-tabs */}
        <div className="flex items-center gap-2 mt-3 pb-2 border-b border-[#2c3339]">
          <button
            onClick={() => {
              audioFX.playClick();
              setActiveTab('tests');
            }}
            className={`px-3 py-1.5 rounded-lg font-hud text-xs font-bold transition cursor-pointer ${
              activeTab === 'tests'
                ? 'bg-[#c9a24d] text-[#050507] shadow-md'
                : 'text-[#9c968a] hover:text-[#f3efe6]'
            }`}
          >
            CORE VERIFICATION ({passed}/{total || 40})
          </button>
          <button
            onClick={() => {
              audioFX.playClick();
              setActiveTab('apk');
            }}
            className={`px-3 py-1.5 rounded-lg font-hud text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'apk'
                ? 'bg-[#c9a24d] text-[#050507] shadow-md'
                : 'text-[#9c968a] hover:text-[#f3efe6]'
            }`}
          >
            <Smartphone className="w-3.5 h-3.5" />
            <span>ANDROID APK &amp; UPDATES</span>
          </button>
        </div>

        {/* TAB 1: TESTS */}
        {activeTab === 'tests' && (
          <div className="flex-1 flex flex-col min-h-0">
            {/* Status Bar */}
            <div className="mt-3 p-3 rounded-xl bg-[#111315] border border-[#2c3339] flex flex-wrap items-center justify-between gap-3 text-xs font-mono-code shrink-0">
              <div className="flex items-center gap-4">
                <span className="text-[#e2dcd0]">
                  Total Tests: <strong className="text-[#f3efe6]">{total || 40}</strong>
                </span>
                <span className="text-emerald-400">
                  Passed: <strong>{passed}</strong>
                </span>
                {failed > 0 && (
                  <span className="text-red-400">
                    Failed: <strong>{failed}</strong>
                  </span>
                )}
                {lastRunTime && (
                  <span className="text-[#9c968a] hidden sm:inline">
                    Last Run: {lastRunTime}
                  </span>
                )}
              </div>

              <button
                onClick={executeTests}
                disabled={isRunning}
                className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#153929]/70 hover:bg-[#1f4f39] border border-[#789c80]/40 text-[#9ab8a0] hover:text-[#f3efe6] font-semibold transition cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isRunning ? 'animate-spin' : ''}`} />
                <span>{isRunning ? 'Verifying...' : 'Re-Run All Checks'}</span>
              </button>
            </div>

            {/* Test List */}
            <div className="mt-3 flex-1 overflow-y-auto space-y-2 pr-1">
              {results.map((res) => (
                <div
                  key={res.id}
                  className={`p-3 rounded-xl border flex items-start justify-between gap-3 transition ${
                    res.passed
                      ? 'bg-[#111315]/90 border-[#2c3339] hover:border-[#789c80]/40'
                      : 'bg-red-950/30 border-red-500/40'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <div className="mt-0.5">
                      {res.passed ? (
                        <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0" />
                      ) : (
                        <XCircle className="w-4 h-4 text-red-400 shrink-0" />
                      )}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-[#f3efe6] font-hud">
                          #{res.id} {res.name}
                        </span>
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#171a1c] border border-[#2c3339] text-[#e0be6f] font-mono-code">
                          {res.category}
                        </span>
                      </div>
                      <p
                        className={`text-xs mt-0.5 font-sans ${
                          res.passed ? 'text-[#9c968a]' : 'text-red-300 font-medium'
                        }`}
                      >
                        {res.message}
                      </p>
                    </div>
                  </div>

                  <div className="text-[11px] font-mono-code text-[#9c968a] shrink-0">
                    {res.durationMs}ms
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 2: ANDROID APK & RELEASES */}
        {activeTab === 'apk' && (
          <div className="flex-1 overflow-y-auto mt-3 space-y-4 pr-1">
            {/* Live APK Status */}
            <div className="p-4 rounded-xl bg-[#050507]/85 border border-[#c9a24d]/30 space-y-3.5">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div>
                  <h4 className="font-hud font-bold text-sm text-[#f3efe6]">
                    Official Android Release APK
                  </h4>
                  <p className="text-[11px] font-mono-code text-[#e0be6f]">
                    Application ID: com.theabhinavschool.nexora
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-1 rounded-lg bg-[#111315] text-[#e2dcd0] border border-[#2c3339] font-mono-code text-xs">
                    Installed: v{currentVersion} (Code {currentVersionCode})
                  </span>
                  <span className="px-2.5 py-1 rounded-lg bg-[#153929]/70 text-[#9ab8a0] border border-[#789c80]/40 font-mono-code text-xs font-bold">
                    Latest: v{latestVersion} (Code {latestVersionCode})
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs font-mono-code">
                <div className="p-2.5 rounded-lg bg-[#111315] border border-[#2c3339]">
                  <span className="text-[10px] text-[#9c968a] block">APK Size</span>
                  <strong className="text-[#f3efe6]">{releaseInfo?.apkSize || '605K'}</strong>
                </div>
                <div className="p-2.5 rounded-lg bg-[#111315] border border-[#2c3339]">
                  <span className="text-[10px] text-[#9c968a] block">Sign Scheme</span>
                  <strong className="text-[#9ab8a0]">v1 + v2 + v3</strong>
                </div>
                <div className="p-2.5 rounded-lg bg-[#111315] border border-[#2c3339]">
                  <span className="text-[10px] text-[#9c968a] block">Target SDK</span>
                  <strong className="text-[#f3efe6]">API 33 (Android 13)</strong>
                </div>
                <div className="p-2.5 rounded-lg bg-[#111315] border border-[#2c3339]">
                  <span className="text-[10px] text-[#9c968a] block">Min SDK</span>
                  <strong className="text-[#f3efe6]">API 21 (Android 5.0)</strong>
                </div>
              </div>

              {/* SHA-256 */}
              {releaseInfo?.sha256 && (
                <div className="text-[10px] font-mono-code text-[#9c968a] bg-[#050507]/60 p-2.5 rounded-lg border border-[#2c3339]">
                  <span className="text-[#e0be6f] font-bold">SHA-256: </span>
                  <span className="text-[#e2dcd0] break-all select-all font-mono">
                    {releaseInfo.sha256}
                  </span>
                </div>
              )}

              {/* Download Progress */}
              {isDownloading && (
                <div className="p-3 rounded-xl bg-[#153929]/50 border border-[#789c80]/40 space-y-1.5">
                  <div className="flex items-center justify-between text-xs font-mono-code text-[#e0be6f]">
                    <span className="flex items-center gap-1.5">
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      <span>Downloading NEXORA v{latestVersion} APK...</span>
                    </span>
                    <span>{downloadProgress}%</span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-[#111315] overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-[#2d6a4f] to-[#c9a24d] transition-all duration-150"
                      style={{ width: `${downloadProgress}%` }}
                    />
                  </div>
                </div>
              )}

              {/* Download Success Feedback */}
              {downloadSuccess && (
                <div className="p-3 rounded-xl bg-emerald-950/50 border border-emerald-500/50 text-xs text-emerald-200 flex items-start gap-2.5 animate-in fade-in">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  <div>
                    <strong className="font-hud font-bold text-[#f3efe6] block">
                      APK Download Complete (v{latestVersion})
                    </strong>
                    <span>
                      Open your device notifications or <strong>Downloads</strong> folder, tap{' '}
                      <strong>nexora-v{latestVersion}.apk</strong>, and confirm <strong>Install / Update</strong>. Because it uses the same package ID and signing certificate with versionCode {latestVersionCode}, Android upgrades your existing app in-place without erasing data.
                    </span>
                  </div>
                </div>
              )}

              {/* Download Error Feedback */}
              {downloadError && (
                <div className="p-3 rounded-xl bg-red-950/50 border border-red-500/50 text-xs text-red-200 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
                    <span>{downloadError}</span>
                  </div>
                  <button
                    onClick={downloadAndInstall}
                    className="px-2.5 py-1 rounded bg-red-500/20 hover:bg-red-500/30 border border-red-400/40 text-red-200 font-hud text-[10px] font-bold uppercase shrink-0 cursor-pointer"
                  >
                    Retry Download
                  </button>
                </div>
              )}

              {/* Primary Action Buttons */}
              <div className="flex items-center gap-2 pt-1">
                <button
                  onClick={downloadAndInstall}
                  disabled={isDownloading}
                  className="flex-1 py-2.5 px-3 rounded-lg bg-[#c9a24d] hover:bg-[#e0be6f] disabled:opacity-50 text-[#050507] font-hud text-xs font-bold flex items-center justify-center gap-2 transition cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>
                    {isDownloading
                      ? `Downloading (${downloadProgress}%)...`
                      : `Download Latest APK (v${latestVersion})`}
                  </span>
                </button>
                <button
                  onClick={handleManualUpdateCheck}
                  disabled={isChecking}
                  className="py-2.5 px-4 rounded-lg bg-[#111315] border border-[#789c80]/40 hover:border-[#c9a24d] text-[#9ab8a0] hover:text-[#f3efe6] disabled:opacity-50 font-hud text-xs font-bold flex items-center gap-1.5 transition cursor-pointer"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isChecking ? 'animate-spin' : ''}`} />
                  <span>{isChecking ? 'Checking...' : 'Check Updates'}</span>
                </button>
              </div>

              {/* Real-Time Update Check Result Banner */}
              {isChecking && (
                <div className="p-3 rounded-xl bg-[#153929]/45 border border-[#789c80]/40 text-xs text-[#e2dcd0] flex items-center gap-2.5 animate-in fade-in">
                  <RefreshCw className="w-4 h-4 text-[#e0be6f] animate-spin shrink-0" />
                  <span>Contacting release server and comparing installed version (v{currentVersion})...</span>
                </div>
              )}

              {!isChecking && status === 'error' && checkError && (
                <div className="p-3.5 rounded-xl bg-red-950/50 border border-red-500/50 text-xs text-red-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 animate-in fade-in">
                  <div className="flex items-start gap-2.5">
                    <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                    <div>
                      <strong className="font-hud font-bold text-[#f3efe6] block">
                        Update Check Failed
                      </strong>
                      <span className="text-red-200">{checkError}</span>
                    </div>
                  </div>
                  <button
                    onClick={handleManualUpdateCheck}
                    className="px-3 py-1.5 rounded-lg bg-red-500/20 hover:bg-red-500/30 border border-red-400/50 text-white font-hud text-xs font-bold uppercase shrink-0 cursor-pointer flex items-center gap-1.5 self-start sm:self-center"
                  >
                    <RefreshCw className="w-3 h-3" />
                    <span>Retry</span>
                  </button>
                </div>
              )}

              {!isChecking && status === 'update_available' && updateAvailable && (
                <div className="p-4 rounded-xl bg-[#153929]/50 border border-[#c9a24d]/50 text-xs text-[#f3efe6] space-y-2.5 animate-in fade-in">
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <span className="font-hud font-bold text-sm text-[#e0be6f] flex items-center gap-1.5">
                      <Sparkles className="w-4 h-4 text-[#e0be6f]" />
                      <span>Update Available: v{latestVersion} (Build {latestVersionCode})</span>
                    </span>
                    {checkedAt && (
                      <span className="text-[10px] font-mono-code text-[#9c968a]">
                        Checked at {checkedAt}
                      </span>
                    )}
                  </div>
                  {releaseInfo?.releaseNotes && (
                    <p className="text-[#e2dcd0] font-sans leading-relaxed">
                      {releaseInfo.releaseNotes}
                    </p>
                  )}
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <button
                      onClick={downloadAndInstall}
                      disabled={isDownloading}
                      className="px-3.5 py-2 rounded-lg bg-[#c9a24d] hover:bg-[#e0be6f] text-[#050507] font-hud text-xs font-bold flex items-center gap-1.5 transition cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Download Update APK (v{latestVersion})</span>
                    </button>
                    <button
                      onClick={applyWebUpdate}
                      className="px-3.5 py-2 rounded-lg bg-[#111315] border border-[#789c80]/40 hover:border-[#c9a24d] text-[#9ab8a0] font-hud text-xs font-bold flex items-center gap-1.5 transition cursor-pointer"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span>Reload Web App</span>
                    </button>
                  </div>
                </div>
              )}

              {!isChecking && status === 'up_to_date' && !updateAvailable && (hasManuallyChecked || checkedAt) && (
                <div className="p-3.5 rounded-xl bg-emerald-950/40 border border-emerald-500/40 text-xs text-emerald-200 flex items-start gap-2.5 animate-in fade-in">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  <div className="flex-1">
                    <div className="flex items-center justify-between flex-wrap gap-2">
                      <strong className="font-hud font-bold text-[#f3efe6]">
                        You&apos;re using the latest version.
                      </strong>
                      {checkedAt && (
                        <span className="text-[10px] font-mono-code text-emerald-300/80">
                          Checked at {checkedAt}
                        </span>
                      )}
                    </div>
                    <p className="text-[#e2dcd0] mt-0.5 font-mono-code text-[11px]">
                      Installed: v{currentVersion} (Build {currentVersionCode}) • Latest Published: v{latestVersion} (Build {latestVersionCode})
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* Release Notes & Upgrade Compatibility Information */}
            {releaseInfo && (
              <div className="p-4 rounded-xl bg-[#050507]/85 border border-[#2c3339] space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-hud font-bold text-[#e0be6f] uppercase tracking-wider flex items-center gap-1.5">
                    <FileCode className="w-3.5 h-3.5 text-[#c9a24d]" />
                    <span>Published Release Notes (v{releaseInfo.version})</span>
                  </span>
                  <span className="text-[11px] font-mono-code text-[#9c968a]">
                    Released: {releaseInfo.releaseDate}
                  </span>
                </div>
                <p className="text-xs text-[#e2dcd0] font-sans leading-relaxed">
                  {releaseInfo.releaseNotes}
                </p>
                <div className="pt-2 border-t border-[#2c3339] text-[11px] text-[#9c968a] font-sans">
                  <strong className="text-[#e2dcd0]">In-Place Android Upgrade Note:</strong> If you previously installed an older APK (such as v1.0.0), download the latest APK above and tap <strong>Install / Update</strong> when Android prompts for confirmation. Because it shares the same package ID (<code className="text-[#e0be6f]">com.theabhinavschool.nexora</code>) and signing key with a higher version code, Android updates your existing app without losing saved data.
                </div>
              </div>
            )}
          </div>
        )}

        {/* Footer */}
        <div className="mt-4 pt-3 border-t border-[#2c3339] flex items-center justify-between gap-2 flex-wrap shrink-0">
          <div className="flex items-center gap-3 flex-wrap">
            <span className="text-[11px] font-mono-code text-[#9c968a]">
              NEXORA Verification &amp; Release Monitor • The Abhinav School
            </span>
            {onOpenPTMManagement && (
              <button
                type="button"
                onClick={() => {
                  audioFX.playClick();
                  onClose();
                  onOpenPTMManagement();
                }}
                data-testid="diagnostics-ptm-settings-btn"
                className="px-2.5 py-1 rounded-lg bg-[#171a1c] border border-[#2c3339] hover:border-[#c9a24d]/50 text-[#9c968a] hover:text-[#e0be6f] text-[11px] font-mono-code flex items-center gap-1.5 transition cursor-pointer"
              >
                <SlidersHorizontal className="w-3 h-3" />
                <span>PTM Settings</span>
              </button>
            )}
          </div>
          <button
            onClick={() => {
              audioFX.playClick();
              onClose();
            }}
            className="px-4 py-2 rounded-xl bg-[#171a1c] border border-[#c9a24d]/40 text-[#e0be6f] font-hud text-xs font-bold hover:bg-[#1f2428] transition cursor-pointer"
          >
            DISMISS
          </button>
        </div>
      </div>
    </div>
  );
};
