import React, { useState, useEffect } from 'react';
import {
  ArrowLeft,
  CalendarDays,
  Clock,
  Edit3,
  Save,
  X,
  Presentation,
  RotateCcw,
  Megaphone,
  Award,
  CheckCircle2,
  Maximize2,
  Minimize2,
  ChevronRight,
  ChevronDown,
  LayoutGrid,
} from 'lucide-react';
import {
  ptmService,
  PTMContent,
  SCHOOL_LEADERSHIP,
} from '../../services/ptmService';
import { audioFX } from '../../services/audio';

interface PTMModuleProps {
  onBackToHub: () => void;
}

export const PTMModule: React.FC<PTMModuleProps> = ({ onBackToHub }) => {
  const [content, setContent] = useState<PTMContent>(() => ptmService.getContent());
  const [draft, setDraft] = useState<PTMContent>(() => ptmService.getContent());
  const [isEditing, setIsEditing] = useState<boolean>(false);
  const [isPresentationView, setIsPresentationView] = useState<boolean>(false);
  const [activePresSectionId, setActivePresSectionId] = useState<string | null>(null);
  const [activeNormalSectionId, setActiveNormalSectionId] = useState<string | null>(null);
  const [statusToast, setStatusToast] = useState<string | null>(null);
  const [isBrowserFullscreen, setIsBrowserFullscreen] = useState<boolean>(() =>
    typeof document !== 'undefined' ? Boolean(document.fullscreenElement) : false
  );

  useEffect(() => {
    const unsub = ptmService.subscribe(() => {
      const latest = ptmService.getContent();
      setContent(latest);
    });
    const onFsChange = () => {
      setIsBrowserFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => {
      unsub();
      document.removeEventListener('fullscreenchange', onFsChange);
    };
  }, []);

  // ESC exits presentation mode smoothly
  useEffect(() => {
    if (!isPresentationView) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        audioFX.playClick();
        setIsPresentationView(false);
        setActivePresSectionId(null);
        if (document.fullscreenElement) {
          document.exitFullscreen().catch(() => {});
        }
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isPresentationView]);

  const showToast = (msg: string) => {
    setStatusToast(msg);
    window.setTimeout(() => {
      setStatusToast((prev) => (prev === msg ? null : prev));
    }, 5000);
  };

  const handleOpenEdit = () => {
    audioFX.playClick();
    setDraft(ptmService.getContent());
    setIsEditing(true);
  };

  const handleCancelEdit = () => {
    audioFX.playClick();
    setDraft(content);
    setIsEditing(false);
  };

  const handleSaveEdit = () => {
    audioFX.playSuccess();
    const saved = ptmService.saveContent(draft);
    setContent(saved);
    setDraft(saved);
    setIsEditing(false);
    showToast('PTM content saved successfully.');
  };

  const handleResetDefaults = () => {
    audioFX.playClick();
    const fresh = ptmService.resetContentToDefaults();
    setContent(fresh);
    setDraft(fresh);
    showToast('PTM text restored to official Saturday PTM template.');
  };

  const handleEnterPresentation = () => {
    audioFX.playClick();
    if (isEditing) {
      const saved = ptmService.saveContent(draft);
      setContent(saved);
      setIsEditing(false);
    }
    setActivePresSectionId(null);
    setIsPresentationView(true);
  };

  const handleExitPresentation = () => {
    audioFX.playClick();
    setIsPresentationView(false);
    setActivePresSectionId(null);
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    }
  };

  const handleToggleBrowserFullscreen = () => {
    audioFX.playClick();
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
    } else {
      document.exitFullscreen().catch(() => {});
    }
  };

  const handleTogglePresSection = (sectionId: string) => {
    audioFX.playClick();
    setActivePresSectionId((prev) => (prev === sectionId ? null : sectionId));
  };

  const handleToggleNormalSection = (sectionId: string) => {
    audioFX.playClick();
    setActiveNormalSectionId((prev) => (prev === sectionId ? null : sectionId));
  };

  const updateDraftSection = (index: number, field: 'title' | 'content', value: string) => {
    setDraft((prev) => ({
      ...prev,
      sections: prev.sections.map((sec, idx) =>
        idx === index ? { ...sec, [field]: value } : sec
      ),
    }));
  };

  // =========================================================================
  // PRESENTATION MODE — ONE-SCREEN INTERACTIVE 16:9 SMART BOARD VIEW
  // =========================================================================
  if (isPresentationView) {
    const hasCustomAnnouncement = Boolean(content.announcement && content.announcement.trim());
    const dateDisplay = content.meetingDate.trim() || '05 December 2026';
    const timeDisplay = content.meetingTime.trim() || '09:00 PM to 12:30 PM';
    const activeSection = activePresSectionId
      ? content.sections.find((s) => s.id === activePresSectionId) ?? null
      : null;

    return (
      <div
        data-testid="ptm-presentation-screen"
        className="fixed inset-0 z-50 min-h-[100dvh] md:h-[100dvh] w-full max-w-full flex flex-col overflow-y-auto md:overflow-hidden overflow-x-hidden px-3 py-2.5 sm:px-5 sm:py-3 lg:px-7 lg:py-3.5 select-none"
        style={{
          background:
            'radial-gradient(circle at top center, color-mix(in srgb, var(--nexora-main-deep) 55%, var(--nexora-bg)) 0%, var(--nexora-bg) 72%)',
          color: 'var(--nexora-text-primary)',
        }}
      >
        {/* Top School Identity, Event Title, Official Date/Time & Leadership */}
        <header
          className="shrink-0 rounded-2xl border px-3.5 py-2 sm:px-5 sm:py-2.5 mb-2 sm:mb-2.5 space-y-2 shadow-lg"
          style={{
            backgroundColor: 'color-mix(in srgb, var(--nexora-surface) 94%, transparent)',
            borderColor: 'var(--nexora-border-strong)',
          }}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="min-w-0 flex flex-col gap-0.5">
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5">
                <span
                  className="font-hud font-black text-xs sm:text-sm lg:text-base tracking-[0.16em] uppercase"
                  style={{ color: 'var(--nexora-accent)' }}
                >
                  {content.schoolName}
                </span>
                <span
                  className="px-2 py-0.5 rounded border font-mono-code text-[10px] sm:text-xs font-bold uppercase tracking-wider nexora-keep-on-main"
                  style={{
                    backgroundColor: 'var(--nexora-main)',
                    borderColor: 'var(--nexora-border-strong)',
                    color: 'var(--nexora-on-main)',
                  }}
                >
                  {content.subtitle}
                </span>
              </div>

              <div className="flex flex-wrap items-baseline gap-x-4 gap-y-0.5">
                <h1
                  className="font-hud font-extrabold text-base sm:text-xl lg:text-2xl tracking-wide uppercase leading-tight"
                  style={{ color: 'var(--nexora-text-primary)' }}
                >
                  {content.title}
                </h1>

                <div
                  className="flex flex-wrap items-center gap-x-4 gap-y-0.5 text-xs sm:text-sm font-mono-code font-semibold"
                  style={{ color: 'var(--nexora-text-secondary)' }}
                >
                  <span className="inline-flex items-center gap-1.5" data-testid="ptm-pres-date">
                    <CalendarDays className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--nexora-accent)' }} />
                    <span>{dateDisplay}</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5" data-testid="ptm-pres-time">
                    <Clock className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--nexora-secondary)' }} />
                    <span>{timeDisplay}</span>
                  </span>
                </div>
              </div>
            </div>

            {/* Discreet Presentation Window Controls */}
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={handleToggleBrowserFullscreen}
                title={isBrowserFullscreen ? 'Exit Fullscreen' : 'Fullscreen Display'}
                className="p-1.5 rounded-lg border opacity-75 hover:opacity-100 transition cursor-pointer"
                style={{
                  backgroundColor: 'var(--nexora-surface-elevated)',
                  borderColor: 'var(--nexora-border)',
                  color: 'var(--nexora-text-secondary)',
                }}
                aria-label="Toggle Fullscreen"
              >
                {isBrowserFullscreen ? (
                  <Minimize2 className="w-3.5 h-3.5" />
                ) : (
                  <Maximize2 className="w-3.5 h-3.5" />
                )}
              </button>

              <button
                type="button"
                onClick={handleExitPresentation}
                data-testid="ptm-exit-presentation-btn"
                className="px-2.5 py-1.5 rounded-lg border text-[11px] font-hud font-semibold opacity-85 hover:opacity-100 transition flex items-center gap-1 cursor-pointer whitespace-nowrap"
                style={{
                  backgroundColor: 'var(--nexora-surface-elevated)',
                  borderColor: 'var(--nexora-border)',
                  color: 'var(--nexora-text-secondary)',
                }}
              >
                <X className="w-3.5 h-3.5" />
                <span>Exit Presentation</span>
              </button>
            </div>
          </div>

          {/* Compact School Leadership Area */}
          <div
            data-testid="ptm-pres-leadership"
            className="rounded-xl border px-3 py-1.5 flex flex-wrap items-center justify-between gap-x-5 gap-y-1"
            style={{
              backgroundColor: 'color-mix(in srgb, var(--nexora-surface-deep) 88%, transparent)',
              borderColor: 'var(--nexora-border)',
            }}
          >
            <span
              className="font-mono-code text-[10px] sm:text-[11px] uppercase tracking-wider font-bold flex items-center gap-1.5"
              style={{ color: 'var(--nexora-accent)' }}
            >
              <Award className="w-3.5 h-3.5 shrink-0" />
              <span>School Leadership</span>
            </span>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
              {SCHOOL_LEADERSHIP.map((m) => (
                <div key={m.designation} className="text-xs sm:text-[13px] leading-tight whitespace-nowrap">
                  <span className="font-mono-code uppercase text-[10.5px]" style={{ color: 'var(--nexora-text-muted)' }}>
                    {m.designation}:{' '}
                  </span>
                  <span className="font-hud font-bold" style={{ color: 'var(--nexora-text-primary)' }}>
                    {m.name}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </header>

        {/* Optional Announcement Strip */}
        {hasCustomAnnouncement && (
          <div
            className="shrink-0 mb-2 px-4 py-1.5 rounded-xl border flex items-center gap-2 text-xs sm:text-sm font-sans"
            style={{
              backgroundColor: 'color-mix(in srgb, var(--nexora-main-deep) 75%, var(--nexora-surface))',
              borderColor: 'var(--nexora-accent)',
              color: 'var(--nexora-text-primary)',
            }}
          >
            <Megaphone className="w-4 h-4 shrink-0" style={{ color: 'var(--nexora-accent)' }} />
            <span className="font-semibold truncate">{content.announcement}</span>
          </div>
        )}

        {/* Main Interactive Topic Workspace */}
        {!activeSection ? (
          /* INITIAL STATE: 8 Compact Clickable Topic Headings (Zero Long Descriptions) */
          <div
            data-testid="ptm-pres-topics-grid"
            className="flex-1 min-h-0 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 lg:grid-rows-2 gap-2.5 sm:gap-3 lg:gap-4 transition-all duration-200"
          >
            {content.sections.map((section) => (
              <button
                key={section.id}
                type="button"
                onClick={() => handleTogglePresSection(section.id)}
                data-testid={`ptm-pres-topic-${section.id}`}
                aria-expanded={false}
                className="group rounded-2xl border p-4 sm:p-5 flex flex-col justify-between text-left transition-all duration-200 hover:brightness-110 hover:-translate-y-0.5 cursor-pointer shadow-md min-h-[104px] md:min-h-0"
                style={{
                  backgroundColor: 'color-mix(in srgb, var(--nexora-surface) 92%, transparent)',
                  borderColor: 'var(--nexora-border-strong)',
                }}
              >
                <div className="flex items-center justify-between gap-2 w-full">
                  <span
                    className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl border flex items-center justify-center font-mono-code text-sm sm:text-base font-extrabold shrink-0"
                    style={{
                      backgroundColor: 'var(--nexora-main-deep)',
                      borderColor: 'var(--nexora-border-strong)',
                      color: 'var(--nexora-accent)',
                    }}
                  >
                    {section.number}
                  </span>
                  <ChevronRight
                    className="w-5 h-5 shrink-0 opacity-65 group-hover:opacity-100 group-hover:translate-x-0.5 transition-all"
                    style={{ color: 'var(--nexora-accent)' }}
                  />
                </div>

                <div className="mt-2">
                  <h2
                    className="font-hud font-bold text-base sm:text-lg lg:text-xl xl:text-[22px] leading-snug tracking-wide"
                    style={{ color: 'var(--nexora-text-primary)' }}
                  >
                    {section.title}
                  </h2>
                  <span
                    className="inline-block mt-1 text-[11px] sm:text-xs font-mono-code uppercase tracking-wider opacity-75 group-hover:opacity-100"
                    style={{ color: 'var(--nexora-accent)' }}
                  >
                    Click to open topic
                  </span>
                </div>
              </button>
            ))}
          </div>
        ) : (
          /* OPENED TOPIC STATE: Interactive Selector Strip + Readable Active Content Panel */
          <div
            data-testid="ptm-pres-active-view"
            className="flex-1 min-h-0 flex flex-col gap-2.5 sm:gap-3 transition-all duration-200"
          >
            {/* Compact 8-Heading Strip for Instant Switching or Same-Topic Collapse */}
            <div
              className="shrink-0 grid grid-cols-2 sm:grid-cols-4 gap-1.5 sm:gap-2"
              aria-label="PTM Topics"
            >
              {content.sections.map((section) => {
                const isActive = section.id === activeSection.id;
                return (
                  <button
                    key={section.id}
                    type="button"
                    onClick={() => handleTogglePresSection(section.id)}
                    data-testid={`ptm-pres-topic-${section.id}`}
                    aria-expanded={isActive}
                    className={`rounded-xl border px-2.5 py-2 flex items-center gap-2 text-left transition-all duration-200 cursor-pointer min-w-0 ${
                      isActive ? 'shadow-md ring-1 ring-[var(--nexora-accent)]' : 'opacity-80 hover:opacity-100'
                    }`}
                    style={
                      isActive
                        ? {
                            backgroundColor: 'var(--nexora-main-deep)',
                            borderColor: 'var(--nexora-accent)',
                            color: 'var(--nexora-on-main)',
                          }
                        : {
                            backgroundColor: 'color-mix(in srgb, var(--nexora-surface) 90%, transparent)',
                            borderColor: 'var(--nexora-border)',
                            color: 'var(--nexora-text-secondary)',
                          }
                    }
                  >
                    <span
                      className="w-6 h-6 rounded-lg border flex items-center justify-center font-mono-code text-xs font-extrabold shrink-0"
                      style={
                        isActive
                          ? {
                              backgroundColor: 'var(--nexora-accent)',
                              borderColor: 'var(--nexora-accent)',
                              color: 'var(--nexora-on-accent)',
                            }
                          : {
                              backgroundColor: 'var(--nexora-surface-deep)',
                              borderColor: 'var(--nexora-border)',
                              color: 'var(--nexora-accent)',
                            }
                      }
                    >
                      {section.number}
                    </span>
                    <span className="font-hud font-bold text-xs sm:text-[13px] leading-tight truncate">
                      {section.title}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Active Topic Full Reading Card */}
            <article
              key={activeSection.id}
              data-testid="ptm-pres-active-content-card"
              className="flex-1 min-h-0 rounded-2xl border p-4 sm:p-6 lg:p-8 flex flex-col justify-between shadow-xl animate-in fade-in duration-200"
              style={{
                backgroundColor: 'color-mix(in srgb, var(--nexora-surface) 94%, transparent)',
                borderColor: 'var(--nexora-accent)',
              }}
            >
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 mb-3 border-b shrink-0" style={{ borderColor: 'var(--nexora-border)' }}>
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl border flex items-center justify-center font-mono-code text-base font-extrabold shrink-0"
                    style={{
                      backgroundColor: 'var(--nexora-main-deep)',
                      borderColor: 'var(--nexora-border-strong)',
                      color: 'var(--nexora-accent)',
                    }}
                  >
                    {activeSection.number}
                  </span>
                  <h2
                    className="font-hud font-extrabold text-lg sm:text-2xl lg:text-3xl tracking-wide"
                    style={{ color: 'var(--nexora-accent)' }}
                  >
                    {activeSection.title}
                  </h2>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    audioFX.playClick();
                    setActivePresSectionId(null);
                  }}
                  data-testid="ptm-back-to-topics-btn"
                  className="px-3.5 py-2 rounded-xl border text-xs sm:text-sm font-hud font-bold uppercase tracking-wider flex items-center gap-1.5 cursor-pointer hover:brightness-110 shrink-0"
                  style={{
                    backgroundColor: 'var(--nexora-surface-elevated)',
                    borderColor: 'var(--nexora-border-strong)',
                    color: 'var(--nexora-text-primary)',
                  }}
                >
                  <LayoutGrid className="w-4 h-4" style={{ color: 'var(--nexora-accent)' }} />
                  <span>Back to All Topics</span>
                </button>
              </div>

              <div className="flex-1 min-h-0 overflow-y-auto flex items-center">
                <p
                  data-testid="ptm-pres-active-body"
                  className="font-sans text-base sm:text-xl lg:text-2xl xl:text-[26px] leading-relaxed whitespace-pre-line max-w-5xl"
                  style={{ color: 'var(--nexora-text-primary)' }}
                >
                  {activeSection.content}
                </p>
              </div>
            </article>
          </div>
        )}
      </div>
    );
  }

  // =========================================================================
  // NORMAL PTM PAGE / TEACHER CONTENT EDITOR (NO PUBLIC MANAGEMENT BUTTONS)
  // =========================================================================
  const activeData = isEditing ? draft : content;
  const activeNormalSection = !isEditing && activeNormalSectionId
    ? activeData.sections.find((s) => s.id === activeNormalSectionId) ?? null
    : null;

  return (
    <div className="space-y-4 w-full max-w-full min-w-0" data-testid="ptm-workspace">
      {/* Top PTM Banner & Actions (No Disable / Delete Management Buttons Here) */}
      <div
        className="p-4 sm:p-5 rounded-2xl border jarvis-panel flex flex-col lg:flex-row lg:items-center justify-between gap-4"
        style={{ borderColor: 'var(--nexora-border-strong)' }}
      >
        <div className="space-y-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className="px-2.5 py-0.5 rounded border font-mono-code text-xs font-bold uppercase nexora-keep-on-main"
              style={{
                backgroundColor: 'var(--nexora-main)',
                borderColor: 'var(--nexora-border-strong)',
                color: 'var(--nexora-on-main)',
              }}
            >
              {activeData.subtitle}
            </span>
          </div>

          <h2
            className="text-xl sm:text-2xl font-extrabold font-hud tracking-wide uppercase"
            style={{ color: 'var(--nexora-text-primary)' }}
          >
            {activeData.schoolName} — {activeData.title}
          </h2>

          <div
            className="flex flex-wrap items-center gap-x-5 gap-y-1 text-xs sm:text-sm font-mono-code pt-0.5"
            style={{ color: 'var(--nexora-text-secondary)' }}
          >
            <span className="inline-flex items-center gap-1.5">
              <CalendarDays className="w-4 h-4 shrink-0" style={{ color: 'var(--nexora-accent)' }} />
              <span>Date: </span>
              <strong style={{ color: 'var(--nexora-text-primary)' }}>
                {activeData.meetingDate.trim() || '05 December 2026'}
              </strong>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Clock className="w-4 h-4 shrink-0" style={{ color: 'var(--nexora-secondary)' }} />
              <span>Time: </span>
              <strong style={{ color: 'var(--nexora-text-primary)' }}>
                {activeData.meetingTime.trim() || '09:00 PM to 12:30 PM'}
              </strong>
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              audioFX.playClick();
              onBackToHub();
            }}
            data-testid="ptm-back-to-nexora-btn"
            className="px-3.5 py-2 rounded-xl border text-xs font-hud font-bold uppercase tracking-wider flex items-center gap-1.5 cursor-pointer hover:brightness-110"
            style={{
              backgroundColor: 'var(--nexora-surface-elevated)',
              borderColor: 'var(--nexora-border)',
              color: 'var(--nexora-text-primary)',
            }}
          >
            <ArrowLeft className="w-4 h-4" style={{ color: 'var(--nexora-accent)' }} />
            <span>Back to NEXORA</span>
          </button>

          {!isEditing ? (
            <button
              type="button"
              onClick={handleOpenEdit}
              data-testid="ptm-edit-content-btn"
              className="px-3.5 py-2 rounded-xl border text-xs font-hud font-bold uppercase tracking-wider flex items-center gap-1.5 cursor-pointer hover:brightness-110"
              style={{
                backgroundColor: 'var(--nexora-surface-elevated)',
                borderColor: 'var(--nexora-border-strong)',
                color: 'var(--nexora-accent)',
              }}
            >
              <Edit3 className="w-4 h-4" />
              <span>Edit Content</span>
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={handleSaveEdit}
                data-testid="ptm-save-content-btn"
                className="px-3.5 py-2 rounded-xl border text-xs font-hud font-bold uppercase tracking-wider flex items-center gap-1.5 cursor-pointer hover:brightness-110 nexora-keep-on-main"
                style={{
                  backgroundColor: 'var(--nexora-main)',
                  borderColor: 'var(--nexora-accent)',
                  color: 'var(--nexora-on-main)',
                }}
              >
                <Save className="w-4 h-4" />
                <span>Save Changes</span>
              </button>
              <button
                type="button"
                onClick={handleCancelEdit}
                className="px-3 py-2 rounded-xl border text-xs font-hud font-bold uppercase tracking-wider flex items-center gap-1.5 cursor-pointer"
                style={{
                  backgroundColor: 'var(--nexora-surface)',
                  borderColor: 'var(--nexora-border)',
                  color: 'var(--nexora-text-secondary)',
                }}
              >
                <X className="w-4 h-4" />
                <span>Cancel</span>
              </button>
            </>
          )}

          <button
            type="button"
            onClick={handleEnterPresentation}
            data-testid="ptm-presentation-mode-btn"
            className="px-4 py-2 rounded-xl border text-xs font-hud font-bold uppercase tracking-wider flex items-center gap-1.5 cursor-pointer hover:brightness-110 nexora-keep-on-main"
            style={{
              background:
                'linear-gradient(90deg, var(--nexora-main-deep) 0%, var(--nexora-main) 60%, var(--nexora-main-bright) 100%)',
              borderColor: 'var(--nexora-accent)',
              color: 'var(--nexora-on-main)',
            }}
          >
            <Presentation className="w-4 h-4" style={{ color: 'var(--nexora-accent)' }} />
            <span>Presentation Mode</span>
          </button>
        </div>
      </div>

      {/* Status Toast */}
      {statusToast && (
        <div
          className="p-3 rounded-xl border flex items-center justify-between gap-2 text-xs font-mono-code"
          style={{
            backgroundColor: 'color-mix(in srgb, var(--nexora-main-deep) 75%, var(--nexora-surface))',
            borderColor: 'var(--nexora-border-strong)',
            color: 'var(--nexora-text-primary)',
          }}
        >
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" style={{ color: 'var(--nexora-accent)' }} />
            <span>{statusToast}</span>
          </div>
          <button
            type="button"
            onClick={() => setStatusToast(null)}
            className="px-2 py-0.5 rounded border text-[10px] cursor-pointer"
            style={{ borderColor: 'var(--nexora-border)', color: 'var(--nexora-text-secondary)' }}
          >
            DISMISS
          </button>
        </div>
      )}

      {/* Compact School Leadership Section (Always Visible on PTM Page) */}
      <div
        data-testid="ptm-normal-leadership"
        className="p-3.5 sm:p-4 rounded-2xl border jarvis-panel flex flex-col md:flex-row md:items-center justify-between gap-3"
        style={{ borderColor: 'var(--nexora-border)' }}
      >
        <div className="flex items-center gap-2 shrink-0">
          <Award className="w-4 h-4 shrink-0" style={{ color: 'var(--nexora-accent)' }} />
          <h3 className="font-hud font-bold text-xs sm:text-sm uppercase tracking-wider" style={{ color: 'var(--nexora-accent)' }}>
            {activeData.schoolName} — School Leadership
          </h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 flex-1 md:max-w-3xl">
          {SCHOOL_LEADERSHIP.map((m) => (
            <div
              key={m.designation}
              className="px-3 py-2 rounded-xl border flex flex-col justify-center min-w-0"
              style={{
                backgroundColor: 'var(--nexora-surface-deep)',
                borderColor: 'var(--nexora-border)',
              }}
            >
              <span className="text-[10px] font-mono-code uppercase" style={{ color: 'var(--nexora-text-muted)' }}>
                {m.designation}
              </span>
              <span className="font-hud font-bold text-xs sm:text-sm truncate" style={{ color: 'var(--nexora-text-primary)' }}>
                {m.name}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Optional Announcement (Shown only when non-empty and not editing) */}
      {!isEditing && content.announcement.trim() && (
        <div
          className="p-3 rounded-xl border flex items-start gap-2"
          style={{
            backgroundColor: 'var(--nexora-surface-deep)',
            borderColor: 'var(--nexora-border)',
          }}
        >
          <Megaphone className="w-4 h-4 shrink-0 mt-0.5" style={{ color: 'var(--nexora-accent)' }} />
          <div className="text-xs sm:text-sm font-sans" style={{ color: 'var(--nexora-text-secondary)' }}>
            <span className="font-semibold" style={{ color: 'var(--nexora-text-primary)' }}>
              Announcement:{' '}
            </span>
            {content.announcement}
          </div>
        </div>
      )}

      {/* Teacher Editor Panel (Only when Edit Content is open; NO Venue field) */}
      {isEditing ? (
        <div className="space-y-4">
          <div
            className="p-4 rounded-2xl border jarvis-panel space-y-3"
            style={{ borderColor: 'var(--nexora-border)' }}
          >
            <div className="flex items-center justify-between gap-2 pb-2 border-b" style={{ borderColor: 'var(--nexora-border)' }}>
              <h3 className="font-hud font-bold text-sm uppercase tracking-wider" style={{ color: 'var(--nexora-accent)' }}>
                Meeting Details &amp; Announcements
              </h3>
              <button
                type="button"
                onClick={handleResetDefaults}
                className="px-2.5 py-1 rounded-lg border text-[11px] font-mono-code flex items-center gap-1 cursor-pointer hover:brightness-110"
                style={{
                  backgroundColor: 'var(--nexora-surface-elevated)',
                  borderColor: 'var(--nexora-border)',
                  color: 'var(--nexora-text-secondary)',
                }}
              >
                <RotateCcw className="w-3 h-3" />
                <span>Reset Template</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
              <div>
                <label className="block text-[11px] font-mono-code uppercase mb-1" style={{ color: 'var(--nexora-text-muted)' }}>
                  Meeting Heading
                </label>
                <input
                  type="text"
                  value={draft.title}
                  onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border text-xs sm:text-sm font-sans outline-none"
                  style={{
                    backgroundColor: 'var(--nexora-surface-deep)',
                    borderColor: 'var(--nexora-border)',
                    color: 'var(--nexora-text-primary)',
                  }}
                />
              </div>
              <div>
                <label className="block text-[11px] font-mono-code uppercase mb-1" style={{ color: 'var(--nexora-text-muted)' }}>
                  Day / Label
                </label>
                <input
                  type="text"
                  value={draft.subtitle}
                  onChange={(e) => setDraft({ ...draft, subtitle: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border text-xs sm:text-sm font-sans outline-none"
                  style={{
                    backgroundColor: 'var(--nexora-surface-deep)',
                    borderColor: 'var(--nexora-border)',
                    color: 'var(--nexora-text-primary)',
                  }}
                />
              </div>
              <div>
                <label className="block text-[11px] font-mono-code uppercase mb-1" style={{ color: 'var(--nexora-text-muted)' }}>
                  PTM Date
                </label>
                <input
                  type="text"
                  value={draft.meetingDate}
                  placeholder="05 December 2026"
                  onChange={(e) => setDraft({ ...draft, meetingDate: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border text-xs sm:text-sm font-sans outline-none"
                  style={{
                    backgroundColor: 'var(--nexora-surface-deep)',
                    borderColor: 'var(--nexora-border)',
                    color: 'var(--nexora-text-primary)',
                  }}
                />
              </div>
              <div>
                <label className="block text-[11px] font-mono-code uppercase mb-1" style={{ color: 'var(--nexora-text-muted)' }}>
                  PTM Time
                </label>
                <input
                  type="text"
                  value={draft.meetingTime}
                  placeholder="09:00 PM to 12:30 PM"
                  onChange={(e) => setDraft({ ...draft, meetingTime: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border text-xs sm:text-sm font-sans outline-none"
                  style={{
                    backgroundColor: 'var(--nexora-surface-deep)',
                    borderColor: 'var(--nexora-border)',
                    color: 'var(--nexora-text-primary)',
                  }}
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-mono-code uppercase mb-1" style={{ color: 'var(--nexora-text-muted)' }}>
                Teacher Announcement (Optional)
              </label>
              <input
                type="text"
                value={draft.announcement}
                placeholder="Optional notice or instructions for parents..."
                onChange={(e) => setDraft({ ...draft, announcement: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border text-xs sm:text-sm font-sans outline-none"
                style={{
                  backgroundColor: 'var(--nexora-surface-deep)',
                  borderColor: 'var(--nexora-border)',
                  color: 'var(--nexora-text-primary)',
                }}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
            {draft.sections.map((section, idx) => (
              <div
                key={section.id}
                className="p-4 rounded-2xl border jarvis-panel flex flex-col gap-2.5"
                style={{ borderColor: 'var(--nexora-border)' }}
              >
                <div className="flex items-center gap-2 pb-2 border-b" style={{ borderColor: 'var(--nexora-border)' }}>
                  <span
                    className="w-6 h-6 rounded-lg border flex items-center justify-center font-mono-code text-xs font-bold shrink-0"
                    style={{
                      backgroundColor: 'var(--nexora-main-deep)',
                      borderColor: 'var(--nexora-border-strong)',
                      color: 'var(--nexora-accent)',
                    }}
                  >
                    {section.number}
                  </span>
                  <input
                    type="text"
                    value={section.title}
                    onChange={(e) => updateDraftSection(idx, 'title', e.target.value)}
                    className="flex-1 min-w-0 px-2.5 py-1 rounded-lg border text-xs sm:text-sm font-hud font-bold outline-none"
                    style={{
                      backgroundColor: 'var(--nexora-surface-deep)',
                      borderColor: 'var(--nexora-border)',
                      color: 'var(--nexora-accent)',
                    }}
                  />
                </div>

                <textarea
                  rows={4}
                  value={section.content}
                  onChange={(e) => updateDraftSection(idx, 'content', e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border text-xs sm:text-sm font-sans leading-relaxed outline-none resize-y"
                  style={{
                    backgroundColor: 'var(--nexora-surface-deep)',
                    borderColor: 'var(--nexora-border)',
                    color: 'var(--nexora-text-primary)',
                  }}
                />
              </div>
            ))}
          </div>
        </div>
      ) : (
        /* INTERACTIVE PUBLISHED PTM TOPICS VIEW */
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {activeData.sections.map((section) => {
              const isOpen = activeNormalSectionId === section.id;
              return (
                <button
                  key={section.id}
                  type="button"
                  onClick={() => handleToggleNormalSection(section.id)}
                  data-testid={`ptm-topic-${section.id}`}
                  aria-expanded={isOpen}
                  className={`p-4 rounded-2xl border text-left transition-all duration-200 flex flex-col justify-between gap-2 cursor-pointer jarvis-panel-interactive ${
                    isOpen ? 'ring-1 ring-[var(--nexora-accent)]' : ''
                  }`}
                  style={{
                    backgroundColor: isOpen
                      ? 'color-mix(in srgb, var(--nexora-main-deep) 80%, var(--nexora-surface))'
                      : 'var(--nexora-glass-bg)',
                    borderColor: isOpen ? 'var(--nexora-accent)' : 'var(--nexora-border)',
                  }}
                >
                  <div className="flex items-center justify-between gap-2 w-full">
                    <span
                      className="w-7 h-7 rounded-lg border flex items-center justify-center font-mono-code text-xs font-bold shrink-0"
                      style={
                        isOpen
                          ? {
                              backgroundColor: 'var(--nexora-accent)',
                              borderColor: 'var(--nexora-accent)',
                              color: 'var(--nexora-on-accent)',
                            }
                          : {
                              backgroundColor: 'var(--nexora-main-deep)',
                              borderColor: 'var(--nexora-border-strong)',
                              color: 'var(--nexora-accent)',
                            }
                      }
                    >
                      {section.number}
                    </span>
                    {isOpen ? (
                      <ChevronDown className="w-4 h-4 shrink-0" style={{ color: 'var(--nexora-accent)' }} />
                    ) : (
                      <ChevronRight className="w-4 h-4 shrink-0 opacity-70" style={{ color: 'var(--nexora-accent)' }} />
                    )}
                  </div>

                  <div>
                    <h3
                      className="font-hud font-bold text-sm sm:text-base leading-snug"
                      style={{ color: isOpen ? 'var(--nexora-on-main)' : 'var(--nexora-text-primary)' }}
                    >
                      {section.title}
                    </h3>
                    <span
                      className="text-[11px] font-mono-code uppercase tracking-wider opacity-75"
                      style={{ color: 'var(--nexora-accent)' }}
                    >
                      {isOpen ? 'Click to collapse' : 'Tap to read'}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          {activeNormalSection && (
            <article
              key={activeNormalSection.id}
              data-testid="ptm-normal-active-content"
              className="p-5 sm:p-6 rounded-2xl border jarvis-panel space-y-3 animate-in fade-in duration-200"
              style={{ borderColor: 'var(--nexora-accent)' }}
            >
              <div
                className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b"
                style={{ borderColor: 'var(--nexora-border)' }}
              >
                <div className="flex items-center gap-2.5">
                  <span
                    className="w-7 h-7 rounded-lg border flex items-center justify-center font-mono-code text-xs font-extrabold shrink-0"
                    style={{
                      backgroundColor: 'var(--nexora-main-deep)',
                      borderColor: 'var(--nexora-border-strong)',
                      color: 'var(--nexora-accent)',
                    }}
                  >
                    {activeNormalSection.number}
                  </span>
                  <h3
                    className="font-hud font-extrabold text-base sm:text-xl"
                    style={{ color: 'var(--nexora-accent)' }}
                  >
                    {activeNormalSection.title}
                  </h3>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    audioFX.playClick();
                    setActiveNormalSectionId(null);
                  }}
                  data-testid="ptm-normal-back-to-topics-btn"
                  className="px-3 py-1.5 rounded-xl border text-xs font-hud font-bold uppercase tracking-wider flex items-center gap-1.5 cursor-pointer hover:brightness-110"
                  style={{
                    backgroundColor: 'var(--nexora-surface-elevated)',
                    borderColor: 'var(--nexora-border)',
                    color: 'var(--nexora-text-primary)',
                  }}
                >
                  <LayoutGrid className="w-3.5 h-3.5" style={{ color: 'var(--nexora-accent)' }} />
                  <span>Back to All Topics</span>
                </button>
              </div>

              <p
                className="font-sans text-sm sm:text-base leading-relaxed whitespace-pre-line"
                style={{ color: 'var(--nexora-text-primary)' }}
              >
                {activeNormalSection.content}
              </p>
            </article>
          )}
        </div>
      )}
    </div>
  );
};
