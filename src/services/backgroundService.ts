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
export const LOCAL_WALLPAPER_REF = 'idb://active-wallpaper';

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
const IDB_NAME = 'nexora_local_appearance_db';
const IDB_STORE = 'wallpapers';

const memoryWallpaperCache = new Map<string, string>();

function openWallpaperDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(IDB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(IDB_STORE)) {
          db.createObjectStore(IDB_STORE);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function idbSetWallpaper(key: string, dataUrl: string): Promise<boolean> {
  memoryWallpaperCache.set(key, dataUrl);
  const db = await openWallpaperDb();
  if (!db) return false;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      const store = tx.objectStore(IDB_STORE);
      store.put(dataUrl, key);
      tx.oncomplete = () => {
        try { db.close(); } catch {}
        resolve(true);
      };
      tx.onerror = () => {
        try { db.close(); } catch {}
        resolve(false);
      };
    } catch {
      try { db.close(); } catch {}
      resolve(false);
    }
  });
}

async function idbGetWallpaper(key: string): Promise<string | null> {
  if (memoryWallpaperCache.has(key)) {
    return memoryWallpaperCache.get(key) || null;
  }
  const db = await openWallpaperDb();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const store = tx.objectStore(IDB_STORE);
      const req = store.get(key);
      req.onsuccess = () => {
        const val = typeof req.result === 'string' ? req.result : null;
        if (val) {
          memoryWallpaperCache.set(key, val);
        }
        try { db.close(); } catch {}
        resolve(val);
      };
      req.onerror = () => {
        try { db.close(); } catch {}
        resolve(null);
      };
    } catch {
      try { db.close(); } catch {}
      resolve(null);
    }
  });
}

async function idbDeleteWallpaper(key: string): Promise<void> {
  memoryWallpaperCache.delete(key);
  const db = await openWallpaperDb();
  if (!db) return;
  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      const store = tx.objectStore(IDB_STORE);
      store.delete(key);
      tx.oncomplete = () => {
        try { db.close(); } catch {}
        resolve();
      };
      tx.onerror = () => {
        try { db.close(); } catch {}
        resolve();
      };
    } catch {
      try { db.close(); } catch {}
      resolve();
    }
  });
}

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

function sanitizeStoredConfig(raw: any): BackgroundConfig {
  const merged: BackgroundConfig = {
    ...DEFAULT_BACKGROUND_CONFIG,
    ...(raw && typeof raw === 'object' ? raw : {}),
    syncKey: sanitizeSyncKey(raw?.syncKey || getSavedSyncKey()),
  };
  // Strip legacy shared server image paths so other devices' uploaded server photos never leak
  if (
    typeof merged.imageUrl === 'string' &&
    merged.imageUrl.startsWith('/api/backgrounds/')
  ) {
    merged.imageUrl = undefined;
    if (merged.mode === 'image') {
      merged.mode = 'default';
    }
  }
  return merged;
}

