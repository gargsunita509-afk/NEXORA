import { useState, useEffect, useCallback } from 'react';

export type DisplayModePreference = 'auto' | 'smartboard' | 'mobile';

export interface DeviceModeInfo {
  isMobileViewport: boolean;
  isLandscape: boolean;
  isTabletOrLarger: boolean;
  isDesktopSiteRequested: boolean;
  userPreference: DisplayModePreference;
  displayMode: DisplayModePreference;
  setDisplayMode: (mode: DisplayModePreference) => void;
  isOrbitalActive: boolean;
  needsRotationPrompt: boolean;
  requestSmartBoardMode: () => Promise<void>;
  toggleSmartBoardMode: () => Promise<void>;
  switchToMobileMode: () => Promise<void>;
  toggleFullscreen: () => Promise<void>;
  isFullscreen: boolean;
}

const PREF_KEY = 'nexora_display_mode';

function readInitialPreference(): DisplayModePreference {
  try {
    if (typeof localStorage !== 'undefined') {
      const saved = localStorage.getItem(PREF_KEY);
      if (saved === 'smartboard' || saved === 'mobile' || saved === 'auto') {
        return saved;
      }
    }
  } catch {}
  return 'auto';
}

let sharedPreference: DisplayModePreference = readInitialPreference();
const preferenceListeners = new Set<(mode: DisplayModePreference) => void>();

export function updateSharedDisplayMode(mode: DisplayModePreference): void {
  sharedPreference = mode;
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(PREF_KEY, mode);
    }
  } catch {}
  preferenceListeners.forEach((cb) => {
    try {
      cb(mode);
    } catch {}
  });
}

export function computeIsOrbitalActive(params: {
  width: number;
  height: number;
  userPreference: DisplayModePreference;
  isDesktopSiteRequested?: boolean;
}): boolean {
  const { width, height, userPreference, isDesktopSiteRequested = false } = params;
  if (userPreference === 'smartboard') {
    return true;
  }
  if (userPreference === 'mobile') {
    return false;
  }
  if (isDesktopSiteRequested || width >= 1024) {
    return true;
  }
  // Adaptive tablet threshold: wide/landscape tablets use orbital command center,
  // while portrait/compact tablets (768x1024) & all mobile screens (< 768px) stay in clean card layout.
  if (width >= 900 && height >= 560) {
    return true;
  }
  return false;
}

export function useDeviceMode(): DeviceModeInfo {
  const [viewport, setViewport] = useState({
    width: typeof window !== 'undefined' ? window.innerWidth : 1280,
    height: typeof window !== 'undefined' ? window.innerHeight : 800,
  });

  const [isFullscreen, setIsFullscreen] = useState<boolean>(() => {
    if (typeof document !== 'undefined') {
      return Boolean(document.fullscreenElement);
    }
    return false;
  });

  const [userPreference, setUserPreference] = useState<DisplayModePreference>(() => {
    sharedPreference = readInitialPreference();
    return sharedPreference;
  });

  // Subscribe to shared device-mode updates across App, Header, and DashboardModule
  useEffect(() => {
    const syncListener = (nextMode: DisplayModePreference) => {
      setUserPreference(nextMode);
    };
    preferenceListeners.add(syncListener);

    const handleStorage = (e: StorageEvent) => {
      if (e.key === PREF_KEY) {
        const fresh = readInitialPreference();
        sharedPreference = fresh;
        setUserPreference(fresh);
      }
    };
    window.addEventListener('storage', handleStorage);

    return () => {
      preferenceListeners.delete(syncListener);
      window.removeEventListener('storage', handleStorage);
    };
  }, []);

  // Track window resizing, orientation, and fullscreen changes
  useEffect(() => {
    const handleResize = () => {
      setViewport({
        width: window.innerWidth,
        height: window.innerHeight,
      });
      setIsFullscreen(Boolean(document.fullscreenElement));
    };

    const handleFullscreenChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };

    window.addEventListener('resize', handleResize);
    window.addEventListener('orientationchange', handleResize);
    document.addEventListener('fullscreenchange', handleFullscreenChange);

    return () => {
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('orientationchange', handleResize);
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
    };
  }, []);

  const isLandscape = viewport.width > viewport.height;
  const isTabletOrLarger = viewport.width >= 768;

  // Detection of mobile browser "Desktop Site" request
  const isDesktopSiteRequested = (() => {
    if (typeof navigator === 'undefined') return false;
    const hasTouch = (navigator.maxTouchPoints || 0) > 0;
    const isMobileUA = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
    return (hasTouch || isMobileUA) && viewport.width >= 980;
  })();

  const isMobileViewport = viewport.width < 768 && !isDesktopSiteRequested;

  const isOrbitalActive = computeIsOrbitalActive({
    width: viewport.width,
    height: viewport.height,
    userPreference,
    isDesktopSiteRequested,
  });

  // Never force portrait mobile devices into landscape orientation or block them with an overlay
  const needsRotationPrompt = false;

  const setDisplayMode = useCallback((mode: DisplayModePreference) => {
    updateSharedDisplayMode(mode);
  }, []);

  const requestSmartBoardMode = useCallback(async () => {
    updateSharedDisplayMode('smartboard');
  }, []);

  const toggleSmartBoardMode = useCallback(async () => {
    const nextIsOrbital = computeIsOrbitalActive({
      width: typeof window !== 'undefined' ? window.innerWidth : 1280,
      height: typeof window !== 'undefined' ? window.innerHeight : 800,
      userPreference: sharedPreference,
      isDesktopSiteRequested: false,
    });
    const newPref: DisplayModePreference = nextIsOrbital ? 'mobile' : 'smartboard';
    updateSharedDisplayMode(newPref);
  }, []);

  const switchToMobileMode = useCallback(async () => {
    updateSharedDisplayMode('mobile');
  }, []);

  const toggleFullscreen = useCallback(async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch (e) {
      console.warn('[Fullscreen API]', e);
    }
  }, []);

  return {
    isMobileViewport,
    isLandscape,
    isTabletOrLarger,
    isDesktopSiteRequested,
    userPreference,
    displayMode: userPreference,
    setDisplayMode,
    isOrbitalActive,
    needsRotationPrompt,
    requestSmartBoardMode,
    toggleSmartBoardMode,
    switchToMobileMode,
    toggleFullscreen,
    isFullscreen,
  };
}
