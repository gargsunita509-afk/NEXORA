import { resolveApiUrl } from './updateService';
import { apkAwareFetch } from './apkApiBridge';
import type { BackgroundConfig } from './backgroundService';
import { sanitizeSyncKey, getSavedSyncKey } from './backgroundService';

export type ThemePresetId =
  | 'emerald-gold'
  | 'midnight-black'
  | 'forest-green'
  | 'ocean-blue'
  | 'royal-purple'
  | 'crimson'
  | 'sunset-orange'
  | 'minimal-light'
  | 'custom';

export type ThemeCanvasMode = 'default' | 'solid' | 'image';

export interface ThemeConfig {
  presetId: ThemePresetId;
  name: string;
  mainColor: string;
  secondaryColor: string;
  accentColor: string;
  canvasMode: ThemeCanvasMode;
  backgroundColor: string;
  surfaceColor: string;
  textPrimary: string;
  textSecondary: string;
  syncKey: string;
  updatedAt: number;
}

export interface ThemePresetDefinition {
  id: ThemePresetId;
  name: string;
  tagline: string;
  isLight: boolean;
  mainColor: string;
  secondaryColor: string;
  accentColor: string;
  backgroundColor: string;
  surfaceColor: string;
  textPrimary: string;
  textSecondary: string;
}

export const THEME_PRESETS: ThemePresetDefinition[] = [
  {
    id: 'emerald-gold',
    name: 'Original NEXORA Emerald & Gold',
    tagline: 'Signature Graphite, Forest Green, Sage & Warm Gold',
    isLight: false,
    mainColor: '#1f4f39',
    secondaryColor: '#789c80',
    accentColor: '#c9a24d',
    backgroundColor: '#050507',
    surfaceColor: '#111315',
    textPrimary: '#f3efe6',
    textSecondary: '#c9c2b6',
  },
  {
    id: 'midnight-black',
    name: 'Midnight Black',
    tagline: 'Pure Obsidian, Charcoal Slate & Platinum Silver',
    isLight: false,
    mainColor: '#1c2430',
    secondaryColor: '#64748b',
    accentColor: '#e2e8f0',
    backgroundColor: '#030406',
    surfaceColor: '#0c0f14',
    textPrimary: '#f8fafc',
    textSecondary: '#94a3b8',
  },
  {
    id: 'forest-green',
    name: 'Forest Green',
    tagline: 'Deep Pine Canopy, Moss Sage & Mint Highlights',
    isLight: false,
    mainColor: '#166534',
    secondaryColor: '#4ade80',
    accentColor: '#eab308',
    backgroundColor: '#040a07',
    surfaceColor: '#0b1912',
    textPrimary: '#ecfdf5',
    textSecondary: '#a7f3d0',
  },
  {
    id: 'ocean-blue',
    name: 'Ocean Blue',
    tagline: 'Deep Abyssal Navy, Teal Mist & Crisp Sky',
    isLight: false,
    mainColor: '#0369a1',
    secondaryColor: '#38bdf8',
    accentColor: '#22d3ee',
    backgroundColor: '#030812',
    surfaceColor: '#0b1424',
    textPrimary: '#f0f9ff',
    textSecondary: '#bae6fd',
  },
  {
    id: 'royal-purple',
    name: 'Royal Purple',
    tagline: 'Velvet Indigo, Lavender Glow & Champagne Gold',
    isLight: false,
    mainColor: '#5b21b6',
    secondaryColor: '#a78bfa',
    accentColor: '#f59e0b',
    backgroundColor: '#07050e',
    surfaceColor: '#120e21',
    textPrimary: '#faf5ff',
    textSecondary: '#ddd6fe',
  },
  {
    id: 'crimson',
    name: 'Crimson',
    tagline: 'Garnet Obsidian, Rose Slate & Warm Amber',
    isLight: false,
    mainColor: '#991b1b',
    secondaryColor: '#fb7185',
    accentColor: '#f59e0b',
    backgroundColor: '#090406',
    surfaceColor: '#170a0f',
    textPrimary: '#fff1f2',
    textSecondary: '#fecdd3',
  },
  {
    id: 'sunset-orange',
    name: 'Sunset Orange',
    tagline: 'Volcanic Umber, Terracotta Dusk & Solar Gold',
    isLight: false,
    mainColor: '#c2410c',
    secondaryColor: '#fb923c',
    accentColor: '#fbbf24',
    backgroundColor: '#090604',
    surfaceColor: '#17100b',
    textPrimary: '#fff7ed',
    textSecondary: '#fed7aa',
  },
  {
    id: 'minimal-light',
    name: 'Minimal Light',
    tagline: 'Clean Daylight Ivory, Deep Emerald & Crisp Ink',
    isLight: true,
    mainColor: '#14532d',
    secondaryColor: '#475569',
    accentColor: '#b45309',
    backgroundColor: '#f5f6f3',
    surfaceColor: '#ffffff',
    textPrimary: '#111827',
    textSecondary: '#4b5563',
  },
  {
    id: 'custom',
    name: 'Custom Theme',
    tagline: 'Personalized Palette with Live Contrast Guard',
    isLight: false,
    mainColor: '#1f4f39',
    secondaryColor: '#789c80',
    accentColor: '#c9a24d',
    backgroundColor: '#050507',
    surfaceColor: '#111315',
    textPrimary: '#f3efe6',
    textSecondary: '#c9c2b6',
  },
];