class BackgroundService {
  private current: BackgroundConfig;
  private resolvedImageDataUrl: string | null = null;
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
          const clean = sanitizeStoredConfig(parsed);
          if (clean.imageUrl && clean.imageUrl.startsWith('data:image/')) {
            this.resolvedImageDataUrl = clean.imageUrl;
          }
          return clean;
        }
      }
    } catch {}
    return { ...DEFAULT_BACKGROUND_CONFIG, syncKey: getSavedSyncKey() };
  }

  private persistLocalCache(config: BackgroundConfig): void {
    try {
      const storable: BackgroundConfig = {
        ...config,
        // Never bloat localStorage with giant raw base64 strings when IndexedDB ref is active
        imageUrl:
          config.imageUrl &&
          config.imageUrl.startsWith('data:image/') &&
          memoryWallpaperCache.has(LOCAL_WALLPAPER_REF)
            ? LOCAL_WALLPAPER_REF
            : config.imageUrl,
      };
      localStorage.setItem(BG_CACHE_KEY, JSON.stringify(storable));
      localStorage.setItem(BG_SYNC_KEY_STORAGE, storable.syncKey);
    } catch {}
  }

  private emit(config: BackgroundConfig): void {
    this.current = { ...config };
    this.persistLocalCache(this.current);
    this.listeners.forEach((cb) => {
      try {
        cb(this.current);
      } catch {}
    });
  }

  getConfig(): BackgroundConfig {
    return this.current;
  }

  getResolvedImageUrl(imageUrl?: string): string | null {
    const candidate = imageUrl !== undefined ? imageUrl : this.current.imageUrl;
    if (!candidate || typeof candidate !== 'string') return null;
    if (candidate === LOCAL_WALLPAPER_REF) {
      return this.resolvedImageDataUrl || memoryWallpaperCache.get(LOCAL_WALLPAPER_REF) || null;
    }
    if (candidate.startsWith('data:image/')) {
      return candidate;
    }
    if (candidate.startsWith('blob:')) {
      return candidate;
    }
    return null;
  }

  subscribe(listener: (config: BackgroundConfig) => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  async hydrateLocalImage(): Promise<BackgroundConfig> {
    const fresh = this.loadLocalCache();
    this.current = fresh;

    if (fresh.mode === 'image' && fresh.imageUrl === LOCAL_WALLPAPER_REF) {
      const dataUrl = await idbGetWallpaper(LOCAL_WALLPAPER_REF);
      if (dataUrl && dataUrl.startsWith('data:image/')) {
        this.resolvedImageDataUrl = dataUrl;
        this.emit(fresh);
        return this.current;
      }
      // Graceful fallback if IndexedDB entry was evicted or corrupted
      const fallbackCfg: BackgroundConfig = {
        ...fresh,
        mode: 'default',
        imageUrl: undefined,
      };
      this.resolvedImageDataUrl = null;
      this.emit(fallbackCfg);
      return this.current;
    }

    if (fresh.mode === 'image' && fresh.imageUrl?.startsWith('data:image/')) {
      this.resolvedImageDataUrl = fresh.imageUrl;
      // Migrate oversized inline dataUrl into IndexedDB automatically
      await idbSetWallpaper(LOCAL_WALLPAPER_REF, fresh.imageUrl);
      const migrated: BackgroundConfig = {
        ...fresh,
        imageUrl: LOCAL_WALLPAPER_REF,
      };
      this.emit(migrated);
      return this.current;
    }

    return this.current;
  }

  // Preserved method signature — strictly device-local (no shared server/cloud sync)
  async fetchSyncedPreferences(_customSyncKey?: string): Promise<BackgroundConfig> {
    return this.hydrateLocalImage();
  }

  async uploadImageFile(file: File, _syncKey?: string): Promise<string> {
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

    if (!dataUrl.startsWith('data:image/')) {
      throw new Error('Selected file could not be decoded as an image.');
    }

    this.resolvedImageDataUrl = dataUrl;
    const savedToIdb = await idbSetWallpaper(LOCAL_WALLPAPER_REF, dataUrl);
    if (!savedToIdb && dataUrl.length < 350000) {
      // Safe inline fallback only for small images if IndexedDB is blocked
      return dataUrl;
    }
    return LOCAL_WALLPAPER_REF;
  }

  async savePreferences(next: BackgroundConfig): Promise<{ config: BackgroundConfig; synced: boolean }> {
    const normalized: BackgroundConfig = sanitizeStoredConfig({
      ...next,
      updatedAt: Date.now(),
    });

    if (normalized.mode === 'image' && normalized.imageUrl?.startsWith('data:image/')) {
      this.resolvedImageDataUrl = normalized.imageUrl;
      const savedToIdb = await idbSetWallpaper(LOCAL_WALLPAPER_REF, normalized.imageUrl);
      if (savedToIdb) {
        normalized.imageUrl = LOCAL_WALLPAPER_REF;
      }
    }

    if (normalized.mode === 'image' && normalized.imageUrl === LOCAL_WALLPAPER_REF && !this.resolvedImageDataUrl) {
      const fromIdb = await idbGetWallpaper(LOCAL_WALLPAPER_REF);
      if (fromIdb) {
        this.resolvedImageDataUrl = fromIdb;
      } else {
        normalized.mode = 'default';
        normalized.imageUrl = undefined;
      }
    }

    if (normalized.mode !== 'image' && !normalized.imageUrl) {
      this.resolvedImageDataUrl = null;
      await idbDeleteWallpaper(LOCAL_WALLPAPER_REF);
    }

    this.emit(normalized);
    return { config: this.current, synced: false };
  }

  async resetToDefault(syncKey?: string): Promise<{ config: BackgroundConfig; synced: boolean }> {
    const activeKey = sanitizeSyncKey(syncKey || this.current.syncKey);
    const resetConfig: BackgroundConfig = {
      ...DEFAULT_BACKGROUND_CONFIG,
      syncKey: activeKey,
      updatedAt: Date.now(),
    };

    this.resolvedImageDataUrl = null;
    await idbDeleteWallpaper(LOCAL_WALLPAPER_REF);
    this.emit(resetConfig);
    return { config: resetConfig, synced: false };
  }
}

export const backgroundService = new BackgroundService();
