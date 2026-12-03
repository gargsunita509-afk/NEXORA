import React, { useState, useEffect } from 'react';
import { NavModule, StaffUser } from './types';
import { Header } from './components/Header';
import { Navigation } from './components/Navigation';
import { Footer } from './components/Footer';
import { WelcomeAnimation } from './components/WelcomeAnimation';
import { PresentationMode } from './components/PresentationMode';
import { BackupModal } from './components/BackupModal';
import { DiagnosticsModal } from './components/DiagnosticsModal';
import { OfflineBanner } from './components/OfflineBanner';
import { UpdateNotificationModal } from './components/UpdateNotificationModal';
import { OfflineWarningModal } from './components/OfflineWarningModal';
import { UniversalBackButton } from './components/UniversalBackButton';
import { StaffAuthModal } from './components/StaffAuthModal';
import { BackgroundStudioModal } from './components/BackgroundStudioModal';
import { PTMManagementModal } from './components/PTMManagementModal';
import { syncService } from './services/syncService';
import { staffContentService } from './services/staffContentService';
import { backgroundService, BackgroundConfig } from './services/backgroundService';
import {
  themeService,
  ThemeConfig,
  applyThemeToDocument,
} from './services/themeService';

// Modules
import { DashboardModule } from './components/modules/DashboardModule';
import { TimetableModule } from './components/modules/TimetableModule';
import { YouTubeModule } from './components/modules/YouTubeModule';
import { SketchboardModule } from './components/modules/SketchboardModule';
import { DiaryModule } from './components/modules/DiaryModule';
import { QuickNotesModule } from './components/modules/QuickNotesModule';
import { TimerModule } from './components/modules/TimerModule';
import { QuizArenaModule } from './components/modules/QuizArenaModule';
import { GamesModule } from './components/modules/GamesModule';
import { GeminiModule } from './components/modules/GeminiModule';
import { ClassIntroModule } from './components/modules/ClassIntroModule';
import { CalculatorModule } from './components/modules/CalculatorModule';
import { PTMModule } from './components/modules/PTMModule';
import { FullScreenModuleHeader } from './components/dashboard/FullScreenModuleHeader';
import { useDeviceMode } from './hooks/useDeviceMode';

const MODULE_TITLES: Record<string, string> = {
  dashboard: 'NEXORA Command Center',
  timetable: 'Class Timetable',
  notes: 'Digital Sketchboard',
  calculator: 'Scientific Calculator',
  quiz: 'Quiz Arena & Papers',
  gemini: 'NEXSOLVE',
  games: 'Retro Arcade Lounge',
  timer: 'Study Focus Timer',
  youtube: 'YouTube Gateway',
  intro: 'Class Showcase',
  diary: 'Class Diary',
  quick_notes: 'Staff Quick Notes',
  ptm: 'PTM — Parent-Teacher Meeting',
};

const POSITION_MAP: Record<BackgroundConfig['position'], string> = {
  center: 'center center',
  top: 'center top',
  bottom: 'center bottom',
  left: 'left center',
  right: 'right center',
};