export const DEFAULT_THEME_CONFIG: ThemeConfig = {
  presetId: 'emerald-gold',
  name: 'Original NEXORA Emerald & Gold',
  mainColor: '#1f4f39',
  secondaryColor: '#789c80',
  accentColor: '#c9a24d',
  canvasMode: 'default',
  backgroundColor: '#050507',
  surfaceColor: '#111315',
  textPrimary: '#f3efe6',
  textSecondary: '#c9c2b6',
  syncKey: 'nexora-class11-default',
  updatedAt: 0,
};

const THEME_CACHE_KEY = 'nexora_theme_config_v1';

// ---------------------------------------------------------------------------
// Colour Conversion & WCAG 2.1 Contrast Utilities
// ---------------------------------------------------------------------------

export function normalizeHex(hex: string, fallback = '#050507'): string {
  const cleaned = String(hex || '').trim();
  if (/^#[0-9a-fA-F]{6}$/.test(cleaned)) {
    return cleaned.toLowerCase();
  }
  if (/^#[0-9a-fA-F]{3}$/.test(cleaned)) {
    const r = cleaned[1];
    const g = cleaned[2];
    const b = cleaned[3];
    return `#${r}${r}${g}${g}${b}${b}`.toLowerCase();
  }
  return fallback.toLowerCase();
}

export function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const clean = normalizeHex(hex).slice(1);
  return {
    r: parseInt(clean.slice(0, 2), 16),
    g: parseInt(clean.slice(2, 4), 16),
    b: parseInt(clean.slice(4, 6), 16),
  };
}

export function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (n: number) => Math.min(255, Math.max(0, Math.round(Number(n) || 0)));
  const toHex = (n: number) => clamp(n).toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

export function hexToHsl(hex: string): { h: number; s: number; l: number } {
  const { r: r255, g: g255, b: b255 } = hexToRgb(hex);
  const r = r255 / 255;
  const g = g255 / 255;
  const b = b255 / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r:
        h = (g - b) / d + (g < b ? 6 : 0);
        break;
      case g:
        h = (b - r) / d + 2;
        break;
      case b:
        h = (r - g) / d + 4;
        break;
    }
    h /= 6;
  }

  return {
    h: Math.round(h * 360),
    s: Math.round(s * 100),
    l: Math.round(l * 100),
  };
}

