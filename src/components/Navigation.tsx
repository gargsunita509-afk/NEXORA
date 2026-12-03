import React from 'react';
import {
  CalendarDays,
  Youtube,
  PenTool,
  Timer,
  Trophy,
  Gamepad2,
  Bot,
  Users,
  Calculator,
  LayoutDashboard,
  CheckCircle2,
  X,
  ChevronLeft,
  ChevronRight,
  Palette,
  CalendarCheck2,
  SlidersHorizontal,
} from 'lucide-react';
import { NavModule, StaffUser } from '../types';
import { audioFX } from '../services/audio';
import { ptmService } from '../services/ptmService';

interface NavigationProps {
  activeModule: NavModule;
  onSelectModule: (module: NavModule) => void;
  isCollapsed: boolean;
  onToggleCollapse: () => void;
  isMobileOpen: boolean;
  onCloseMobile: () => void;
  staffUser?: StaffUser | null;
  onOpenStaffPortal?: () => void;
  drawerOnly?: boolean;
  onOpenBackgroundStudio?: () => void;
  onOpenPTMManagement?: () => void;
}

interface NavItem {
  id: NavModule;
  label: string;
  badge?: string;
  icon: React.ElementType;
  description: string;
  staffOnly?: boolean;
}

export const NAV_ITEMS: NavItem[] = [
  {
    id: 'dashboard',
    label: 'Command Hub',
    icon: LayoutDashboard,
    description: 'System overview & quick actions',
  },
  {
    id: 'timetable',
    label: 'Timetable',
    badge: 'Live',
    icon: CalendarDays,
    description: 'Winter & Summer schedule tracker',
  },
  {
    id: 'notes',
    label: 'Digital Board',
    icon: PenTool,
    description: 'Whiteboard, sketch & grid tools',
  },
  {
    id: 'timer',
    label: 'Timer & Clock',
    icon: Timer,
    description: 'Smart countdown & stopwatch laps',
  },
  {
    id: 'quiz',
    label: 'Quiz Arena',
    icon: Trophy,
    description: 'Classroom tests & leaderboard',
  },
  {
    id: 'calculator',
    label: 'Calculator',
    badge: 'Sci',
    icon: Calculator,
    description: 'Class 11 Math, Trig & Statistics',
  },
  {
    id: 'games',
    label: 'Activities',
    icon: Gamepad2,
    description: 'Wheel, student picker & warmups',
  },
  {
    id: 'intro',
    label: 'Class Showcase',
    badge: '21 Students',
    icon: Users,
    description: 'Cinematic student HUD sequence',
  },
  {
    id: 'gemini',
    label: 'NEXSOLVE',
    badge: 'Copilot',
    icon: Bot,
    description: 'Syllabus assistant & smart Q&A',
  },
  {
    id: 'youtube',
    label: 'YouTube Hub',
    icon: Youtube,
    description: 'Classroom learning channels & video',
  },
  {
    id: 'diagnostics',
    label: 'Verification',
    badge: 'Tests',
    icon: CheckCircle2,
    description: 'System integrity & validation checks',
  },
];

const PTM_NAV_ITEM: NavItem = {
  id: 'ptm',
  label: 'PTM',
  badge: 'Saturday',
  icon: CalendarCheck2,
  description: 'Parent-Teacher Meeting & presentation',
};

