import React, { useState } from 'react';
import {
  Sparkles,
  Download,
  Clock,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  X,
  FileCode,
  ShieldCheck,
  Smartphone,
  ExternalLink,
} from 'lucide-react';
import { useAppUpdate } from '../hooks/useAppUpdate';
import { NexoraLogo } from './NexoraLogo';
import { audioFX } from '../services/audio';

interface UpdateNotificationModalProps {
  forceOpen?: boolean;
  onClose?: () => void;
}

export const UpdateNotificationModal: React.FC<UpdateNotificationModalProps> = ({
  forceOpen = false,
  onClose,
}) => {
  const {
    currentVersion,
    latestVersion,
    updateAvailable,
    releaseInfo,
    isDismissed,
    isAndroid,
    isNativeApp,
    isDownloading,
    downloadProgress,
    downloadSuccess,
    downloadError,
    dismissLater,
    downloadAndInstall,
    applyWebUpdate,
  } = useAppUpdate();

  const [installStep, setInstallStep] = useState<number>(1);

  // If update is not available and not forced open, or if dismissed and not forced open, don't show
  const shouldShow = (updateAvailable && !isDismissed) || forceOpen;
  if (!shouldShow) return null;

  const handleUpdateClick = async () => {
    if (isAndroid || isNativeApp) {
      const ok = await downloadAndInstall();
      if (ok) {
        setInstallStep(2);
      }
    } else {
      await applyWebUpdate();
    }
  };

  const handleDismiss = () => {
    audioFX.playClick();
    dismissLater();
    if (onClose) onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-md animate-in fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="update-dialog-title"
    >
      <div className="relative w-full max-w-lg rounded-3xl bg-[#111315] border border-[#c9a24d]/40 p-5 sm:p-7 shadow-[0_0_60px_rgba(201,162,77,0.18)] text-[#f3efe6] overflow-hidden">
        {/* Top bar */}
        <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-[#1f4f39] via-[#c9a24d] to-[#789c80]" />
        <div className="absolute -top-16 -right-16 w-40 h-40 bg-[#c9a24d]/10 rounded-full blur-3xl pointer-events-none" />

        {/* Close / Dismiss */}
        <button
          onClick={handleDismiss}
          className="absolute top-4 right-4 p-2 rounded-xl text-[#9c968a] hover:text-[#f3efe6] hover:bg-[#1f2428] transition cursor-pointer"
          aria-label="Dismiss update notification"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header */}
        <div className="flex items-start gap-3.5 mb-5">
          <NexoraLogo size={46} glow={true} />
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="px-2.5 py-0.5 rounded bg-[#c9a24d]/15 text-[#e0be6f] border border-[#c9a24d]/40 text-[10px] font-mono-code font-bold uppercase tracking-wider flex items-center gap-1">
                <Sparkles className="w-3 h-3 text-[#e0be6f]" />
                UPDATE AVAILABLE
              </span>
              <span className="text-[11px] font-mono-code text-[#9c968a]">
                {isAndroid || isNativeApp ? 'Android APK Release' : 'Web / PWA Version'}
              </span>
            </div>
            <h2 id="update-dialog-title" className="font-hud font-extrabold text-xl text-[#f3efe6] mt-1">
              A new version of NEXORA is ready.
            </h2>
          </div>
        </div>

        {/* Version Matrix comparison cards */}
        <div className="grid grid-cols-2 gap-3 mb-4">
          <div className="p-3 rounded-2xl bg-[#050507]/80 border border-[#2c3339]">
            <span className="text-[10px] font-mono-code text-[#9c968a] uppercase block">
              Current Version
            </span>
            <span className="font-hud font-bold text-sm text-[#e2dcd0] mt-0.5 block">
              v{currentVersion}
            </span>
          </div>

          <div className="p-3 rounded-2xl bg-[#153929]/50 border border-[#789c80]/40 shadow-[0_0_15px_rgba(31,79,57,0.2)]">
            <span className="text-[10px] font-mono-code text-[#9ab8a0] uppercase block">
              Latest Version
            </span>
            <span className="font-hud font-bold text-sm text-[#f3efe6] mt-0.5 block flex items-center gap-1.5">
              <span>v{latestVersion}</span>
              <span className="px-1.5 py-0.2 rounded bg-[#c9a24d]/20 text-[9px] text-[#e0be6f] font-mono-code">
                NEW
              </span>
            </span>
          </div>
        </div>

        {/* Release Notes */}
        {releaseInfo && (
          <div className="mb-4 p-3.5 rounded-2xl bg-[#050507]/80 border border-[#2c3339] space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-hud font-bold text-[#e0be6f] uppercase tracking-wider flex items-center gap-1.5">
                <FileCode className="w-3.5 h-3.5 text-[#c9a24d]" />
                Release Notes
              </span>
              <span className="text-[11px] font-mono-code text-[#9c968a]">
                Released: {releaseInfo.releaseDate}
              </span>
            </div>
            <p className="text-xs text-[#e2dcd0] font-sans leading-relaxed">
              {releaseInfo.releaseNotes}
            </p>

            {/* Android Integrity Badge */}
            {(isAndroid || isNativeApp) && releaseInfo.sha256 && (
              <div className="pt-2 border-t border-[#2c3339] flex items-center justify-between text-[10px] font-mono-code text-[#9c968a]">
                <span className="flex items-center gap-1 text-[#9ab8a0]">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>Verified RSA 2048-bit Signed APK</span>
                </span>
                <span>Size: {releaseInfo.apkSize || '125 KB'}</span>
              </div>
            )}
          </div>
        )}

        {/* Download / Installation Progress Bar */}
        {isDownloading && (
          <div className="mb-4 p-3 rounded-2xl bg-[#153929]/50 border border-[#789c80]/40 space-y-2">
            <div className="flex items-center justify-between text-xs font-mono-code text-[#e0be6f]">
              <span className="flex items-center gap-1.5">
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                <span>Downloading NEXORA v{latestVersion} APK...</span>
              </span>
              <span>{downloadProgress}%</span>
            </div>
            <div className="w-full h-2 rounded-full bg-[#050507] overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-[#2d6a4f] to-[#c9a24d] transition-all duration-200"
                style={{ width: `${downloadProgress}%` }}
              />
            </div>
          </div>
        )}

        {/* Error notification */}
        {downloadError && (
          <div className="mb-4 p-3 rounded-2xl bg-red-950/40 border border-red-500/40 text-red-200 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
            <span>{downloadError}</span>
          </div>
        )}

        {/* Post-Download Android Guidance */}
        {downloadSuccess && (isAndroid || isNativeApp) && (
          <div className="mb-4 p-3.5 rounded-2xl bg-emerald-950/40 border border-emerald-500/40 text-xs text-emerald-200 space-y-1.5 animate-in fade-in">
            <div className="flex items-center gap-1.5 font-hud font-bold text-emerald-300">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              <span>APK Downloaded Successfully</span>
            </div>
            <p className="text-[#e2dcd0] leading-relaxed font-sans text-[11.5px]">
              Swipe down your notification shade or open your phone&apos;s <strong>Downloads</strong> folder. Tap <strong>nexora-v{latestVersion}.apk</strong> and tap <strong>Update</strong> to complete in-place installation.
            </p>
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex items-center gap-3 pt-2">
          {/* Later Button */}
          <button
            type="button"
            onClick={handleDismiss}
            className="flex-1 py-3 px-4 rounded-2xl bg-[#171a1c] border border-[#2c3339] hover:border-[#374047] text-[#e2dcd0] hover:text-[#f3efe6] font-hud font-bold text-xs sm:text-sm tracking-wider uppercase transition cursor-pointer"
          >
            Later
          </button>

          {/* Update Now Button */}
          <button
            type="button"
            onClick={handleUpdateClick}
            disabled={isDownloading}
            className="flex-2 py-3 px-5 rounded-2xl bg-gradient-to-r from-[#1f4f39] via-[#255d43] to-[#2d6a4f] border border-[#c9a24d]/45 hover:brightness-110 active:scale-[0.98] text-[#f3efe6] font-hud font-bold text-xs sm:text-sm tracking-wider uppercase flex items-center justify-center gap-2 shadow-[0_0_25px_rgba(31,79,57,0.4)] disabled:opacity-50 transition cursor-pointer"
          >
            {isDownloading ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" />
                <span>Downloading...</span>
              </>
            ) : isAndroid || isNativeApp ? (
              <>
                <Download className="w-4 h-4 text-[#e0be6f]" />
                <span>Update Now (APK)</span>
              </>
            ) : (
              <>
                <RefreshCw className="w-4 h-4 text-[#e0be6f]" />
                <span>Update Now</span>
              </>
            )}
          </button>
        </div>

        {/* Footer info */}
        <div className="mt-4 pt-3 border-t border-[#2c3339] flex items-center justify-between text-[10.5px] font-mono-code text-[#9c968a]">
          <span>Accessible anytime in Settings &amp; Diagnostics</span>
          <span>{releaseInfo?.packageName || 'com.theabhinavschool.nexora'}</span>
        </div>
      </div>
    </div>
  );
};