export function hslToHex(h: number, s: number, l: number): string {
  const hue = ((Number(h) || 0) % 360 + 360) % 360;
  const sat = Math.min(100, Math.max(0, Number(s) || 0)) / 100;
  const light = Math.min(100, Math.max(0, Number(l) || 0)) / 100;

  const c = (1 - Math.abs(2 * light - 1)) * sat;
  const x = c * (1 - Math.abs(((hue / 60) % 2) - 1));
  const m = light - c / 2;
  let r = 0;
  let g = 0;
  let b = 0;

  if (hue < 60) {
    r = c; g = x; b = 0;
  } else if (hue < 120) {
    r = x; g = c; b = 0;
  } else if (hue < 180) {
    r = 0; g = c; b = x;
  } else if (hue < 240) {
    r = 0; g = x; b = c;
  } else if (hue < 300) {
    r = x; g = 0; b = c;
  } else {
    r = c; g = 0; b = x;
  }

  return rgbToHex((r + m) * 255, (g + m) * 255, (b + m) * 255);
}

export function mixHex(hexA: string, hexB: string, weightB: number): string {
  const w = Math.min(1, Math.max(0, weightB));
  const a = hexToRgb(hexA);
  const b = hexToRgb(hexB);
  return rgbToHex(
    a.r * (1 - w) + b.r * w,
    a.g * (1 - w) + b.g * w,
    a.b * (1 - w) + b.b * w
  );
}

export function rgbaFromHex(hex: string, alpha: number): string {
  const { r, g, b } = hexToRgb(hex);
  const a = Math.min(1, Math.max(0, alpha));
  return `rgba(${r}, ${g}, ${b}, ${a})`;
}

