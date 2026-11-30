import React, { useState, useEffect, useRef } from 'react';
import {
  X,
  Image as ImageIcon,
  Palette,
  RotateCcw,
  Check,
  Upload,
  Cloud,
  RefreshCw,
  SunMedium,
  Layers,
  Move,
  Sparkles,
  AlertTriangle,
  Wand2,
  Eye,
} from 'lucide-react';
import {
  backgroundService,
  BackgroundConfig,
  BackgroundFit,
  BackgroundPosition,
  DEFAULT_BACKGROUND_CONFIG,
  sanitizeSyncKey,
} from '../services/backgroundService';
import {
  themeService,
  ThemeConfig,
  ThemePresetId,
  THEME_PRESETS,
  DEFAULT_THEME_CONFIG,
  buildConfigFromPreset,
  hexToRgb,
  rgbToHex,
  hexToHsl,
  hslToHex,
  normalizeHex,
  getContrastRatio,
  getContrastRating,
  ensureAccessibleTextColor,
} from '../services/themeService';
import { resolveApiUrl } from '../services/updateService';
import { audioFX } from '../services/audio';

interface BackgroundStudioModalProps {
  isOpen: boolean;
  onClose: () => void;
}

type StudioTab = 'theme' | 'background';
type ColorTokenKey =
  | 'mainColor'
  | 'secondaryColor'
  | 'accentColor'
  | 'backgroundColor'
  | 'surfaceColor'
  | 'textPrimary'
  | 'textSecondary';

const SOLID_PRESETS = [
  { label: 'Default Black', color: '#050507' },
  { label: 'Deep Graphite', color: '#111315' },
  { label: 'Obsidian Ash', color: '#171a1c' },
  { label: 'Forest Dark', color: '#0c1c14' },
  { label: 'Emerald Pine', color: '#153929' },
  { label: 'Muted Sage', color: '#1d2b22' },
  { label: 'Warm Umber', color: '#1a160f' },
];

const COLOR_TOKEN_FIELDS: { key: ColorTokenKey; label: string; hint: string }[] = [
  { key: 'mainColor', label: 'Main Theme', hint: 'Primary brand & active buttons' },
  { key: 'secondaryColor', label: 'Secondary', hint: 'Supporting highlights & borders' },
  { key: 'accentColor', label: 'Accent', hint: 'Badges, HUD focus & icons' },
  { key: 'backgroundColor', label: 'Canvas Background', hint: 'Page backdrop base colour' },
  { key: 'surfaceColor', label: 'Card Surface', hint: 'Panels, cards & modals' },
  { key: 'textPrimary', label: 'Primary Text', hint: 'Headings & main body text' },
  { key: 'textSecondary', label: 'Secondary Text', hint: 'Labels, captions & metadata' },
];

