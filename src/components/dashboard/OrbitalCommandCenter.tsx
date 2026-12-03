import React, { useState, useEffect, useRef } from 'react';
import {
  CalendarDays,
  PenTool,
  Calculator,
  Trophy,
  Bot,
  Gamepad2,
  Timer,
  Users,
  Youtube,
  CalendarCheck2,
} from 'lucide-react';
import { NavModule, StaffUser } from '../../types';
import { audioFX } from '../../services/audio';
import { ptmService } from '../../services/ptmService';
import { CentralInfoCore } from './CentralInfoCore';
import { TopHudControlStrip } from './TopHudControlStrip';

interface OrbitalCommandCenterProps {
  onNavigate: (module: NavModule) => void;
  staffUser?: StaffUser | null;
  onOpenStaffPortal?: () => void;
  onSwitchToMobile?: () => void;
  onOpenDiagnostics?: () => void;
  onToggleSidebar?: () => void;
  onOpenUpdateModal?: () => void;
  onOpenBackgroundStudio?: () => void;
  isMobileLandscape?: boolean;
}

interface OrbitalNodeConfig {
  id: NavModule;
  label: string;
  icon: React.ElementType;
  angleDeg: number;
}

const BASE_ORBITAL_NODES: OrbitalNodeConfig[] = [
  { id: 'timetable', label: 'Class Timetable', icon: CalendarDays, angleDeg: -90 },
  { id: 'notes', label: 'Digital Sketchboard', icon: PenTool, angleDeg: -50 },
  { id: 'calculator', label: 'Scientific Calculator', icon: Calculator, angleDeg: -10 },
  { id: 'quiz', label: 'Quiz Arena & Papers', icon: Trophy, angleDeg: 30 },
  { id: 'gemini', label: 'NEXSOLVE', icon: Bot, angleDeg: 70 },
  { id: 'games', label: 'Retro Arcade Lounge', icon: Gamepad2, angleDeg: 110 },
  { id: 'timer', label: 'Study Focus Timer', icon: Timer, angleDeg: 150 },
  { id: 'intro', label: 'Class Showcase', icon: Users, angleDeg: 190 },
  { id: 'youtube', label: 'YouTube Gateway', icon: Youtube, angleDeg: 230 },
];

const PTM_ORBITAL_NODE: Omit<OrbitalNodeConfig, 'angleDeg'> = {
  id: 'ptm',
  label: 'PTM',
  icon: CalendarCheck2,
};

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