export default function App() {
  const [showWelcome, setShowWelcome] = useState<boolean>(() => {
    try {
      const shown = sessionStorage.getItem('class_os_welcome_shown');
      return !shown;
    } catch {
      return true;
    }
  });

  const [activeModule, setActiveModule] = useState<NavModule>('dashboard');
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const { isOrbitalActive } = useDeviceMode();

  // Global Theme Studio & Custom Background State (persisted locally + synced with backend)
  const [themeConfig, setThemeConfig] = useState<ThemeConfig>(() => themeService.getConfig());
  const [bgConfig, setBgConfig] = useState<BackgroundConfig>(() => backgroundService.getConfig());
  const [isBackgroundStudioOpen, setIsBackgroundStudioOpen] = useState(false);

  // Staff Authentication state (Teacher/In-Charge & Developer)
  const [staffUser, setStaffUser] = useState<StaffUser | null>(
    staffContentService.getCurrentStaffUser()
  );
  const [isStaffPortalOpen, setIsStaffPortalOpen] = useState(false);
  const [staffPortalTab, setStaffPortalTab] = useState<
    'login' | 'manage_accounts' | 'manage_teachers' | 'manage_characters'
  >('login');
  const [pendingProtectedModule, setPendingProtectedModule] =
    useState<NavModule | null>(null);

  // Modals state
  const [isPresentationMode, setIsPresentationMode] = useState(false);
  const [isBackupModalOpen, setIsBackupModalOpen] = useState(false);
  const [isDiagnosticsOpen, setIsDiagnosticsOpen] = useState(false);
  const [isPTMManagementOpen, setIsPTMManagementOpen] = useState(false);
  const [offlineBlockedFeature, setOfflineBlockedFeature] = useState<string | null>(null);

  useEffect(() => {
    syncService.syncPendingAttempts();
    staffContentService.checkAuthStatus();

    const unsubBg = backgroundService.subscribe((nextBg) => {
      setBgConfig(nextBg);
    });
    const unsubTheme = themeService.subscribe((nextTheme) => {
      setThemeConfig(nextTheme);
    });

    backgroundService.hydrateLocalImage().then((localBg) => {
      setBgConfig(localBg);
    });

    const unsubStaff = staffContentService.subscribe(() => {
      const current = staffContentService.getCurrentStaffUser();
      setStaffUser(current);
      if (!current) {
        setActiveModule((prev) =>
          prev === 'diary' || prev === 'quick_notes' ? 'dashboard' : prev
        );
      }
    });

    return () => {
      unsubBg();
      unsubTheme();
      unsubStaff();
    };
  }, []);

  useEffect(() => {
    applyThemeToDocument(themeConfig, bgConfig);
  }, [themeConfig, bgConfig]);

  // Guard against direct URL hash attempts (#diary, #quick_notes)
  useEffect(() => {
    const handleHashCheck = () => {
      const hash = window.location.hash.replace(/^#\/?/, '').toLowerCase();
      if (hash === 'diary' || hash === 'quick_notes') {
        if (typeof window !== 'undefined' && window.location.hash) {
          window.history.replaceState(null, '', window.location.pathname);
        }
        setActiveModule('dashboard');
      }
    };
    handleHashCheck();
    window.addEventListener('hashchange', handleHashCheck);
    return () => window.removeEventListener('hashchange', handleHashCheck);
  }, []);

  const handleWelcomeComplete = () => {
    setShowWelcome(false);
    try {
      sessionStorage.setItem('class_os_welcome_shown', 'true');
    } catch {}
  };

  const handleSelectModule = (mod: NavModule) => {
    if (mod === 'diagnostics') {
      setIsDiagnosticsOpen(true);
      return;
    }

    if (mod === 'diary' || mod === 'quick_notes') {
      if (!staffContentService.isStaffAuthenticated()) {
        setPendingProtectedModule(mod);
        setStaffPortalTab('login');
        setIsStaffPortalOpen(true);
        return;
      }
    }

    if (
      (mod === 'youtube' || mod === 'gemini') &&
      typeof navigator !== 'undefined' &&
      !navigator.onLine
    ) {
      setOfflineBlockedFeature(mod === 'youtube' ? 'YouTube Streaming' : 'NEXSOLVE AI');
      return;
    }

    setActiveModule(mod);
  };

  const isStaffAuthorized = Boolean(
    staffUser &&
      (staffUser.role === 'teacher_in_charge' || staffUser.role === 'developer')
  );

  const renderModuleContent = () => {
    switch (activeModule) {
      case 'dashboard':
        return (
          <DashboardModule
            onNavigate={handleSelectModule}
            staffUser={staffUser}
            onOpenStaffPortal={() => {
              setStaffPortalTab('login');
              setIsStaffPortalOpen(true);
            }}
            onOpenDiagnostics={() => setIsDiagnosticsOpen(true)}
            onToggleSidebar={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            onOpenBackgroundStudio={() => setIsBackgroundStudioOpen(true)}
          />
        );
      case 'timetable':
        return <TimetableModule />;
      case 'youtube':
        return <YouTubeModule />;
      case 'notes':
        return <SketchboardModule />;
      case 'diary':
        return isStaffAuthorized ? (
          <DiaryModule />
        ) : (
          <DashboardModule
            onNavigate={handleSelectModule}
            staffUser={staffUser}
            onOpenStaffPortal={() => setIsStaffPortalOpen(true)}
            onOpenBackgroundStudio={() => setIsBackgroundStudioOpen(true)}
          />
        );
      case 'quick_notes':
        return isStaffAuthorized ? (
          <QuickNotesModule />
        ) : (
          <DashboardModule
            onNavigate={handleSelectModule}
            staffUser={staffUser}
            onOpenStaffPortal={() => setIsStaffPortalOpen(true)}
            onOpenBackgroundStudio={() => setIsBackgroundStudioOpen(true)}
          />
        );
      case 'timer':
        return <TimerModule />;
      case 'quiz':
        return <QuizArenaModule />;
      case 'games':
        return <GamesModule />;
      case 'gemini':
        return <GeminiModule />;
      case 'intro':
        return (
          <ClassIntroModule
            staffUser={staffUser}
            onOpenManageCharacters={() => {
              setStaffPortalTab('manage_characters');
              setIsStaffPortalOpen(true);
            }}
          />
        );
      case 'calculator':
        return <CalculatorModule />;
      case 'ptm':
        return <PTMModule onBackToHub={() => handleSelectModule('dashboard')} />;
      default:
        return (
          <DashboardModule
            onNavigate={handleSelectModule}
            staffUser={staffUser}
            onOpenStaffPortal={() => setIsStaffPortalOpen(true)}
            onOpenBackgroundStudio={() => setIsBackgroundStudioOpen(true)}
          />
        );
    }
  };

  const resolvedBgImage =
    bgConfig.mode === 'image'
      ? backgroundService.getResolvedImageUrl(bgConfig.imageUrl)
      : null;

  const activeBackdropColor =
    bgConfig.mode === 'solid' && bgConfig.solidColor
      ? bgConfig.solidColor
      : themeConfig.backgroundColor;

  return (
    <div
      className="min-h-[100dvh] w-full max-w-full overflow-x-clip print:bg-white print:min-h-0 print:h-auto print:text-slate-900 flex flex-col font-sans relative selection:bg-[var(--nexora-accent,#c9a24d)] selection:text-[var(--nexora-on-accent,#050507)]"
      style={{
        backgroundColor: activeBackdropColor,
        color: 'var(--nexora-text-primary, #f3efe6)',
      }}
    >
      {/* Global Custom Background Render Layer */}
      <div
        aria-hidden="true"
        className="fixed inset-0 z-0 pointer-events-none no-print print:hidden overflow-hidden"
        style={{
          backgroundColor: activeBackdropColor,
        }}
      >
        {resolvedBgImage && (
          <div
            className="absolute inset-0 transition-opacity duration-300"
            style={{
              backgroundImage: `url("${resolvedBgImage}")`,
              backgroundRepeat: 'no-repeat',
              backgroundSize: bgConfig.fit === 'center' ? 'auto' : bgConfig.fit,
              backgroundPosition: POSITION_MAP[bgConfig.position] || 'center center',
              filter: `brightness(${bgConfig.brightness}%)`,
            }}
          />
        )}
        {bgConfig.mode !== 'default' && bgConfig.overlayOpacity > 0 && (
          <div
            className="absolute inset-0"
            style={{
              backgroundColor: `rgba(5, 5, 7, ${Math.min(0.95, Math.max(0, bgConfig.overlayOpacity / 100))})`,
            }}
          />
        )}
      </div>

      {/* Cinematic Welcome Animation (Runs once on first load) */}
      {showWelcome && <WelcomeAnimation onComplete={handleWelcomeComplete} />}

      {/* Main Persistent Header (Mobile & non-orbital layouts) */}
      {!isOrbitalActive && (
        <div className="no-print print:hidden relative z-30">
          <Header
            currentModule={activeModule}
            isPresentationMode={isPresentationMode}
            onTogglePresentation={() => setIsPresentationMode(!isPresentationMode)}
            onOpenBackup={() => setIsBackupModalOpen(true)}
            onOpenDiagnostics={() => setIsDiagnosticsOpen(true)}
            isMobileMenuOpen={isMobileMenuOpen}
            onToggleMobileMenu={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            staffUser={staffUser}
            onOpenStaffPortal={() => setIsStaffPortalOpen(true)}
            onOpenBackgroundStudio={() => setIsBackgroundStudioOpen(true)}
          />
        </div>
      )}

      {/* Full-Screen Module Header for Orbital / Smart Board Mode */}
      {isOrbitalActive && activeModule !== 'dashboard' && (
        <FullScreenModuleHeader
          moduleTitle={MODULE_TITLES[activeModule] || activeModule}
          onGoHome={() => handleSelectModule('dashboard')}
          isPresentationMode={isPresentationMode}
          onTogglePresentation={() => setIsPresentationMode(!isPresentationMode)}
          onToggleSidebar={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
          onOpenBackgroundStudio={() => setIsBackgroundStudioOpen(true)}
        />
      )}

      {/* Main Application Body */}
      <div className="flex-1 flex w-full relative print:block print:w-full">
        {/* Navigation Sidebar (Fixed overlay drawerOnly in Orbital/Smart Board mode so modules get 100% width) */}
        <div className="no-print print:hidden">
          <Navigation
            activeModule={activeModule}
            onSelectModule={handleSelectModule}
            isCollapsed={isSidebarCollapsed}
            onToggleCollapse={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
            isMobileOpen={isMobileMenuOpen}
            onCloseMobile={() => setIsMobileMenuOpen(false)}
            staffUser={staffUser}
            onOpenStaffPortal={() => setIsStaffPortalOpen(true)}
            drawerOnly={isOrbitalActive}
            onOpenBackgroundStudio={() => setIsBackgroundStudioOpen(true)}
            onOpenPTMManagement={() => setIsPTMManagementOpen(true)}
          />
        </div>

        {/* Dynamic Content Workspace */}
        <main
          className={`flex-1 min-w-0 w-full max-w-full print:p-0 print:m-0 print:max-w-none print:w-full print:pb-0 print:border-none print:shadow-none ${
            isOrbitalActive && activeModule === 'dashboard'
              ? 'p-0 m-0 w-full max-w-none pb-0'
              : isOrbitalActive
              ? 'p-3 sm:p-5 md:p-6 w-full max-w-[1920px] mx-auto pb-12'
              : 'p-3 sm:p-6 md:p-8 max-w-7xl mx-auto w-full pb-[calc(5.25rem+env(safe-area-inset-bottom))] md:pb-12'
          }`}
        >
          {!isOrbitalActive && activeModule !== 'dashboard' && (
            <div className="no-print print:hidden mb-4 sm:mb-6">
              <UniversalBackButton
                label="BACK TO COMMAND CENTER"
                sublabel={`Current Workspace: ${(MODULE_TITLES[activeModule] || activeModule).toUpperCase()}`}
                onClick={() => handleSelectModule('dashboard')}
              />
            </div>
          )}
          {renderModuleContent()}
        </main>
      </div>

      {/* Footer with 'By Vansh' branding */}
      {!isOrbitalActive && (
        <div className="no-print print:hidden relative z-0 pb-[calc(4.25rem+env(safe-area-inset-bottom))] md:pb-0">
          <Footer />
        </div>
      )}

      {/* Floating & Protected Modals (Screen Only) */}
      <div className="no-print print:hidden">
        <PresentationMode
          isOpen={isPresentationMode}
          onClose={() => setIsPresentationMode(false)}
          title={(MODULE_TITLES[activeModule] || activeModule).toUpperCase()}
        >
          {renderModuleContent()}
        </PresentationMode>

        <BackupModal
          isOpen={isBackupModalOpen}
          onClose={() => setIsBackupModalOpen(false)}
          onDataRestored={() => {
            setActiveModule((prev) => prev);
          }}
        />

        <DiagnosticsModal
          isOpen={isDiagnosticsOpen}
          onClose={() => setIsDiagnosticsOpen(false)}
          onOpenPTMManagement={() => setIsPTMManagementOpen(true)}
        />

        <PTMManagementModal
          isOpen={isPTMManagementOpen}
          onClose={() => setIsPTMManagementOpen(false)}
          onOpenPTMPage={() => handleSelectModule('ptm')}
          onPTMRemovedOrHidden={() => {
            if (activeModule === 'ptm') {
              setActiveModule('dashboard');
            }
          }}
        />

        <BackgroundStudioModal
          isOpen={isBackgroundStudioOpen}
          onClose={() => setIsBackgroundStudioOpen(false)}
        />

        <StaffAuthModal
          isOpen={isStaffPortalOpen}
          onClose={() => {
            setIsStaffPortalOpen(false);
            setPendingProtectedModule(null);
          }}
          initialTab={staffPortalTab}
          onAuthSuccess={(user) => {
            setStaffUser(user);
            if (pendingProtectedModule) {
              setActiveModule(pendingProtectedModule);
              setPendingProtectedModule(null);
            }
          }}
        />

        <UpdateNotificationModal />

        <OfflineWarningModal
          isOpen={Boolean(offlineBlockedFeature)}
          onClose={() => setOfflineBlockedFeature(null)}
          featureName={offlineBlockedFeature || undefined}
        />

        <OfflineBanner />
      </div>
    </div>
  );
}
