import { resolveApiUrl } from './updateService';
import { apkAwareFetch } from './apkApiBridge';

export type BackgroundMode = 'default' | 'solid' | 'image';
export type BackgroundFit = 'cover' | 'contain' | 'center';
export type BackgroundPosition = 'center' | 'top' | 'bottom' | 'left' | 'right';

export interface BackgroundConfig {
  mode: BackgroundMode;
  solidColor: string;
  imageUrl?: string;
  fit: BackgroundFit;
  position: BackgroundPosition;
  brightness: number; // 30 to 150
  overlayOpacity: number; // 0 to 90
  syncKey: string;
  updatedAt: number;
}

export const DEFAULT_BG_SYNC_KEY = 'nexora-class11-default';

export const DEFAULT_BACKGROUND_CONFIG: BackgroundConfig = {
  mode: 'default',
  solidColor: '#050507',
  imageUrl: undefined,
  fit: 'cover',
  position: 'center',
  brightness: 100,
  overlayOpacity: 45,
  syncKey: DEFAULT_BG_SYNC_KEY,
  updatedAt: 0,
};

const BG_CACHE_KEY = 'nexora_bg_cache_v1';
const BG_SYNC_KEY_STORAGE = 'nexora_bg_sync_key';

export function sanitizeSyncKey(raw: string): string {
  const cleaned = String(raw || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, '')
    .slice(0, 48);
  return cleaned.length >= 3 ? cleaned : DEFAULT_BG_SYNC_KEY;
}

export function getSavedSyncKey(): string {
  try {
    const raw = localStorage.getItem(BG_SYNC_KEY_STORAGE);
    if (raw) return sanitizeSyncKey(raw);
  } catch {}
  return DEFAULT_BG_SYNC_KEY;
}

export function saveSyncKey(syncKey: string): string {
  const clean = sanitizeSyncKey(syncKey);
  try {
    localStorage.setItem(BG_SYNC_KEY_STORAGE, clean);
  } catch {}
  return clean;
}

class BackgroundService {
  private current: BackgroundConfig;
  private listeners = new Set<(config: BackgroundConfig) => void>();

  constructor() {
    this.current = this.loadLocalCache();
  }

  private loadLocalCache(): BackgroundConfig {
    try {
      const raw = localStorage.getItem(BG_CACHE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          return {
            ...DEFAULT_BACKGROUND_CONFIG,
            ...parsed,
            syncKey: sanitizeSyncKey(parsed.syncKey || getSavedSyncKey()),
          };
        }
      }
    } catch {}
    return { ...DEFAULT_BACKGROUND_CONFIG, syncKey: getSavedSyncKey() };
  }

  private persistLocalCache(config: BackgroundConfig): void {
    try {
      localStorage.setItem(BG_CACHE_KEY, JSON.stringify(config));
      localStorage.setItem(BG_SYNC_KEY_STORAGE, config.syncKey);
    } catch {}
  }

  private emit(config: BackgroundConfig): void {
    this.current = config;
    this.persistLocalCache(config);
    this.listeners.forEach((cb) => {
      try {
        cb(config);
      } catch {}
    });
  }

  getConfig(): BackgroundConfig {
    return this.current;
  }

  subscribe(listener: (config: BackgroundConfig) => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  async fetchSyncedPreferences(customSyncKey?: string): Promise<BackgroundConfig> {
    const syncKey = sanitizeSyncKey(customSyncKey || this.current.syncKey || getSavedSyncKey());
    try {
      const res = await apkAwareFetch(
        resolveApiUrl(`/api/backgrounds/preferences?syncKey=${encodeURIComponent(syncKey)}`),
        { cache: 'no-store' }
      );
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      const data = await res.json();
      if (data?.preferences) {
        const merged: BackgroundConfig = {
          ...DEFAULT_BACKGROUND_CONFIG,
          ...data.preferences,
          syncKey,
        };
        this.emit(merged);
        return merged;
      }
    } catch (err) {
      console.warn('[BackgroundService] Backend preference sync unavailable, keeping cached theme:', err);
    }
    return this.current;
  }

  async uploadImageFile(file: File, syncKey?: string): Promise<string> {
    if (!file || !file.type.startsWith('image/')) {
      throw new Error('Please select a valid image file (PNG, JPG, WEBP, GIF).');
    }
    if (file.size > 8 * 1024 * 1024) {
      throw new Error('Image size must be under 8 MB.');
    }

    const dataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => reject(new Error('Failed to read selected photo.'));
      reader.readAsDataURL(file);
    });

    const activeSyncKey = sanitizeSyncKey(syncKey || this.current.syncKey);
    const res = await apkAwareFetch(resolveApiUrl('/api/backgrounds/upload'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        dataUrl,
        filename: file.name,
        syncKey: activeSyncKey,
      }),
    });

    const payload = await res.json().catch(() => ({}));
    if (!res.ok || !payload?.imageUrl) {
      throw new Error(payload?.error || `Upload failed (HTTP ${res.status})`);
    }
    return String(payload.imageUrl);
  }

  async savePreferences(next: BackgroundConfig): Promise<{ config: BackgroundConfig; synced: boolean }> {
    const normalized: BackgroundConfig = {
      ...DEFAULT_BACKGROUND_CONFIG,
      ...next,
      syncKey: sanitizeSyncKey(next.syncKey),
      updatedAt: Date.now(),
    };

    try {
      const res = await apkAwareFetch(resolveApiUrl('/api/backgrounds/preferences'), {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(normalized),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data?.preferences) {
        const saved: BackgroundConfig = {
          ...normalized,
          ...data.preferences,
        };
        this.emit(saved);
        return { config: saved, synced: true };
      }
    } catch (err) {
      console.warn('[BackgroundService] Failed to sync preferences to server, saved locally:', err);
    }

    this.emit(normalized);
    return { config: normalized, synced: false };
  }

  async resetToDefault(syncKey?: string): Promise<{ config: BackgroundConfig; synced: boolean }> {
    const activeKey = sanitizeSyncKey(syncKey || this.current.syncKey);
    const resetConfig: BackgroundConfig = {
      ...DEFAULT_BACKGROUND_CONFIG,
      syncKey: activeKey,
      updatedAt: Date.now(),
    };

    try {
      const res = await apkAwareFetch(
        resolveApiUrl(`/api/backgrounds/preferences?syncKey=${encodeURIComponent(activeKey)}`),
        { method: 'DELETE' }
      );
      if (res.ok) {
        const data = await res.json().catch(() => ({}));
        const finalCfg = data?.preferences
          ? { ...resetConfig, ...data.preferences }
          : resetConfig;
        this.emit(finalCfg);
        return { config: finalCfg, synced: true };
      }
    } catch {}

    this.emit(resetConfig);
    return { config: resetConfig, synced: false };
  }
}

export const backgroundService = new BackgroundService();