export function getRelativeLuminance(hex: string): number {
  const { r, g, b } = hexToRgb(hex);
  const toLinear = (c: number) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

export function getContrastRatio(hex1: string, hex2: string): number {
  const l1 = getRelativeLuminance(hex1);
  const l2 = getRelativeLuminance(hex2);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return Number(((lighter + 0.05) / (darker + 0.05)).toFixed(2));
}

export function isLightHex(hex: string): boolean {
  return getRelativeLuminance(hex) > 0.36;
}

export function ensureAccessibleTextColor(
  bgHex: string,
  preferredTextHex: string,
  minRatio = 4.5
): string {
  const bg = normalizeHex(bgHex, '#050507');
  const pref = normalizeHex(preferredTextHex, '#f3efe6');
  if (getContrastRatio(bg, pref) >= minRatio) {
    return pref;
  }
  const lightCandidate = '#f8fafc';
  const darkCandidate = '#0f172a';
  return getContrastRatio(bg, lightCandidate) >= getContrastRatio(bg, darkCandidate)
    ? lightCandidate
    : darkCandidate;
}

export function getContrastRating(ratio: number): {
  level: 'AAA' | 'AA' | 'AA-Large' | 'Low';
  passesAA: boolean;
  label: string;
} {
  if (ratio >= 7) {
    return { level: 'AAA', passesAA: true, label: `AAA (${ratio.toFixed(2)}:1)` };
  }
  if (ratio >= 4.5) {
    return { level: 'AA', passesAA: true, label: `AA (${ratio.toFixed(2)}:1)` };
  }
  if (ratio >= 3) {
    return { level: 'AA-Large', passesAA: false, label: `Large Text Only (${ratio.toFixed(2)}:1)` };
  }
  return { level: 'Low', passesAA: false, label: `Low Contrast (${ratio.toFixed(2)}:1)` };
}

export function buildConfigFromPreset(
  presetId: ThemePresetId,
  syncKey = 'nexora-class11-default'
): ThemeConfig {
  const preset = THEME_PRESETS.find((p) => p.id === presetId) || THEME_PRESETS[0];
  return {
    presetId: preset.id,
    name: preset.name,
    mainColor: preset.mainColor,
    secondaryColor: preset.secondaryColor,
    accentColor: preset.accentColor,
    canvasMode: 'default',
    backgroundColor: preset.backgroundColor,
    surfaceColor: preset.surfaceColor,
    textPrimary: preset.textPrimary,
    textSecondary: preset.textSecondary,
    syncKey: sanitizeSyncKey(syncKey),
    updatedAt: Date.now(),
  };
}

export function sanitizeThemeConfig(raw: any, fallbackSyncKey?: string): ThemeConfig {
  const syncKey = sanitizeSyncKey(raw?.syncKey || fallbackSyncKey || getSavedSyncKey());
  const validPreset = THEME_PRESETS.some((p) => p.id === raw?.presetId)
    ? (raw.presetId as ThemePresetId)
    : DEFAULT_THEME_CONFIG.presetId;
  const base = buildConfigFromPreset(validPreset, syncKey);

  const canvasMode: ThemeCanvasMode =
    raw?.canvasMode === 'solid' || raw?.canvasMode === 'image' ? raw.canvasMode : 'default';

  const bgColor = normalizeHex(raw?.backgroundColor, base.backgroundColor);
  const bgIsLight = isLightHex(bgColor);
  const defaultSurface = bgIsLight ? mixHex(bgColor, '#ffffff', 0.8) : mixHex(bgColor, '#1c2026', 0.35);

  return {
    presetId: validPreset,
    name:
      typeof raw?.name === 'string' && raw.name.trim()
        ? raw.name.trim().slice(0, 60)
        : base.name,
    mainColor: normalizeHex(raw?.mainColor, base.mainColor),
    secondaryColor: normalizeHex(raw?.secondaryColor, base.secondaryColor),
    accentColor: normalizeHex(raw?.accentColor, base.accentColor),
    canvasMode,
    backgroundColor: bgColor,
    surfaceColor: normalizeHex(raw?.surfaceColor, raw?.presetId === 'custom' ? defaultSurface : base.surfaceColor),
    textPrimary: normalizeHex(raw?.textPrimary, base.textPrimary),
    textSecondary: normalizeHex(raw?.textSecondary, base.textSecondary),
    syncKey,
    updatedAt: Number(raw?.updatedAt) || Date.now(),
  };
}

export function applyThemeToDocument(theme: ThemeConfig, bgConfig?: BackgroundConfig): void {
  if (typeof document === 'undefined') return;

  const root = document.documentElement;
  const bg = normalizeHex(theme.backgroundColor, DEFAULT_THEME_CONFIG.backgroundColor);
  const isLight = isLightHex(bg);

  const surface = normalizeHex(
    theme.surfaceColor,
    isLight ? '#ffffff' : mixHex(bg, '#171a1c', 0.65)
  );
  const surfaceDeep = isLight ? mixHex(bg, '#e2e8f0', 0.45) : mixHex(bg, '#000000', 0.35);
  const surfaceElevated = isLight ? '#ffffff' : mixHex(surface, '#ffffff', 0.05);
  const surfaceHover = isLight ? mixHex(surface, theme.mainColor, 0.06) : mixHex(surface, '#ffffff', 0.09);

  const main = normalizeHex(theme.mainColor, DEFAULT_THEME_CONFIG.mainColor);
  const mainDeep = mixHex(main, '#000000', 0.32);
  const mainBright = mixHex(main, '#ffffff', 0.16);
  const secondary = normalizeHex(theme.secondaryColor, DEFAULT_THEME_CONFIG.secondaryColor);
  const secondaryLight = mixHex(secondary, '#ffffff', 0.25);
  const accent = normalizeHex(theme.accentColor, DEFAULT_THEME_CONFIG.accentColor);
  const accentHover = isLight ? mixHex(accent, '#000000', 0.12) : mixHex(accent, '#ffffff', 0.14);

  const textPrimary = normalizeHex(theme.textPrimary, isLight ? '#111827' : '#f3efe6');
  const textSecondary = normalizeHex(theme.textSecondary, isLight ? '#4b5563' : '#c9c2b6');
  const textMuted = isLight ? mixHex(textSecondary, bg, 0.25) : mixHex(textSecondary, bg, 0.35);

  const onMain = ensureAccessibleTextColor(main, '#ffffff', 4.5);
  const onAccent = ensureAccessibleTextColor(accent, '#050507', 4.5);

  const border = rgbaFromHex(secondary, isLight ? 0.34 : 0.26);
  const borderStrong = rgbaFromHex(accent, isLight ? 0.55 : 0.42);
  const glassBg = isLight
    ? `linear-gradient(145deg, ${rgbaFromHex(surface, 0.94)} 0%, ${rgbaFromHex(bg, 0.96)} 100%)`
    : `linear-gradient(145deg, ${rgbaFromHex(surfaceElevated, 0.88)} 0%, ${rgbaFromHex(surfaceDeep, 0.94)} 100%)`;
  const glassGlowBg = isLight
    ? `linear-gradient(145deg, ${rgbaFromHex(surface, 0.96)} 0%, ${rgbaFromHex(mixHex(surface, main, 0.05), 0.96)} 100%)`
    : `linear-gradient(145deg, ${rgbaFromHex(mixHex(surface, main, 0.16), 0.9)} 0%, ${rgbaFromHex(surfaceDeep, 0.95)} 100%)`;
  const radialGlow = `radial-gradient(circle at 50% 0%, ${rgbaFromHex(main, isLight ? 0.08 : 0.16)} 0%, transparent 58%)`;

  root.style.setProperty('--nexora-bg', bg);
  root.style.setProperty('--nexora-black', bg);
  root.style.setProperty('--nexora-surface', surface);
  root.style.setProperty('--nexora-graphite', surface);
  root.style.setProperty('--nexora-surface-deep', surfaceDeep);
  root.style.setProperty('--nexora-surface-elevated', surfaceElevated);
  root.style.setProperty('--nexora-graphite-elevated', surfaceElevated);
  root.style.setProperty('--nexora-surface-hover', surfaceHover);

  root.style.setProperty('--nexora-main', main);
  root.style.setProperty('--nexora-forest', main);
  root.style.setProperty('--nexora-main-deep', mainDeep);
  root.style.setProperty('--nexora-main-bright', mainBright);
  root.style.setProperty('--nexora-forest-bright', mainBright);

  root.style.setProperty('--nexora-secondary', secondary);
  root.style.setProperty('--nexora-sage', secondary);
  root.style.setProperty('--nexora-secondary-light', secondaryLight);

  root.style.setProperty('--nexora-accent', accent);
  root.style.setProperty('--nexora-gold', accent);
  root.style.setProperty('--nexora-accent-hover', accentHover);
  root.style.setProperty('--nexora-on-main', onMain);
  root.style.setProperty('--nexora-on-accent', onAccent);

  root.style.setProperty('--nexora-text-primary', textPrimary);
  root.style.setProperty('--nexora-ivory', textPrimary);
  root.style.setProperty('--nexora-text-secondary', textSecondary);
  root.style.setProperty('--nexora-text-muted', textMuted);
  root.style.setProperty('--nexora-muted', textMuted);

  root.style.setProperty('--nexora-border', border);
  root.style.setProperty('--nexora-border-strong', borderStrong);
  root.style.setProperty('--nexora-glass-bg', glassBg);
  root.style.setProperty('--nexora-glass-glow-bg', glassGlowBg);
  root.style.setProperty('--nexora-radial-glow', radialGlow);

  root.dataset.nexoraThemeMode = isLight ? 'light' : 'dark';
  root.dataset.nexoraPreset = theme.presetId;
  root.style.colorScheme = isLight ? 'light' : 'dark';

  if (isLight) {
    root.classList.remove('dark');
  } else {
    root.classList.add('dark');
  }

  // Keep Android system status bar / meta theme-color in sync
  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) {
    metaTheme.setAttribute('content', bg);
  }

  // Body fallback background sync when no photo wallpaper overrides it
  if (document.body) {
    const activeBg =
      bgConfig && bgConfig.mode === 'solid'
        ? normalizeHex(bgConfig.solidColor, bg)
        : bg;
    document.body.style.backgroundColor = activeBg;
    document.body.style.color = textPrimary;
  }
}

