import React, { useState } from 'react';
import { Download, Check, Sparkles, Smartphone } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { useAppUpdate } from '../hooks/useAppUpdate';
import { PWAInstallModal } from './PWAInstallModal';
import { audioFX } from '../services/audio';
import { isNativeAndroidApp } from '../services/updateService';

export const PWAInstallButton: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const { updateAvailable, isDismissed, isAndroid } = useAppUpdate();
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);

  const hasPendingUpdate = updateAvailable && !isDismissed;
  const isRunningInInstalledApk = isNativeAndroidApp();
  const effectiveIsInstalled = isInstalled || isRunningInInstalledApk;

  const handleClick = async () => {
    audioFX.playClick();
    // Always open modal to allow Android APK update check, Smart Board selection, or installation
    setIsModalOpen(true);
  };

  return (
    <>
      <button
        onClick={handleClick}
        title={
          hasPendingUpdate
            ? 'A new version of NEXORA is ready! Click to update.'
            : effectiveIsInstalled
            ? 'NEXORA is installed on this device (Click for version status & Smart Board tools)'
            : isAndroid
            ? 'Download NEXORA Android APK'
            : 'Install NEXORA on Smart Board, Laptop, or Tablet'
        }
        className={`p-2 sm:px-3 sm:py-1.5 rounded-lg border text-xs font-hud font-semibold flex items-center gap-1.5 transition cursor-pointer ${
          hasPendingUpdate
            ? 'bg-gradient-to-r from-[#1f4f39] via-[#153929] to-[#171a1c] border-[#c9a24d] text-[#e0be6f] shadow-[0_0_15px_rgba(201,162,77,0.35)] animate-pulse'
            : effectiveIsInstalled
            ? 'bg-[#153929]/60 border-[#789c80]/35 text-[#9ab8a0] hover:bg-[#1f4f39]/70'
            : isAndroid
            ? 'bg-[#171a1c] border-[#c9a24d]/50 text-[#e0be6f] hover:border-[#e0be6f] hover:text-[#f3efe6] shadow-[0_0_12px_rgba(201,162,77,0.2)]'
            : isInstallable
            ? 'bg-gradient-to-r from-[#153929]/80 to-[#1f4f39]/80 border-[#c9a24d]/50 text-[#e0be6f] hover:border-[#e0be6f] hover:text-[#f3efe6] shadow-[0_0_12px_rgba(201,162,77,0.2)]'
            : 'bg-[#171a1c] border-[#2c3339] text-[#c9c2b6] hover:border-[#c9a24d]/50 hover:text-[#e0be6f]'
        }`}
        aria-label="Install or Update NEXORA"
      >
        {hasPendingUpdate ? (
          <>
            <Sparkles className="w-3.5 h-3.5 text-[#e0be6f] animate-spin" />
            <span className="font-hud font-bold text-[#f3efe6] tracking-wide">UPDATE</span>
          </>
        ) : effectiveIsInstalled ? (
          <>
            <Check className="w-3.5 h-3.5 text-[#9ab8a0]" />
            <span className="hidden lg:inline text-[11px] font-mono-code">INSTALLED</span>
          </>
        ) : isAndroid ? (
          <>
            <Smartphone className="w-3.5 h-3.5 text-[#e0be6f]" />
            <span className="hidden sm:inline">GET APK</span>
          </>
        ) : (
          <>
            <Download className="w-3.5 h-3.5 text-[#e0be6f] animate-bounce" />
            <span className="hidden sm:inline">INSTALL</span>
          </>
        )}
      </button>

      <PWAInstallModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        canDirectInstall={isInstallable}
        onDirectInstall={install}
        isInstalled={effectiveIsInstalled}
        isIOS={isIOS}
      />
    </>
  );
};