export const Navigation: React.FC<NavigationProps> = ({
  activeModule,
  onSelectModule,
  isCollapsed,
  onToggleCollapse,
  isMobileOpen,
  onCloseMobile,
  staffUser,
  drawerOnly = false,
  onOpenBackgroundStudio,
  onOpenPTMManagement,
}) => {
  const [ptmEnabled, setPtmEnabled] = React.useState<boolean>(() => ptmService.isEnabled());

  React.useEffect(() => {
    return ptmService.subscribe(() => {
      setPtmEnabled(ptmService.isEnabled());
    });
  }, []);

  const isStaffAuthorized = Boolean(
    staffUser &&
      (staffUser.role === 'teacher_in_charge' || staffUser.role === 'developer')
  );

  const visibleNavItems = ptmEnabled
    ? [
        ...NAV_ITEMS.slice(0, NAV_ITEMS.length - 1),
        PTM_NAV_ITEM,
        NAV_ITEMS[NAV_ITEMS.length - 1],
      ]
    : NAV_ITEMS;

  const handleNavClick = (mod: NavModule) => {
    audioFX.playClick();
    onSelectModule(mod);
    onCloseMobile();
  };

  const mobileNavButtons: { id: NavModule; label: string; icon: React.ElementType }[] = [
    { id: 'dashboard', label: 'Hub', icon: LayoutDashboard },
    { id: 'timetable', label: 'Schedule', icon: CalendarDays },
    { id: 'notes', label: 'Board', icon: PenTool },
    { id: 'quiz', label: 'Quiz', icon: Trophy },
    { id: 'calculator', label: 'Calc', icon: Calculator },
  ];

  // When drawerOnly (Orbital / Smart Board mode) is enabled, the sidebar NEVER occupies flex layout width.
  // It renders purely as a fixed overlay drawer when isMobileOpen is true.
  const asideClassName = drawerOnly
    ? `fixed top-0 left-0 z-50 h-full w-72 max-w-[85vw] flex flex-col border-r bg-[#0b0d0e]/95 backdrop-blur-xl shadow-2xl transition-transform duration-300 ease-in-out ${
        isMobileOpen ? 'translate-x-0 pointer-events-auto' : '-translate-x-full pointer-events-none'
      }`
    : `fixed md:sticky top-0 md:top-[61px] left-0 z-40 h-full md:h-[calc(100vh-61px)] flex flex-col border-r bg-[#0b0d0e]/95 backdrop-blur-xl transition-all duration-300 ease-in-out ${
        isCollapsed ? 'md:w-[76px]' : 'md:w-64'
      } ${
        isMobileOpen
          ? 'translate-x-0 w-72 max-w-[85vw] pointer-events-auto'
          : '-translate-x-full md:translate-x-0 w-0 md:w-auto overflow-hidden md:overflow-visible pointer-events-none md:pointer-events-auto'
      }`;

  return (
    <>
      {/* Drawer Backdrop Overlay */}
      {isMobileOpen && (
        <div
          className={`fixed inset-0 z-40 bg-black/75 backdrop-blur-sm transition-opacity ${
            drawerOnly ? '' : 'md:hidden'
          }`}
          onClick={onCloseMobile}
        />
      )}

      {/* Navigation Sidebar / Drawer */}
      <aside className={asideClassName}>
        {/* Drawer header for drawerOnly or open mobile drawer */}
        {(drawerOnly || isMobileOpen) && (
          <div className="flex items-center justify-between px-4 py-3 border-b border-[#789c80]/20 bg-[#111315]">
            <span className="font-hud text-xs font-bold tracking-[0.2em] text-[#c9a24d] uppercase">
              NEXORA MODULES
            </span>
            <button
              onClick={() => {
                audioFX.playClick();
                onCloseMobile();
              }}
              className="p-1.5 rounded-lg bg-[#171a1c] border border-[#789c80]/25 text-[#c9c2b6] hover:text-[#f3efe6] cursor-pointer"
              aria-label="Close navigation menu"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Navigation Items List */}
        <div className="flex-1 overflow-y-auto py-3 px-2 sm:px-3 space-y-1">
          {visibleNavItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeModule === item.id;

            return (
              <button
                key={item.id}
                onClick={() => handleNavClick(item.id)}
                title={!drawerOnly && isCollapsed ? item.label : undefined}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left transition-all group relative cursor-pointer ${
                  isActive
                    ? 'bg-gradient-to-r from-[#153929]/90 to-[#1f2428]/90 border border-[#c9a24d]/50 text-[#f3efe6] shadow-[0_4px_16px_rgba(0,0,0,0.45)]'
                    : 'text-[#c9c2b6] hover:text-[#f3efe6] hover:bg-[#171a1c] border border-transparent hover:border-[#789c80]/25'
                }`}
              >
                {isActive && (
                  <div className="absolute left-0 top-1.5 bottom-1.5 w-1 rounded-r bg-[#c9a24d]" />
                )}

                <div
                  className={`flex items-center justify-center w-8 h-8 rounded-lg shrink-0 transition ${
                    isActive
                      ? 'bg-[#c9a24d]/20 text-[#e0be6f] border border-[#c9a24d]/30'
                      : 'bg-[#171a1c] text-[#789c80] group-hover:text-[#c9a24d] group-hover:bg-[#153929]/40'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                </div>

                {(!isCollapsed || isMobileOpen || drawerOnly) && (
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-1">
                      <span className="font-hud text-sm font-semibold truncate tracking-wide">
                        {item.label}
                      </span>
                      {item.badge && (
                        <span
                          className={`text-[10px] font-mono-code px-1.5 py-0.5 rounded border ${
                            item.staffOnly
                              ? 'bg-[#c9a24d]/15 text-[#e0be6f] border-[#c9a24d]/35'
                              : 'bg-[#1f4f39]/60 text-[#b6cfb9] border-[#789c80]/30'
                          }`}
                        >
                          {item.badge}
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-[#9c968a] truncate font-sans">
                      {item.description}
                    </p>
                  </div>
                )}
              </button>
            );
          })}

          {/* Theme Studio Shortcut inside Sidebar / Drawer */}
          {onOpenBackgroundStudio && (
            <button
              onClick={() => {
                audioFX.playClick();
                onOpenBackgroundStudio();
                onCloseMobile();
              }}
              title={!drawerOnly && isCollapsed ? 'Theme Studio' : undefined}
              className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left transition-all group relative cursor-pointer text-[#e0be6f] hover:text-[#f3efe6] bg-[#171a1c]/60 hover:bg-[#153929]/50 border border-[#c9a24d]/25 hover:border-[#c9a24d]/50 mt-2"
            >
              <div className="flex items-center justify-center w-8 h-8 rounded-lg shrink-0 bg-[#c9a24d]/15 text-[#c9a24d] border border-[#c9a24d]/30">
                <Palette className="w-4 h-4" />
              </div>
              {(!isCollapsed || isMobileOpen || drawerOnly) && (
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-1">
                    <span className="font-hud text-sm font-semibold truncate tracking-wide">
                      Theme Studio
                    </span>
                    <span className="text-[10px] font-mono-code px-1.5 py-0.5 rounded border bg-[#c9a24d]/15 text-[#e0be6f] border-[#c9a24d]/30">
                      Sync
                    </span>
                  </div>
                  <p className="text-[11px] text-[#9c968a] truncate font-sans">
                    Colours, presets, contrast &amp; wallpaper
                  </p>
                </div>
              )}
            </button>
          )}

          {/* Discreet Site-Owner Entry for PTM Management Settings */}
          {onOpenPTMManagement && (!isCollapsed || isMobileOpen || drawerOnly) && (
            <button
              type="button"
              onClick={() => {
                audioFX.playClick();
                onOpenPTMManagement();
                onCloseMobile();
              }}
              data-testid="nav-ptm-settings-entry"
              className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-left transition cursor-pointer text-[#9c968a]/85 hover:text-[#e0be6f] bg-transparent hover:bg-[#171a1c]/60 border border-transparent hover:border-[#789c80]/25 mt-1.5 text-[11px] font-mono-code"
            >
              <span className="flex items-center gap-2 truncate">
                <SlidersHorizontal className="w-3.5 h-3.5 shrink-0 opacity-75" />
                <span className="truncate">PTM Settings</span>
              </span>
              {!ptmEnabled && (
                <span className="text-[9.5px] opacity-75 shrink-0">Hidden</span>
              )}
            </button>
          )}
        </div>

        {/* Footer Collapse Button (Non-drawer Desktop Only) */}
        {!drawerOnly && (
          <div className="hidden md:flex items-center justify-between p-3 border-t border-[#789c80]/20 bg-[#111315]/70">
            {!isCollapsed && (
              <div className="text-[11px] font-mono-code text-[#9c968a]">
                {isStaffAuthorized ? 'STAFF VAULT ACTIVE' : 'NEXORA OS • ONLINE'}
              </div>
            )}
            <button
              onClick={() => {
                audioFX.playClick();
                onToggleCollapse();
              }}
              className={`p-2 rounded-lg text-[#9c968a] hover:text-[#e0be6f] hover:bg-[#171a1c] transition cursor-pointer ${
                isCollapsed ? 'mx-auto' : ''
              }`}
              title={isCollapsed ? 'Expand Sidebar' : 'Collapse Sidebar'}
              aria-label={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            >
              {isCollapsed ? (
                <ChevronRight className="w-4 h-4" />
              ) : (
                <ChevronLeft className="w-4 h-4" />
              )}
            </button>
          </div>
        )}
      </aside>

      {/* Mobile Sticky Bottom Navigation (never shown in drawerOnly Orbital mode) */}
      {!drawerOnly && (
        <nav
          className="md:hidden fixed bottom-0 left-0 right-0 z-30 w-full max-w-full border-t backdrop-blur-lg px-1 pt-1.5 pb-[calc(0.375rem+env(safe-area-inset-bottom))] flex items-center justify-between gap-1"
          style={{
            backgroundColor: 'var(--nexora-surface-deep, #0b0d0e)',
            borderColor: 'var(--nexora-border, rgba(120, 156, 128, 0.3))',
          }}
        >
          {mobileNavButtons.map((btn) => {
            const Icon = btn.icon;
            const isActive = activeModule === btn.id;
            return (
              <button
                key={btn.id}
                onClick={() => handleNavClick(btn.id)}
                className="flex-1 min-w-0 min-h-[44px] flex flex-col items-center justify-center py-1 px-1 rounded-lg transition cursor-pointer border"
                style={{
                  backgroundColor: isActive ? 'var(--nexora-main, #153929)' : 'transparent',
                  borderColor: isActive ? 'var(--nexora-accent, #c9a24d)' : 'transparent',
                  color: isActive ? 'var(--nexora-on-main, #f3efe6)' : 'var(--nexora-text-muted, #9c968a)',
                }}
              >
                <div className="relative">
                  <Icon className="w-4 h-4 sm:w-5 sm:h-5" />
                </div>
                <span className="text-[10px] mt-0.5 font-hud truncate max-w-full">{btn.label}</span>
              </button>
            );
          })}
        </nav>
      )}
    </>
  );
};