export const BackgroundStudioModal: React.FC<BackgroundStudioModalProps> = ({
  isOpen,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<StudioTab>('theme');
  const [themeDraft, setThemeDraft] = useState<ThemeConfig>(() => themeService.getSavedConfig());
  const [selectedToken, setSelectedToken] = useState<ColorTokenKey>('mainColor');
  const [colorModel, setColorModel] = useState<'hex' | 'rgb' | 'hsl'>('hex');
  const [hexInput, setHexInput] = useState<string>(() => themeService.getSavedConfig().mainColor);

  const [bgDraft, setBgDraft] = useState<BackgroundConfig>(() => backgroundService.getConfig());
  const [localPreviewDataUrl, setLocalPreviewDataUrl] = useState<string | null>(null);
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{ text: string; type: 'ok' | 'warn' | 'err' } | null>(
    null
  );
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    const savedTheme = themeService.getSavedConfig();
    setThemeDraft(savedTheme);
    setHexInput(savedTheme[selectedToken]);
    setBgDraft(backgroundService.getConfig());
    setPendingFile(null);
    setLocalPreviewDataUrl(null);
    setStatusMessage(null);
  }, [isOpen]);

  useEffect(() => {
    setHexInput(themeDraft[selectedToken]);
  }, [selectedToken, themeDraft]);

  const handleClose = () => {
    themeService.clearPreview();
    onClose();
  };

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        themeService.clearPreview();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const updateThemeToken = (key: ColorTokenKey, hex: string) => {
    const normalized = normalizeHex(hex, themeDraft[key]);
    setThemeDraft((prev) => ({
      ...prev,
      presetId: 'custom',
      name: 'Custom Theme',
      [key]: normalized,
    }));
  };

  const handleSelectPreset = (presetId: ThemePresetId) => {
    audioFX.playClick();
    if (presetId === 'custom') {
      setThemeDraft((prev) => ({
        ...prev,
        presetId: 'custom',
        name: 'Custom Theme',
      }));
      return;
    }
    const next = buildConfigFromPreset(presetId, themeDraft.syncKey);
    setThemeDraft(next);
    themeService.previewTheme(next);
    setStatusMessage({
      text: `Previewing "${next.name}". Click Save Theme to persist across refreshes.`,
      type: 'ok',
    });
  };

  const handleApplyPreview = () => {
    audioFX.playClick();
    themeService.previewTheme(themeDraft);
    setStatusMessage({
      text: 'Live preview applied across the interface. Click Save Theme to keep changes.',
      type: 'ok',
    });
  };

  const handleAutoFixContrast = () => {
    audioFX.playClick();
    const fixedPrimary = ensureAccessibleTextColor(themeDraft.surfaceColor, themeDraft.textPrimary, 7);
    const fixedSecondary = ensureAccessibleTextColor(themeDraft.surfaceColor, themeDraft.textSecondary, 4.5);
    const next: ThemeConfig = {
      ...themeDraft,
      presetId: themeDraft.presetId === 'emerald-gold' ? 'custom' : themeDraft.presetId,
      textPrimary: fixedPrimary,
      textSecondary: fixedSecondary,
    };
    setThemeDraft(next);
    themeService.previewTheme(next);
    setStatusMessage({
      text: 'Adjusted text colours for WCAG AA/AAA readability.',
      type: 'ok',
    });
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setStatusMessage({ text: 'Please select a valid image file (PNG, JPG, WEBP, GIF).', type: 'err' });
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      setStatusMessage({ text: 'Image must be 8 MB or smaller.', type: 'err' });
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setLocalPreviewDataUrl(String(reader.result || ''));
      setPendingFile(file);
      setBgDraft((prev) => ({ ...prev, mode: 'image' }));
      setThemeDraft((prev) => ({ ...prev, canvasMode: 'image' }));
      setStatusMessage({
        text: `Preview ready: ${file.name}. Adjust framing and click Save Theme & Background.`,
        type: 'ok',
      });
    };
    reader.readAsDataURL(file);
  };

  const handleSaveAll = async () => {
    audioFX.playClick();
    setIsSaving(true);
    setStatusMessage(null);

    try {
      const cleanSyncKey = sanitizeSyncKey(themeDraft.syncKey || bgDraft.syncKey);
      let finalBg: BackgroundConfig = {
        ...bgDraft,
        syncKey: cleanSyncKey,
      };

      if (finalBg.mode === 'image' && pendingFile) {
        const uploadedUrl = await backgroundService.uploadImageFile(pendingFile, cleanSyncKey);
        finalBg = { ...finalBg, imageUrl: uploadedUrl };
      }

      if (finalBg.mode === 'image' && !finalBg.imageUrl) {
        if (activeTab === 'background') {
          setStatusMessage({ text: 'Upload a photo first or choose Default / Solid Colour.', type: 'err' });
          setIsSaving(false);
          return;
        }
        finalBg = { ...finalBg, mode: 'default' };
      }

      const finalTheme: ThemeConfig = {
        ...themeDraft,
        canvasMode: finalBg.mode,
        syncKey: cleanSyncKey,
      };

      const [themeResult, bgResult] = await Promise.all([
        themeService.applyAndSave(finalTheme),
        backgroundService.savePreferences(finalBg),
      ]);

      setPendingFile(null);
      setLocalPreviewDataUrl(null);
      setThemeDraft(themeResult.config);
      setBgDraft(bgResult.config);

      const bothSynced = themeResult.synced && bgResult.synced;
      setStatusMessage({
        text: bothSynced
          ? 'Theme & background saved and synced across devices.'
          : 'Theme & background saved locally.',
        type: bothSynced ? 'ok' : 'warn',
      });
      audioFX.playSuccess();
    } catch (err: any) {
      setStatusMessage({
        text: err?.message || 'Could not save theme settings.',
        type: 'err',
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleResetAll = async () => {
    audioFX.playClick();
    setIsSaving(true);
    setPendingFile(null);
    setLocalPreviewDataUrl(null);
    try {
      const cleanKey = sanitizeSyncKey(themeDraft.syncKey || bgDraft.syncKey);
      const [themeRes, bgRes] = await Promise.all([
        themeService.resetToDefault(cleanKey),
        backgroundService.resetToDefault(cleanKey),
      ]);
      setThemeDraft(themeRes.config);
      setBgDraft(bgRes.config);
      setStatusMessage({
        text: 'Restored Original NEXORA Emerald & Gold theme.',
        type: 'ok',
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleSyncPull = async () => {
    audioFX.playClick();
    setIsSyncing(true);
    setStatusMessage(null);
    try {
      const cleanKey = sanitizeSyncKey(themeDraft.syncKey || bgDraft.syncKey);
      const [syncedTheme, syncedBg] = await Promise.all([
        themeService.fetchSyncedPreferences(cleanKey),
        backgroundService.fetchSyncedPreferences(cleanKey),
      ]);
      setThemeDraft(syncedTheme);
      setBgDraft(syncedBg);
      setPendingFile(null);
      setLocalPreviewDataUrl(null);
      setStatusMessage({
        text: `Loaded theme & background profile "${cleanKey}".`,
        type: 'ok',
      });
    } catch {
      setStatusMessage({ text: 'Unable to reach sync server right now.', type: 'warn' });
    } finally {
      setIsSyncing(false);
    }
  };

  const previewImgSrc =
    bgDraft.mode === 'image'
      ? localPreviewDataUrl || (bgDraft.imageUrl ? resolveApiUrl(bgDraft.imageUrl) : '')
      : '';
  const bgSizeCss =
    bgDraft.fit === 'contain' ? 'contain' : bgDraft.fit === 'center' ? 'auto' : 'cover';

  const activeHex = themeDraft[selectedToken] || DEFAULT_THEME_CONFIG[selectedToken];
  const rgb = hexToRgb(activeHex);
  const hsl = hexToHsl(activeHex);

  const primaryOnSurfaceRatio = getContrastRatio(themeDraft.surfaceColor, themeDraft.textPrimary);
  const primaryOnBgRatio = getContrastRatio(themeDraft.backgroundColor, themeDraft.textPrimary);
  const secondaryOnSurfaceRatio = getContrastRatio(themeDraft.surfaceColor, themeDraft.textSecondary);
  const primaryRating = getContrastRating(Math.min(primaryOnSurfaceRatio, primaryOnBgRatio));
  const secondaryRating = getContrastRating(secondaryOnSurfaceRatio);
  const hasContrastWarning = !primaryRating.passesAA || secondaryOnSurfaceRatio < 3.5;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="bg-studio-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-5 bg-black/80 backdrop-blur-md"
      onClick={handleClose}
    >
      <div
        className="w-full max-w-[calc(100vw-1rem)] sm:max-w-5xl max-h-[92dvh] overflow-y-auto rounded-2xl border shadow-2xl"
        style={{
          backgroundColor: 'var(--nexora-surface, #111315)',
          borderColor: 'var(--nexora-border-strong, rgba(201, 162, 77, 0.35))',
          color: 'var(--nexora-text-primary, #f3efe6)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Modal Header */}
        <div
          className="flex items-center justify-between gap-2 px-4 sm:px-5 py-3.5 border-b sticky top-0 z-20 backdrop-blur-md"
          style={{
            backgroundColor: 'var(--nexora-surface-deep, #0b0d0f)',
            borderColor: 'var(--nexora-border, rgba(120, 156, 128, 0.24))',
          }}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              className="w-9 h-9 rounded-xl border flex items-center justify-center shrink-0"
              style={{
                backgroundColor: 'var(--nexora-main, #1f4f39)',
                borderColor: 'var(--nexora-border-strong)',
                color: 'var(--nexora-accent, #c9a24d)',
              }}
            >
              <Palette className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2 id="bg-studio-title" className="font-hud font-bold text-sm sm:text-lg truncate">
                Theme &amp; Appearance Studio
              </h2>
              <p className="text-[11px] sm:text-xs truncate" style={{ color: 'var(--nexora-text-muted)' }}>
                Customize global colours, typography contrast, presets &amp; canvas wallpaper
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              audioFX.playClick();
              handleClose();
            }}
            className="p-2 rounded-xl border transition cursor-pointer shrink-0"
            style={{
              backgroundColor: 'var(--nexora-surface-elevated)',
              borderColor: 'var(--nexora-border)',
              color: 'var(--nexora-text-secondary)',
            }}
            aria-label="Close Theme Studio"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Section Tabs */}
        <div
          className="px-4 sm:px-5 pt-3 border-b flex items-center gap-2 overflow-x-auto"
          style={{ borderColor: 'var(--nexora-border)' }}
        >
          <button
            type="button"
            onClick={() => {
              audioFX.playClick();
              setActiveTab('theme');
            }}
            className="px-3.5 py-2 rounded-t-xl text-xs font-hud font-bold flex items-center gap-1.5 border-b-2 transition cursor-pointer whitespace-nowrap"
            style={{
              borderColor: activeTab === 'theme' ? 'var(--nexora-accent)' : 'transparent',
              color: activeTab === 'theme' ? 'var(--nexora-accent)' : 'var(--nexora-text-muted)',
              backgroundColor: activeTab === 'theme' ? 'var(--nexora-surface-hover)' : 'transparent',
            }}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Theme &amp; Colours</span>
          </button>
          <button
            type="button"
            onClick={() => {
              audioFX.playClick();
              setActiveTab('background');
            }}
            className="px-3.5 py-2 rounded-t-xl text-xs font-hud font-bold flex items-center gap-1.5 border-b-2 transition cursor-pointer whitespace-nowrap"
            style={{
              borderColor: activeTab === 'background' ? 'var(--nexora-accent)' : 'transparent',
              color: activeTab === 'background' ? 'var(--nexora-accent)' : 'var(--nexora-text-muted)',
              backgroundColor: activeTab === 'background' ? 'var(--nexora-surface-hover)' : 'transparent',
            }}
          >
            <ImageIcon className="w-3.5 h-3.5" />
            <span>Canvas Wallpaper</span>
          </button>
        </div>

        {/* Studio Body */}
        <div className="p-4 sm:p-5 grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Left Column: Live Theme Preview + WCAG Contrast + Cross-Device Sync */}
          <div className="lg:col-span-5 space-y-4 min-w-0">
            <div>
              <div className="flex items-center justify-between text-xs font-mono-code uppercase tracking-wider mb-2">
                <span style={{ color: 'var(--nexora-secondary)' }}>Live UI Preview</span>
                <span className="text-[10px]" style={{ color: 'var(--nexora-accent)' }}>
                  {themeDraft.name}
                </span>
              </div>

              {/* Dynamic Mock Card styled directly with draft colours */}
              <div
                className="relative w-full rounded-xl border overflow-hidden p-4 space-y-3 transition-colors"
                style={{
                  backgroundColor:
                    bgDraft.mode === 'solid' ? bgDraft.solidColor : themeDraft.backgroundColor,
                  borderColor: `${themeDraft.secondaryColor}55`,
                  color: themeDraft.textPrimary,
                }}
              >
                {bgDraft.mode === 'image' && previewImgSrc && (
                  <div
                    className="absolute inset-0 bg-no-repeat transition-all duration-200 pointer-events-none"
                    style={{
                      backgroundImage: `url("${previewImgSrc}")`,
                      backgroundSize: bgSizeCss,
                      backgroundPosition: bgDraft.position,
                      filter: `brightness(${bgDraft.brightness}%)`,
                    }}
                  />
                )}
                {bgDraft.mode !== 'default' && bgDraft.overlayOpacity > 0 && (
                  <div
                    className="absolute inset-0 pointer-events-none"
                    style={{
                      backgroundColor: '#050507',
                      opacity: bgDraft.overlayOpacity / 100,
                    }}
                  />
                )}

                <div
                  className="relative z-10 rounded-xl p-3.5 border shadow-lg space-y-2.5"
                  style={{
                    backgroundColor: themeDraft.surfaceColor,
                    borderColor: `${themeDraft.secondaryColor}45`,
                  }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="px-2 py-0.5 rounded text-[10px] font-mono-code font-bold uppercase"
                      style={{
                        backgroundColor: themeDraft.mainColor,
                        color: ensureAccessibleTextColor(themeDraft.mainColor, '#ffffff', 4.5),
                      }}
                    >
                      NEXORA 11TH
                    </span>
                    <span
                      className="text-[11px] font-mono-code font-bold"
                      style={{ color: themeDraft.accentColor }}
                    >
                      10:30 AM IST
                    </span>
                  </div>
                  <div>
                    <div className="font-hud font-bold text-sm" style={{ color: themeDraft.textPrimary }}>
                      The Abhinav School
                    </div>
                    <div className="text-xs mt-0.5" style={{ color: themeDraft.textSecondary }}>
                      Previewing primary, secondary &amp; accent tokens
                    </div>
                  </div>
                  <div className="flex items-center gap-2 pt-1">
                    <span
                      className="px-2.5 py-1 rounded-lg text-[11px] font-hud font-bold"
                      style={{
                        backgroundColor: themeDraft.mainColor,
                        color: ensureAccessibleTextColor(themeDraft.mainColor, '#ffffff', 4.5),
                      }}
                    >
                      Primary Action
                    </span>
                    <span
                      className="px-2.5 py-1 rounded-lg text-[11px] font-hud font-bold border"
                      style={{
                        borderColor: themeDraft.accentColor,
                        color: themeDraft.accentColor,
                      }}
                    >
                      Accent Tag
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* WCAG 2.1 Readability & Contrast Checker */}
            <div
              className="p-3.5 rounded-xl border space-y-2.5"
              style={{
                backgroundColor: 'var(--nexora-surface-deep)',
                borderColor: hasContrastWarning ? '#f59e0b80' : 'var(--nexora-border)',
              }}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-hud font-bold flex items-center gap-1.5">
                  {hasContrastWarning ? (
                    <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
                  ) : (
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                  )}
                  WCAG 2.1 Contrast Checker
                </span>
                {hasContrastWarning && (
                  <button
                    type="button"
                    onClick={handleAutoFixContrast}
                    className="px-2.5 py-1 rounded-lg text-[11px] font-hud font-bold flex items-center gap-1 cursor-pointer"
                    style={{
                      backgroundColor: 'var(--nexora-accent)',
                      color: 'var(--nexora-on-accent)',
                    }}
                  >
                    <Wand2 className="w-3 h-3" />
                    Auto-Fix
                  </button>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2 text-[11px] font-mono-code">
                <div
                  className="p-2 rounded-lg border"
                  style={{
                    backgroundColor: 'var(--nexora-surface)',
                    borderColor: 'var(--nexora-border)',
                  }}
                >
                  <div style={{ color: 'var(--nexora-text-muted)' }}>Primary Text</div>
                  <div
                    className={`font-bold mt-0.5 ${
                      primaryRating.passesAA ? 'text-emerald-400' : 'text-amber-400'
                    }`}
                  >
                    {primaryRating.label}
                  </div>
                </div>
                <div
                  className="p-2 rounded-lg border"
                  style={{
                    backgroundColor: 'var(--nexora-surface)',
                    borderColor: 'var(--nexora-border)',
                  }}
                >
                  <div style={{ color: 'var(--nexora-text-muted)' }}>Secondary Text</div>
                  <div
                    className={`font-bold mt-0.5 ${
                      secondaryOnSurfaceRatio >= 4.5
                        ? 'text-emerald-400'
                        : secondaryOnSurfaceRatio >= 3
                        ? 'text-amber-300'
                        : 'text-rose-400'
                    }`}
                  >
                    {secondaryRating.label}
                  </div>
                </div>
              </div>
              {hasContrastWarning && (
                <p className="text-[11px] text-amber-300">
                  Low contrast detected between text and background/surface. Click Auto-Fix for accessible readability.
                </p>
              )}
            </div>

            {/* Cross-Device Sync Profile Box */}
            <div
              className="p-3.5 rounded-xl border space-y-2"
              style={{
                backgroundColor: 'var(--nexora-surface-deep)',
                borderColor: 'var(--nexora-border)',
              }}
            >
              <div className="flex items-center gap-2 text-xs font-hud font-bold">
                <Cloud className="w-4 h-4" style={{ color: 'var(--nexora-secondary)' }} />
                <span>Cross-Device Sync Profile</span>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={themeDraft.syncKey}
                  onChange={(e) => {
                    const val = e.target.value;
                    setThemeDraft((prev) => ({ ...prev, syncKey: val }));
                    setBgDraft((prev) => ({ ...prev, syncKey: val }));
                  }}
                  placeholder="nexora-class11-default"
                  className="flex-1 min-w-0 px-3 py-2 rounded-lg border outline-none text-xs font-mono-code"
                  style={{
                    backgroundColor: 'var(--nexora-surface)',
                    borderColor: 'var(--nexora-border)',
                    color: 'var(--nexora-text-primary)',
                  }}
                />
                <button
                  type="button"
                  onClick={handleSyncPull}
                  disabled={isSyncing}
                  className="px-3 py-2 rounded-lg border text-xs font-hud font-bold flex items-center gap-1.5 cursor-pointer shrink-0 disabled:opacity-60"
                  style={{
                    backgroundColor: 'var(--nexora-main)',
                    borderColor: 'var(--nexora-border)',
                    color: 'var(--nexora-on-main)',
                  }}
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
                  <span>Load</span>
                </button>
              </div>
            </div>
          </div>

          {/* Right Column: Theme Presets & Color Pickers OR Wallpaper Controls */}
          <div className="lg:col-span-7 space-y-4 min-w-0">
            {activeTab === 'theme' ? (
              <>
                {/* 9 Built-In Presets */}
                <div className="space-y-2">
                  <div className="text-xs font-mono-code uppercase tracking-wider" style={{ color: 'var(--nexora-secondary)' }}>
                    Theme Presets (9 Styles)
                  </div>
                  <div className="grid grid-cols-1 xs:grid-cols-2 sm:grid-cols-3 gap-2">
                    {THEME_PRESETS.map((preset) => {
                      const isSelected = themeDraft.presetId === preset.id;
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => handleSelectPreset(preset.id)}
                          className="p-2.5 rounded-xl border text-left transition cursor-pointer flex flex-col gap-1.5 min-w-0"
                          style={{
                            backgroundColor: isSelected ? 'var(--nexora-surface-hover)' : 'var(--nexora-surface-deep)',
                            borderColor: isSelected ? 'var(--nexora-accent)' : 'var(--nexora-border)',
                          }}
                        >
                          <div className="flex items-center justify-between gap-1.5">
                            <div className="flex items-center gap-1 shrink-0">
                              <span
                                className="w-3.5 h-3.5 rounded-full border border-white/25"
                                style={{ backgroundColor: preset.backgroundColor }}
                              />
                              <span
                                className="w-3.5 h-3.5 rounded-full border border-white/25"
                                style={{ backgroundColor: preset.mainColor }}
                              />
                              <span
                                className="w-3.5 h-3.5 rounded-full border border-white/25"
                                style={{ backgroundColor: preset.accentColor }}
                              />
                            </div>
                            {isSelected && (
                              <Check className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--nexora-accent)' }} />
                            )}
                          </div>
                          <div className="font-hud font-bold text-xs truncate">{preset.name}</div>
                          <div className="text-[10px] truncate" style={{ color: 'var(--nexora-text-muted)' }}>
                            {preset.tagline}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Custom Token Colour Editor (HEX / RGB / HSL) */}
                <div
                  className="p-3.5 sm:p-4 rounded-xl border space-y-3"
                  style={{
                    backgroundColor: 'var(--nexora-surface-deep)',
                    borderColor: 'var(--nexora-border)',
                  }}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-hud font-bold">
                      Custom Colour Controls
                    </span>
                    <div className="flex items-center gap-1 p-0.5 rounded-lg border" style={{ borderColor: 'var(--nexora-border)' }}>
                      {(['hex', 'rgb', 'hsl'] as const).map((m) => (
                        <button
                          key={m}
                          type="button"
                          onClick={() => setColorModel(m)}
                          className="px-2 py-0.5 rounded text-[10px] font-mono-code font-bold uppercase cursor-pointer"
                          style={{
                            backgroundColor: colorModel === m ? 'var(--nexora-main)' : 'transparent',
                            color: colorModel === m ? 'var(--nexora-on-main)' : 'var(--nexora-text-muted)',
                          }}
                        >
                          {m}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Token selector grid */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {COLOR_TOKEN_FIELDS.map((field) => {
                      const active = selectedToken === field.key;
                      return (
                        <button
                          key={field.key}
                          type="button"
                          onClick={() => setSelectedToken(field.key)}
                          className="p-2 rounded-lg border text-left flex items-center gap-2 cursor-pointer transition min-w-0"
                          style={{
                            backgroundColor: active ? 'var(--nexora-surface-hover)' : 'var(--nexora-surface)',
                            borderColor: active ? 'var(--nexora-accent)' : 'var(--nexora-border)',
                          }}
                        >
                          <span
                            className="w-5 h-5 rounded-md border border-white/25 shrink-0"
                            style={{ backgroundColor: themeDraft[field.key] }}
                          />
                          <div className="min-w-0">
                            <div className="text-[11px] font-hud font-bold truncate">{field.label}</div>
                            <div className="text-[9px] font-mono-code truncate" style={{ color: 'var(--nexora-text-muted)' }}>
                              {themeDraft[field.key]}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {/* Selected token native picker + HEX/RGB/HSL sliders */}
                  <div
                    className="p-3 rounded-xl border space-y-3"
                    style={{
                      backgroundColor: 'var(--nexora-surface)',
                      borderColor: 'var(--nexora-border)',
                    }}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <div className="text-xs font-hud font-bold">
                          Editing: {COLOR_TOKEN_FIELDS.find((f) => f.key === selectedToken)?.label}
                        </div>
                        <div className="text-[11px]" style={{ color: 'var(--nexora-text-muted)' }}>
                          {COLOR_TOKEN_FIELDS.find((f) => f.key === selectedToken)?.hint}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <input
                          type="color"
                          value={activeHex}
                          onChange={(e) => updateThemeToken(selectedToken, e.target.value)}
                          className="w-9 h-9 rounded-lg cursor-pointer bg-transparent border border-white/20"
                          aria-label={`Color picker for ${selectedToken}`}
                        />
                        <input
                          type="text"
                          value={hexInput}
                          onChange={(e) => {
                            const val = e.target.value;
                            setHexInput(val);
                            if (/^#[0-9a-fA-F]{6}$/.test(val.trim())) {
                              updateThemeToken(selectedToken, val.trim());
                            }
                          }}
                          className="w-24 px-2.5 py-1.5 rounded-lg border text-xs font-mono-code outline-none"
                          style={{
                            backgroundColor: 'var(--nexora-surface-deep)',
                            borderColor: 'var(--nexora-border)',
                            color: 'var(--nexora-text-primary)',
                          }}
                          aria-label="HEX color code"
                        />
                      </div>
                    </div>

                    {colorModel === 'rgb' && (
                      <div className="grid grid-cols-3 gap-2">
                        {(['r', 'g', 'b'] as const).map((channel) => (
                          <label key={channel} className="text-[11px] font-mono-code space-y-1">
                            <div className="flex justify-between">
                              <span className="uppercase">{channel}</span>
                              <span>{rgb[channel]}</span>
                            </div>
                            <input
                              type="range"
                              min={0}
                              max={255}
                              value={rgb[channel]}
                              onChange={(e) => {
                                const next = { ...rgb, [channel]: Number(e.target.value) };
                                updateThemeToken(selectedToken, rgbToHex(next.r, next.g, next.b));
                              }}
                              className="w-full cursor-pointer accent-[var(--nexora-accent)]"
                            />
                          </label>
                        ))}
                      </div>
                    )}

                    {colorModel === 'hsl' && (
                      <div className="grid grid-cols-3 gap-2">
                        <label className="text-[11px] font-mono-code space-y-1">
                          <div className="flex justify-between">
                            <span>HUE</span>
                            <span>{hsl.h}°</span>
                          </div>
                          <input
                            type="range"
                            min={0}
                            max={360}
                            value={hsl.h}
                            onChange={(e) =>
                              updateThemeToken(selectedToken, hslToHex(Number(e.target.value), hsl.s, hsl.l))
                            }
                            className="w-full cursor-pointer accent-[var(--nexora-accent)]"
                          />
                        </label>
                        <label className="text-[11px] font-mono-code space-y-1">
                          <div className="flex justify-between">
                            <span>SAT</span>
                            <span>{hsl.s}%</span>
                          </div>
                          <input
                            type="range"
                            min={0}
                            max={100}
                            value={hsl.s}
                            onChange={(e) =>
                              updateThemeToken(selectedToken, hslToHex(hsl.h, Number(e.target.value), hsl.l))
                            }
                            className="w-full cursor-pointer accent-[var(--nexora-accent)]"
                          />
                        </label>
                        <label className="text-[11px] font-mono-code space-y-1">
                          <div className="flex justify-between">
                            <span>LIGHT</span>
                            <span>{hsl.l}%</span>
                          </div>
                          <input
                            type="range"
                            min={0}
                            max={100}
                            value={hsl.l}
                            onChange={(e) =>
                              updateThemeToken(selectedToken, hslToHex(hsl.h, hsl.s, Number(e.target.value)))
                            }
                            className="w-full cursor-pointer accent-[var(--nexora-accent)]"
                          />
                        </label>
                      </div>
                    )}
                  </div>
                </div>
              </>
            ) : (
              /* Background & Wallpaper Tab (Preserved Upload, Fit, Position, Brightness & Overlay) */
              <div className="space-y-4">
                <div
                  className="grid grid-cols-3 gap-2 p-1 rounded-xl border"
                  style={{
                    backgroundColor: 'var(--nexora-surface-deep)',
                    borderColor: 'var(--nexora-border)',
                  }}
                >
                  {(['default', 'solid', 'image'] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => {
                        setBgDraft((prev) => ({ ...prev, mode: m }));
                        setThemeDraft((prev) => ({ ...prev, canvasMode: m }));
                      }}
                      className="py-2 px-2 rounded-lg text-xs font-hud font-bold transition cursor-pointer"
                      style={{
                        backgroundColor: bgDraft.mode === m ? 'var(--nexora-main)' : 'transparent',
                        color: bgDraft.mode === m ? 'var(--nexora-on-main)' : 'var(--nexora-text-muted)',
                      }}
                    >
                      {m === 'default' ? 'Theme Canvas' : m === 'solid' ? 'Solid Colour' : 'Photo Upload'}
                    </button>
                  ))}
                </div>

                {bgDraft.mode === 'solid' && (
                  <div
                    className="p-4 rounded-xl border space-y-3"
                    style={{
                      backgroundColor: 'var(--nexora-surface-deep)',
                      borderColor: 'var(--nexora-border)',
                    }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-hud font-bold">Custom Canvas Colour</span>
                      <div className="flex items-center gap-2">
                        <input
                          type="color"
                          value={bgDraft.solidColor}
                          onChange={(e) => setBgDraft((prev) => ({ ...prev, solidColor: e.target.value }))}
                          className="w-8 h-8 rounded cursor-pointer bg-transparent border border-white/20"
                          aria-label="Pick solid background color"
                        />
                        <span className="text-xs font-mono-code">{bgDraft.solidColor}</span>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {SOLID_PRESETS.map((preset) => (
                        <button
                          key={preset.color}
                          type="button"
                          onClick={() => setBgDraft((prev) => ({ ...prev, solidColor: preset.color }))}
                          className="px-2.5 py-1.5 rounded-lg border text-xs flex items-center gap-2 cursor-pointer"
                          style={{
                            borderColor:
                              bgDraft.solidColor.toLowerCase() === preset.color.toLowerCase()
                                ? 'var(--nexora-accent)'
                                : 'var(--nexora-border)',
                            backgroundColor: 'var(--nexora-surface)',
                          }}
                        >
                          <span
                            className="w-3.5 h-3.5 rounded-sm border border-white/20"
                            style={{ backgroundColor: preset.color }}
                          />
                          <span>{preset.label}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {bgDraft.mode === 'image' && (
                  <div
                    className="p-4 rounded-xl border space-y-4"
                    style={{
                      backgroundColor: 'var(--nexora-surface-deep)',
                      borderColor: 'var(--nexora-border)',
                    }}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <div className="text-xs font-hud font-bold flex items-center gap-1.5">
                          <ImageIcon className="w-4 h-4" style={{ color: 'var(--nexora-accent)' }} />
                          <span>Upload Photo from Device Gallery</span>
                        </div>
                        <p className="text-[11px] mt-0.5" style={{ color: 'var(--nexora-text-muted)' }}>
                          Supports PNG, JPG, WEBP, GIF up to 8 MB
                        </p>
                      </div>

                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/*"
                        onChange={handleFileChange}
                        className="hidden"
                      />
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="px-3.5 py-2 rounded-lg border text-xs font-hud font-bold flex items-center gap-2 cursor-pointer"
                        style={{
                          backgroundColor: 'var(--nexora-main)',
                          borderColor: 'var(--nexora-border)',
                          color: 'var(--nexora-on-main)',
                        }}
                      >
                        <Upload className="w-3.5 h-3.5" />
                        <span>{previewImgSrc ? 'Change Photo' : 'Choose Photo'}</span>
                      </button>
                    </div>

                    <div className="space-y-1.5">
                      <div className="text-xs font-mono-code flex items-center gap-1.5" style={{ color: 'var(--nexora-secondary)' }}>
                        <Layers className="w-3.5 h-3.5" />
                        <span>Framing Mode</span>
                      </div>
                      <div className="grid grid-cols-3 gap-2">
                        {(['cover', 'contain', 'center'] as BackgroundFit[]).map((fitOpt) => (
                          <button
                            key={fitOpt}
                            type="button"
                            onClick={() => setBgDraft((prev) => ({ ...prev, fit: fitOpt }))}
                            className="py-1.5 px-3 rounded-lg border text-xs font-hud font-bold uppercase cursor-pointer"
                            style={{
                              backgroundColor: bgDraft.fit === fitOpt ? 'var(--nexora-main)' : 'var(--nexora-surface)',
                              borderColor: bgDraft.fit === fitOpt ? 'var(--nexora-accent)' : 'var(--nexora-border)',
                              color: bgDraft.fit === fitOpt ? 'var(--nexora-on-main)' : 'var(--nexora-text-secondary)',
                            }}
                          >
                            {fitOpt}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <div className="text-xs font-mono-code flex items-center gap-1.5" style={{ color: 'var(--nexora-secondary)' }}>
                        <Move className="w-3.5 h-3.5" />
                        <span>Position</span>
                      </div>
                      <div className="grid grid-cols-5 gap-1.5">
                        {(['center', 'top', 'bottom', 'left', 'right'] as BackgroundPosition[]).map((pos) => (
                          <button
                            key={pos}
                            type="button"
                            onClick={() => setBgDraft((prev) => ({ ...prev, position: pos }))}
                            className="py-1.5 px-1 rounded-lg border text-[11px] font-mono-code capitalize cursor-pointer"
                            style={{
                              backgroundColor: bgDraft.position === pos ? 'var(--nexora-main)' : 'var(--nexora-surface)',
                              borderColor: bgDraft.position === pos ? 'var(--nexora-accent)' : 'var(--nexora-border)',
                              color: bgDraft.position === pos ? 'var(--nexora-on-main)' : 'var(--nexora-text-secondary)',
                            }}
                          >
                            {pos}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                <div
                  className="p-4 rounded-xl border space-y-3"
                  style={{
                    backgroundColor: 'var(--nexora-surface-deep)',
                    borderColor: 'var(--nexora-border)',
                  }}
                >
                  {bgDraft.mode === 'image' && (
                    <div>
                      <div className="flex items-center justify-between text-xs mb-1">
                        <span className="font-mono-code flex items-center gap-1.5">
                          <SunMedium className="w-3.5 h-3.5" style={{ color: 'var(--nexora-accent)' }} />
                          Brightness
                        </span>
                        <span className="font-mono-code tabular-nums">{bgDraft.brightness}%</span>
                      </div>
                      <input
                        type="range"
                        min={30}
                        max={150}
                        value={bgDraft.brightness}
                        onChange={(e) =>
                          setBgDraft((prev) => ({ ...prev, brightness: Number(e.target.value) }))
                        }
                        className="w-full cursor-pointer accent-[var(--nexora-accent)]"
                      />
                    </div>
                  )}

                  <div>
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="font-mono-code">Readability Overlay Dimmer</span>
                      <span className="font-mono-code tabular-nums">{bgDraft.overlayOpacity}%</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={90}
                      value={bgDraft.overlayOpacity}
                      onChange={(e) =>
                        setBgDraft((prev) => ({ ...prev, overlayOpacity: Number(e.target.value) }))
                      }
                      className="w-full cursor-pointer accent-[var(--nexora-secondary)]"
                    />
                  </div>
                </div>
              </div>
            )}

            {statusMessage && (
              <div
                className={`p-3 rounded-xl border text-xs font-sans ${
                  statusMessage.type === 'err'
                    ? 'bg-red-950/50 border-red-500/40 text-red-200'
                    : statusMessage.type === 'warn'
                    ? 'bg-amber-950/40 border-amber-500/40 text-amber-200'
                    : 'bg-emerald-950/40 border-emerald-500/40 text-emerald-200'
                }`}
              >
                {statusMessage.text}
              </div>
            )}

            {/* Bottom Action Buttons */}
            <div
              className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t"
              style={{ borderColor: 'var(--nexora-border)' }}
            >
              <button
                type="button"
                onClick={handleResetAll}
                disabled={isSaving}
                className="px-3.5 py-2 rounded-xl border text-xs font-hud font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                style={{
                  backgroundColor: 'var(--nexora-surface-elevated)',
                  borderColor: 'var(--nexora-border)',
                  color: 'var(--nexora-text-secondary)',
                }}
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset to Default</span>
              </button>

              <div className="flex flex-wrap items-center gap-2 ml-auto">
                <button
                  type="button"
                  onClick={handleApplyPreview}
                  disabled={isSaving}
                  className="px-3.5 py-2 rounded-xl border text-xs font-hud font-bold flex items-center gap-1.5 cursor-pointer"
                  style={{
                    backgroundColor: 'var(--nexora-surface-elevated)',
                    borderColor: 'var(--nexora-accent)',
                    color: 'var(--nexora-accent)',
                  }}
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>Apply Preview</span>
                </button>

                <button
                  type="button"
                  onClick={handleSaveAll}
                  disabled={isSaving}
                  className="px-4 py-2 rounded-xl border text-xs font-hud font-bold flex items-center gap-1.5 cursor-pointer shadow-lg disabled:opacity-60 nexora-keep-on-main"
                  style={{
                    backgroundColor: 'var(--nexora-main)',
                    borderColor: 'var(--nexora-accent)',
                    color: 'var(--nexora-on-main)',
                  }}
                >
                  <Check className="w-4 h-4" />
                  <span>{isSaving ? 'Saving...' : 'Save Theme'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