export const OrbitalCommandCenter: React.FC<OrbitalCommandCenterProps> = ({
  onNavigate,
  staffUser,
  onOpenStaffPortal,
  onSwitchToMobile,
  onOpenDiagnostics,
  onToggleSidebar,
  onOpenUpdateModal,
  onOpenBackgroundStudio,
  isMobileLandscape = false,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [dimensions, setDimensions] = useState({ width: 1200, height: 700 });

  // Stages: 'initial' -> 'activating' -> 'deploying' -> 'ready'
  const [stage, setStage] = useState<'initial' | 'activating' | 'deploying' | 'ready'>(() => {
    try {
      const previouslyDeployed = sessionStorage.getItem('nexora_orbital_deployed');
      if (previouslyDeployed === 'true') {
        return 'ready';
      }
    } catch {}
    return 'initial';
  });

  const [selectedNodeId, setSelectedNodeId] = useState<NavModule | null>(null);
  const [ptmEnabled, setPtmEnabled] = useState<boolean>(() => ptmService.isEnabled());
  const timersRef = useRef<number[]>([]);

  useEffect(() => {
    const unsubPtm = ptmService.subscribe(() => {
      setPtmEnabled(ptmService.isEnabled());
    });
    return () => {
      unsubPtm();
      timersRef.current.forEach((id) => window.clearTimeout(id));
      timersRef.current = [];
    };
  }, []);

  const ORBITAL_NODES: OrbitalNodeConfig[] = ptmEnabled
    ? [...BASE_ORBITAL_NODES, { ...PTM_ORBITAL_NODE, angleDeg: 0 }].map((node, idx, arr) => ({
        ...node,
        angleDeg: -90 + (360 / arr.length) * idx,
      }))
    : BASE_ORBITAL_NODES;

  // Use ResizeObserver + window resize so dimensions accurately track measured stage space
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const updateDimensions = () => {
      const rect = el.getBoundingClientRect();
      setDimensions({
        width: Math.max(Math.round(rect.width), 280),
        height: Math.max(Math.round(rect.height), 280),
      });
    };

    updateDimensions();

    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(updateDimensions);
      ro.observe(el);
    }
    window.addEventListener('resize', updateDimensions);
    window.addEventListener('orientationchange', updateDimensions);

    return () => {
      if (ro) ro.disconnect();
      window.removeEventListener('resize', updateDimensions);
      window.removeEventListener('orientationchange', updateDimensions);
    };
  }, []);

  const handleStartDeployment = () => {
    if (stage !== 'initial') return;
    setStage('activating');
    audioFX.playSuccess();

    const t1 = window.setTimeout(() => {
      setStage('deploying');
      try {
        sessionStorage.setItem('nexora_orbital_deployed', 'true');
      } catch {}

      const t2 = window.setTimeout(() => {
        setStage('ready');
      }, 850);
      timersRef.current.push(t2);
    }, 450);
    timersRef.current.push(t1);
  };

  const handleOpenNormalDashboard = () => {
    if (stage !== 'ready' || selectedNodeId) return;
    onSwitchToMobile?.();
  };

  const handleNodeClick = (nodeId: NavModule) => {
    if (stage !== 'ready' && stage !== 'deploying') return;
    audioFX.playClick();
    setSelectedNodeId(nodeId);

    const t = window.setTimeout(() => {
      onNavigate(nodeId);
      setSelectedNodeId(null);
    }, 260);
    timersRef.current.push(t);
  };

  const isDeployed = stage === 'deploying' || stage === 'ready';
  const isActivating = stage === 'activating';

  const centerX = dimensions.width / 2;
  const centerY = dimensions.height / 2;

  const isCompact = dimensions.height < 600 || dimensions.width < 840 || isMobileLandscape;
  const isLargeScreen = dimensions.width >= 1400 && dimensions.height >= 820;

  const nodeSize = isCompact ? 50 : isLargeScreen ? 74 : 64;
  const nodeRadius = nodeSize / 2;

  // Bounded core diameter scaled from available stage dimensions so it never collides with nodes or overflows
  const minDim = Math.min(dimensions.width, dimensions.height);
  const coreDiameter = isDeployed
    ? clamp(Math.round(minDim * 0.44), 210, isLargeScreen ? 344 : 316)
    : clamp(Math.round(minDim * 0.66), 240, isLargeScreen ? 470 : 420);
  const coreRadius = coreDiameter / 2;

  // Safe edge padding guarantees nodes and their labels below stay completely inside the viewport
  const padX = isCompact ? 64 : 104;
  const padY = isCompact ? 54 : 76;
  const maxRx = Math.max(120, dimensions.width / 2 - padX);
  const maxRy = Math.max(105, dimensions.height / 2 - padY);

  const clearanceRadius = coreRadius + nodeRadius + (isCompact ? 18 : 34);
  const radiusX = Math.min(maxRx, Math.max(clearanceRadius, dimensions.width * 0.36));
  const radiusY = Math.min(maxRy, Math.max(clearanceRadius * 0.84, dimensions.height * 0.34));

  return (
    <div
      className="w-full h-[100dvh] flex flex-col bg-transparent relative overflow-hidden select-none"
      style={{ color: 'var(--nexora-text-primary)' }}
    >
      {/* Top HUD Control Strip */}
      <div className="transition-opacity duration-500 z-30 shrink-0 opacity-100 pointer-events-auto">
        <TopHudControlStrip
          onToggleSidebar={onToggleSidebar}
          onOpenDiagnostics={onOpenDiagnostics || (() => {})}
          onOpenUpdateModal={onOpenUpdateModal}
          onOpenDiary={onOpenStaffPortal}
          onOpenBackgroundStudio={onOpenBackgroundStudio}
          staffUser={staffUser}
          onToggleSmartBoardMode={onSwitchToMobile}
          isSmartBoardModeActive={true}
        />
      </div>

      {/* Main Radial Orbital Workspace */}
      <div
        ref={containerRef}
        className="flex-1 relative w-full min-h-0 flex items-center justify-center overflow-hidden"
      >
        {/* Architectural Grid & Static Orbital Ellipse Guides */}
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
          <div
            className="absolute inset-0 opacity-[0.055]"
            style={{
              backgroundImage:
                'linear-gradient(to right, var(--nexora-secondary) 1px, transparent 1px), linear-gradient(to bottom, var(--nexora-secondary) 1px, transparent 1px)',
              backgroundSize: '44px 44px',
            }}
          />

          {isDeployed && (
            <svg className="absolute inset-0 w-full h-full pointer-events-none">
              <ellipse
                cx={centerX}
                cy={centerY}
                rx={radiusX}
                ry={radiusY}
                fill="none"
                stroke="var(--nexora-secondary)"
                strokeOpacity="0.28"
                strokeWidth="1.25"
                strokeDasharray="6 8"
              >
                <animate
                  attributeName="stroke-dashoffset"
                  from="0"
                  to="-56"
                  dur="14s"
                  repeatCount="indefinite"
                />
              </ellipse>
              <ellipse
                cx={centerX}
                cy={centerY}
                rx={radiusX * 0.72}
                ry={radiusY * 0.72}
                fill="none"
                stroke="var(--nexora-accent)"
                strokeOpacity="0.18"
                strokeWidth="1"
                strokeDasharray="3 9"
              >
                <animate
                  attributeName="stroke-dashoffset"
                  from="0"
                  to="48"
                  dur="18s"
                  repeatCount="indefinite"
                />
              </ellipse>
            </svg>
          )}
        </div>

        {/* SVG Connection Lines with crisp stroke-dashoffset draw-in */}
        {isDeployed && (
          <svg className="absolute inset-0 w-full h-full pointer-events-none z-0">
            <defs>
              <linearGradient id="orbitLineGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="var(--nexora-accent)" stopOpacity="0.65" />
                <stop offset="55%" stopColor="var(--nexora-main-bright)" stopOpacity="0.55" />
                <stop offset="100%" stopColor="var(--nexora-secondary)" stopOpacity="0.7" />
              </linearGradient>
              <linearGradient id="orbitLineActiveGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="var(--nexora-text-primary)" stopOpacity="0.95" />
                <stop offset="100%" stopColor="var(--nexora-accent)" stopOpacity="0.95" />
              </linearGradient>
            </defs>

            {ORBITAL_NODES.map((node, index) => {
              const rad = (node.angleDeg * Math.PI) / 180;
              const targetX = centerX + radiusX * Math.cos(rad);
              const targetY = centerY + radiusY * Math.sin(rad);

              const startX = centerX + coreRadius * 0.96 * Math.cos(rad);
              const startY = centerY + coreRadius * 0.96 * Math.sin(rad);

              const endX = targetX - nodeRadius * Math.cos(rad);
              const endY = targetY - nodeRadius * Math.sin(rad);

              const lineLen = Math.max(10, Math.hypot(endX - startX, endY - startY));
              const isSelected = selectedNodeId === node.id;

              return (
                <g key={`line-${node.id}`}>
                  <line
                    x1={startX}
                    y1={startY}
                    x2={endX}
                    y2={endY}
                    stroke={isSelected ? 'url(#orbitLineActiveGrad)' : 'url(#orbitLineGrad)'}
                    strokeWidth={isSelected ? '2.8' : '1.5'}
                    strokeDasharray={stage === 'deploying' ? `${lineLen}` : undefined}
                    strokeDashoffset={stage === 'deploying' ? 0 : undefined}
                    style={{
                      transition: `stroke 0.25s ease, stroke-width 0.25s ease, stroke-dashoffset 0.55s cubic-bezier(0.16, 1, 0.3, 1) ${
                        index * 0.04
                      }s`,
                    }}
                  />
                  <circle
                    cx={startX + (endX - startX) * 0.55}
                    cy={startY + (endY - startY) * 0.55}
                    r={isSelected ? 3.2 : 2}
                    fill={isSelected ? 'var(--nexora-accent)' : 'var(--nexora-secondary)'}
                  />
                </g>
              );
            })}
          </svg>
        )}

        {/* Central Information Core */}
        <CentralInfoCore
          isDeployed={isDeployed}
          isActivating={isActivating}
          isReady={stage === 'ready'}
          onActivate={handleStartDeployment}
          onOpenNormalDashboard={onSwitchToMobile ? handleOpenNormalDashboard : undefined}
          onViewTimetable={() => onNavigate('timetable')}
          diameter={coreDiameter}
        />

        {/* Nine Radial Orbital Feature Nodes — GPU-composited translate3d outward deployment */}
        {ORBITAL_NODES.map((node, index) => {
          const rad = (node.angleDeg * Math.PI) / 180;
          const dx = isDeployed ? radiusX * Math.cos(rad) : 0;
          const dy = isDeployed ? radiusY * Math.sin(rad) : 0;

          const Icon = node.icon;
          const isSelected = selectedNodeId === node.id;
          const scaleVal = isSelected ? 1.18 : isDeployed ? 1 : 0.25;

          const nodeStyle: React.CSSProperties = {
            position: 'absolute',
            left: `${centerX}px`,
            top: `${centerY}px`,
            transform: `translate3d(calc(-50% + ${dx}px), calc(-50% + ${dy}px), 0) scale(${scaleVal})`,
            opacity: isDeployed ? 1 : 0,
            transition:
              stage === 'deploying'
                ? `transform 0.68s cubic-bezier(0.16, 1, 0.3, 1) ${index * 0.045}s, opacity 0.45s ease ${index * 0.045}s`
                : 'transform 0.22s ease, opacity 0.22s ease',
            pointerEvents: stage === 'ready' ? 'auto' : 'none',
            willChange: 'transform, opacity',
          };

          return (
            <div
              key={node.id}
              data-testid={`orbital-node-${node.id}`}
              style={nodeStyle}
              onClick={() => handleNodeClick(node.id)}
              className="flex flex-col items-center justify-center cursor-pointer group z-20"
            >
              {/* Outer Circular Node Container */}
              <div
                style={{
                  width: `${nodeSize}px`,
                  height: `${nodeSize}px`,
                  ...(isSelected
                    ? {
                        backgroundColor: 'var(--nexora-accent)',
                        color: 'var(--nexora-on-accent)',
                        borderColor: 'var(--nexora-text-primary)',
                        boxShadow: '0 0 24px color-mix(in srgb, var(--nexora-accent) 60%, transparent)',
                      }
                    : {
                        background:
                          'linear-gradient(135deg, color-mix(in srgb, var(--nexora-surface-elevated) 96%, transparent), color-mix(in srgb, var(--nexora-bg) 98%, transparent))',
                        borderColor: 'color-mix(in srgb, var(--nexora-secondary) 55%, transparent)',
                        color: 'var(--nexora-accent)',
                      }),
                }}
                className="relative rounded-full border-2 flex items-center justify-center transition-all duration-200 shadow-[0_8px_22px_rgba(0,0,0,0.45)] group-hover:scale-105 backdrop-blur-md"
              >
                <div
                  className="absolute inset-[-4px] rounded-full border border-dashed pointer-events-none"
                  style={{ borderColor: 'color-mix(in srgb, var(--nexora-accent) 32%, transparent)' }}
                />

                <Icon
                  className={`${
                    isCompact ? 'w-5 h-5' : isLargeScreen ? 'w-7 h-7' : 'w-6 h-6'
                  } transition-transform duration-200 group-hover:scale-110`}
                />
              </div>

              {/* Node Label Below */}
              <div className="mt-1.5 text-center max-w-[96px] sm:max-w-[144px] pointer-events-none">
                <span
                  className="font-hud font-bold tracking-wider leading-tight inline-block px-2 py-0.5 rounded-md backdrop-blur-sm text-[9.5px] sm:text-xs transition-colors duration-200 border"
                  style={{
                    color: isSelected ? 'var(--nexora-accent)' : 'var(--nexora-text-primary)',
                    backgroundColor: 'color-mix(in srgb, var(--nexora-bg) 74%, transparent)',
                    borderColor: isSelected
                      ? 'color-mix(in srgb, var(--nexora-accent) 55%, transparent)'
                      : 'color-mix(in srgb, var(--nexora-secondary) 22%, transparent)',
                  }}
                >
                  {node.label}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