class ThemeService {
  private current: ThemeConfig;
  private preview: ThemeConfig | null = null;
  private listeners = new Set<(config: ThemeConfig) => void>();

  constructor() {
    this.current = this.loadLocalCache();
  }

  private loadLocalCache(): ThemeConfig {
    try {
      const raw = localStorage.getItem(THEME_CACHE_KEY);
      if (raw) {
        return sanitizeThemeConfig(JSON.parse(raw), getSavedSyncKey());
      }
    } catch {}
    return { ...DEFAULT_THEME_CONFIG, syncKey: getSavedSyncKey() };
  }

  private persistLocalCache(config: ThemeConfig): void {
    try {
      localStorage.setItem(THEME_CACHE_KEY, JSON.stringify(config));
    } catch {}
  }

  private emit(config: ThemeConfig): void {
    this.listeners.forEach((cb) => {
      try {
        cb(config);
      } catch {}
    });
  }

  getConfig(): ThemeConfig {
    return this.preview || this.current;
  }

  getSavedConfig(): ThemeConfig {
    return this.current;
  }

  subscribe(listener: (config: ThemeConfig) => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  previewTheme(next: ThemeConfig): ThemeConfig {
    const normalized = sanitizeThemeConfig(next, this.current.syncKey);
    this.preview = normalized;
    this.emit(normalized);
    return normalized;
  }

  clearPreview(): ThemeConfig {
    this.preview = null;
    this.emit(this.current);
    return this.current;
  }

  async applyAndSave(next: ThemeConfig): Promise<{ config: ThemeConfig; synced: boolean }> {
    const normalized = sanitizeThemeConfig(
      { ...next, updatedAt: Date.now() },
      this.current.syncKey
    );
    this.preview = null;
    this.current = normalized;
    this.persistLocalCache(normalized);
    this.emit(normalized);

    try {
      const res = await apkAwareFetch(resolveApiUrl('/api/theme/preferences'), {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(normalized),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data?.preferences) {
        const syncedCfg = sanitizeThemeConfig(data.preferences, normalized.syncKey);
        this.current = syncedCfg;
        this.persistLocalCache(syncedCfg);
        this.emit(syncedCfg);
        return { config: syncedCfg, synced: true };
      }
    } catch (err) {
      console.warn('[ThemeService] Backend theme sync unavailable, saved locally:', err);
    }

    return { config: normalized, synced: false };
  }

  async fetchSyncedPreferences(customSyncKey?: string): Promise<ThemeConfig> {
    const syncKey = sanitizeSyncKey(customSyncKey || this.current.syncKey || getSavedSyncKey());
    try {
      const res = await apkAwareFetch(
        resolveApiUrl(`/api/theme/preferences?syncKey=${encodeURIComponent(syncKey)}`),
        { cache: 'no-store' }
      );
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      const data = await res.json();
      if (data?.preferences) {
        const merged = sanitizeThemeConfig(data.preferences, syncKey);
        this.preview = null;
        this.current = merged;
        this.persistLocalCache(merged);
        this.emit(merged);
        return merged;
      }
    } catch (err) {
      console.warn('[ThemeService] Backend theme fetch unavailable, keeping cached theme:', err);
    }
    return this.current;
  }

  async resetToDefault(syncKey?: string): Promise<{ config: ThemeConfig; synced: boolean }> {
    const activeKey = sanitizeSyncKey(syncKey || this.current.syncKey);
    const resetCfg: ThemeConfig = {
      ...DEFAULT_THEME_CONFIG,
      syncKey: activeKey,
      updatedAt: Date.now(),
    };
    this.preview = null;
    this.current = resetCfg;
    this.persistLocalCache(resetCfg);
    this.emit(resetCfg);

    try {
      const res = await apkAwareFetch(
        resolveApiUrl(`/api/theme/preferences?syncKey=${encodeURIComponent(activeKey)}`),
        { method: 'DELETE' }
      );
      if (res.ok) {
        const data = await res.json().catch(() => ({}));
        const finalCfg = data?.preferences
          ? sanitizeThemeConfig(data.preferences, activeKey)
          : resetCfg;
        this.current = finalCfg;
        this.persistLocalCache(finalCfg);
        this.emit(finalCfg);
        return { config: finalCfg, synced: true };
      }
    } catch {}

    return { config: resetCfg, synced: false };
  }
}

export const themeService = new ThemeService();
