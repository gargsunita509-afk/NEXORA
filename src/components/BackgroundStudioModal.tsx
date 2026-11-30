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
} from 'lucide-react';
import {
  backgroundService,
  BackgroundConfig,
  BackgroundFit,
  BackgroundPosition,
  DEFAULT_BACKGROUND_CONFIG,
  sanitizeSyncKey,
} from '../services/backgroundService';
import { resolveApiUrl } from '../services/updateService';
import { audioFX } from '../services/audio';

interface BackgroundStudioModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const SOLID_PRESETS = [
  { label: 'Default Black', color: '#050507' },
  { label: 'Deep Graphite', color: '#111315' },
  { label: 'Obsidian Ash', color: '#171a1c' },
  { label: 'Forest Dark', color: '#0c1c14' },
  { label: 'Emerald Pine', color: '#153929' },
  { label: 'Muted Sage', color: '#1d2b22' },
  { label: 'Warm Umber', color: '#1a160f' },
];

export const BackgroundStudioModal: React.FC<BackgroundStudioModalProps> = ({
  isOpen,
  onClose,
}) => {
  const [draft, setDraft] = useState<BackgroundConfig>(() => backgroundService.getConfig());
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
    setDraft(backgroundService.getConfig());
    setPendingFile(null);
    setLocalPreviewDataUrl(null);
    setStatusMessage(null);
  }, [isOpen]);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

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
      setDraft((prev) => ({ ...prev, mode: 'image' }));
      setStatusMessage({
        text: `Preview ready: ${file.name}. Adjust framing and click Save & Apply.`,
        type: 'ok',
      });
    };
    reader.readAsDataURL(file);
  };

  const handleApplyAndSave = async () => {
    audioFX.playClick();
    setIsSaving(true);
    setStatusMessage(null);

    try {
      let finalConfig = { ...draft, syncKey: sanitizeSyncKey(draft.syncKey) };

      if (finalConfig.mode === 'image' && pendingFile) {
        const uploadedUrl = await backgroundService.uploadImageFile(pendingFile, finalConfig.syncKey);
        finalConfig = { ...finalConfig, imageUrl: uploadedUrl };
      }

      if (finalConfig.mode === 'image' && !finalConfig.imageUrl) {
        setStatusMessage({ text: 'Upload a photo first or choose Default / Solid Colour.', type: 'err' });
        setIsSaving(false);
        return;
      }

      const { synced } = await backgroundService.savePreferences(finalConfig);
      setPendingFile(null);
      setLocalPreviewDataUrl(null);
      setDraft(backgroundService.getConfig());
      setStatusMessage({
        text: synced
          ? 'Background saved and synced across devices.'
          : 'Background saved locally (server sync offline).',
        type: synced ? 'ok' : 'warn',
      });
      audioFX.playSuccess();
    } catch (err: any) {
      setStatusMessage({
        text: err?.message || 'Could not save background settings.',
        type: 'err',
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleReset = async () => {
    audioFX.playClick();
    setIsSaving(true);
    setPendingFile(null);
    setLocalPreviewDataUrl(null);
    try {
      const { config, synced } = await backgroundService.resetToDefault(draft.syncKey);
      setDraft(config);
      setStatusMessage({
        text: synced ? 'Reset to default dark black and synced.' : 'Reset to default dark black.',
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
      const cleanKey = sanitizeSyncKey(draft.syncKey);
      const syncedCfg = await backgroundService.fetchSyncedPreferences(cleanKey);
      setDraft(syncedCfg);
      setPendingFile(null);
      setLocalPreviewDataUrl(null);
      setStatusMessage({
        text: `Loaded profile "${cleanKey}" from server.`,
        type: 'ok',
      });
    } catch {
      setStatusMessage({ text: 'Unable to reach sync server right now.', type: 'warn' });
    } finally {
      setIsSyncing(false);
    }
  };

  const previewImgSrc =
    draft.mode === 'image'
      ? localPreviewDataUrl || (draft.imageUrl ? resolveApiUrl(draft.imageUrl) : '')
      : '';

  const bgSizeCss =
    draft.fit === 'contain' ? 'contain' : draft.fit === 'center' ? 'auto' : 'cover';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="bg-studio-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/80 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl max-h-[92vh] overflow-y-auto rounded-2xl bg-[#111315] border border-[#2c3339] shadow-2xl text-[#f3efe6]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Modal Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#2c3339] bg-[#08090a]/80 sticky top-0 z-10">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#153929] border border-[#789c80]/40 flex items-center justify-center text-[#c9a24d]">
              <Palette className="w-4 h-4" />
            </div>
            <div>
              <h2 id="bg-studio-title" className="font-hud font-bold text-base sm:text-lg text-[#f3efe6]">
                Background Studio
              </h2>
              <p className="text-xs text-[#9c968a]">
                Personalize canvas colour or photo with live preview and profile sync
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              audioFX.playClick();
              onClose();
            }}
            className="p-2 rounded-xl bg-[#171a1c] hover:bg-[#1f2428] border border-[#2c3339] text-[#9c968a] hover:text-[#f3efe6] transition cursor-pointer"
            aria-label="Close Background Studio"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Studio Body */}
        <div className="p-5 grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Column: Live Preview + Cross-Device Sync Profile */}
          <div className="lg:col-span-5 space-y-4">
            <div>
              <div className="text-xs font-mono-code text-[#9ab8a0] uppercase tracking-wider mb-2">
                Live Preview
              </div>
              <div
                className="relative w-full aspect-video rounded-xl border border-[#2c3339] overflow-hidden bg-[#050507] flex items-center justify-center"
                style={{
                  backgroundColor:
                    draft.mode === 'solid'
                      ? draft.solidColor
                      : DEFAULT_BACKGROUND_CONFIG.solidColor,
                }}
              >
                {draft.mode === 'image' && previewImgSrc ? (
                  <div
                    className="absolute inset-0 bg-no-repeat transition-all duration-200"
                    style={{
                      backgroundImage: `url("${previewImgSrc}")`,
                      backgroundSize: bgSizeCss,
                      backgroundPosition: draft.position,
                      filter: `brightness(${draft.brightness}%)`,
                    }}
                  />
                ) : null}

                <div
                  className="absolute inset-0 pointer-events-none transition-opacity"
                  style={{
                    backgroundColor: '#050507',
                    opacity: draft.mode === 'default' ? 0 : draft.overlayOpacity / 100,
                  }}
                />

                {/* Sample HUD overlay preview */}
                <div className="relative z-10 px-4 py-3 rounded-xl bg-[#111315]/80 border border-[#789c80]/40 backdrop-blur-sm text-center max-w-[85%]">
                  <div className="text-[10px] font-mono-code text-[#c9a24d] uppercase tracking-widest">
                    NEXORA Preview
                  </div>
                  <div className="font-hud font-bold text-sm text-[#f3efe6] mt-0.5">
                    The Abhinav School
                  </div>
                  <div className="text-[11px] text-[#c9c2b6]">
                    {draft.mode === 'default'
                      ? 'Default Dark Black (#050507)'
                      : draft.mode === 'solid'
                      ? `Solid Colour (${draft.solidColor})`
                      : `${draft.fit.toUpperCase()} · ${draft.position} · ${draft.brightness}%`}
                  </div>
                </div>
              </div>
            </div>

            {/* Cross-Device Sync Profile Box */}
            <div className="p-4 rounded-xl bg-[#0b0d0e] border border-[#2c3339] space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-hud font-bold text-[#f3efe6]">
                <Cloud className="w-4 h-4 text-[#789c80]" />
                <span>Cross-Device Sync Profile</span>
              </div>
              <p className="text-[11px] text-[#9c968a] leading-relaxed">
                Enter the same profile code on mobile, tablet, desktop, or Smart Board to pull and sync this background.
              </p>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={draft.syncKey}
                  onChange={(e) => setDraft((prev) => ({ ...prev, syncKey: e.target.value }))}
                  placeholder="nexora-class11-default"
                  className="flex-1 min-w-0 px-3 py-2 rounded-lg bg-[#171a1c] border border-[#2c3339] focus:border-[#c9a24d] outline-none text-xs font-mono-code text-[#f3efe6]"
                />
                <button
                  type="button"
                  onClick={handleSyncPull}
                  disabled={isSyncing}
                  className="px-3 py-2 rounded-lg bg-[#153929] hover:bg-[#1f4f39] border border-[#789c80]/40 text-[#f3efe6] text-xs font-hud font-bold flex items-center gap-1.5 cursor-pointer shrink-0 disabled:opacity-60"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
                  <span>Load</span>
                </button>
              </div>
            </div>
          </div>

          {/* Right Column: Controls */}
          <div className="lg:col-span-7 space-y-5">
            {/* Mode Switcher Tabs */}
            <div className="grid grid-cols-3 gap-2 p-1 rounded-xl bg-[#08090a] border border-[#2c3339]">
              <button
                type="button"
                onClick={() => setDraft((prev) => ({ ...prev, mode: 'default' }))}
                className={`py-2 px-3 rounded-lg text-xs font-hud font-bold transition cursor-pointer ${
                  draft.mode === 'default'
                    ? 'bg-[#153929] text-[#f3efe6] border border-[#789c80]/40'
                    : 'text-[#9c968a] hover:text-[#f3efe6]'
                }`}
              >
                Default Black
              </button>
              <button
                type="button"
                onClick={() => setDraft((prev) => ({ ...prev, mode: 'solid' }))}
                className={`py-2 px-3 rounded-lg text-xs font-hud font-bold transition cursor-pointer ${
                  draft.mode === 'solid'
                    ? 'bg-[#153929] text-[#f3efe6] border border-[#789c80]/40'
                    : 'text-[#9c968a] hover:text-[#f3efe6]'
                }`}
              >
                Solid Colour
              </button>
              <button
                type="button"
                onClick={() => setDraft((prev) => ({ ...prev, mode: 'image' }))}
                className={`py-2 px-3 rounded-lg text-xs font-hud font-bold transition cursor-pointer ${
                  draft.mode === 'image'
                    ? 'bg-[#153929] text-[#f3efe6] border border-[#789c80]/40'
                    : 'text-[#9c968a] hover:text-[#f3efe6]'
                }`}
              >
                Photo Upload
              </button>
            </div>

            {/* Solid Colour Options */}
            {draft.mode === 'solid' && (
              <div className="p-4 rounded-xl bg-[#0b0d0e] border border-[#2c3339] space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-hud font-bold text-[#f3efe6]">Select Custom Colour</span>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={draft.solidColor}
                      onChange={(e) => setDraft((prev) => ({ ...prev, solidColor: e.target.value }))}
                      className="w-8 h-8 rounded cursor-pointer bg-transparent border border-[#2c3339]"
                      aria-label="Pick solid background color"
                    />
                    <span className="text-xs font-mono-code text-[#c9c2b6]">{draft.solidColor}</span>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  {SOLID_PRESETS.map((preset) => (
                    <button
                      key={preset.color}
                      type="button"
                      onClick={() => setDraft((prev) => ({ ...prev, solidColor: preset.color }))}
                      className={`px-2.5 py-1.5 rounded-lg border text-xs flex items-center gap-2 cursor-pointer transition ${
                        draft.solidColor.toLowerCase() === preset.color.toLowerCase()
                          ? 'border-[#c9a24d] bg-[#1f2428] text-[#f3efe6]'
                          : 'border-[#2c3339] bg-[#171a1c] text-[#c9c2b6] hover:border-[#789c80]/50'
                      }`}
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

            {/* Image Upload & Framing Options */}
            {draft.mode === 'image' && (
              <div className="p-4 rounded-xl bg-[#0b0d0e] border border-[#2c3339] space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="text-xs font-hud font-bold text-[#f3efe6] flex items-center gap-1.5">
                      <ImageIcon className="w-4 h-4 text-[#c9a24d]" />
                      <span>Upload Photo from Device Gallery</span>
                    </div>
                    <p className="text-[11px] text-[#9c968a] mt-0.5">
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
                    className="px-3.5 py-2 rounded-lg bg-[#153929] hover:bg-[#1f4f39] border border-[#789c80]/50 text-[#f3efe6] text-xs font-hud font-bold flex items-center gap-2 cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5 text-[#c9a24d]" />
                    <span>{previewImgSrc ? 'Change Photo' : 'Choose Photo'}</span>
                  </button>
                </div>

                {/* Image Fit */}
                <div className="space-y-1.5">
                  <div className="text-xs font-mono-code text-[#9ab8a0] flex items-center gap-1.5">
                    <Layers className="w-3.5 h-3.5" />
                    <span>Framing Mode</span>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {(['cover', 'contain', 'center'] as BackgroundFit[]).map((fitOpt) => (
                      <button
                        key={fitOpt}
                        type="button"
                        onClick={() => setDraft((prev) => ({ ...prev, fit: fitOpt }))}
                        className={`py-1.5 px-3 rounded-lg border text-xs font-hud font-bold uppercase cursor-pointer transition ${
                          draft.fit === fitOpt
                            ? 'bg-[#1f4f39] border-[#789c80] text-[#f3efe6]'
                            : 'bg-[#171a1c] border-[#2c3339] text-[#9c968a] hover:text-[#f3efe6]'
                        }`}
                      >
                        {fitOpt}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Image Position */}
                <div className="space-y-1.5">
                  <div className="text-xs font-mono-code text-[#9ab8a0] flex items-center gap-1.5">
                    <Move className="w-3.5 h-3.5" />
                    <span>Position</span>
                  </div>
                  <div className="grid grid-cols-5 gap-1.5">
                    {(['center', 'top', 'bottom', 'left', 'right'] as BackgroundPosition[]).map((pos) => (
                      <button
                        key={pos}
                        type="button"
                        onClick={() => setDraft((prev) => ({ ...prev, position: pos }))}
                        className={`py-1.5 px-2 rounded-lg border text-[11px] font-mono-code capitalize cursor-pointer transition ${
                          draft.position === pos
                            ? 'bg-[#1f4f39] border-[#789c80] text-[#f3efe6]'
                            : 'bg-[#171a1c] border-[#2c3339] text-[#9c968a] hover:text-[#f3efe6]'
                        }`}
                      >
                        {pos}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Brightness & Dark Overlay Sliders */}
            <div className="p-4 rounded-xl bg-[#0b0d0e] border border-[#2c3339] space-y-3">
              {draft.mode === 'image' && (
                <div>
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="font-mono-code text-[#c9c2b6] flex items-center gap-1.5">
                      <SunMedium className="w-3.5 h-3.5 text-[#c9a24d]" />
                      Brightness
                    </span>
                    <span className="font-mono-code text-[#e0be6f] tabular-nums">
                      {draft.brightness}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={30}
                    max={150}
                    value={draft.brightness}
                    onChange={(e) =>
                      setDraft((prev) => ({ ...prev, brightness: Number(e.target.value) }))
                    }
                    className="w-full accent-[#c9a24d] cursor-pointer"
                  />
                </div>
              )}

              <div>
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="font-mono-code text-[#c9c2b6]">Dark Readability Overlay</span>
                  <span className="font-mono-code text-[#9ab8a0] tabular-nums">
                    {draft.overlayOpacity}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={90}
                  value={draft.overlayOpacity}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, overlayOpacity: Number(e.target.value) }))
                  }
                  className="w-full accent-[#789c80] cursor-pointer"
                />
              </div>
            </div>

            {statusMessage && (
              <div
                className={`p-3 rounded-xl border text-xs font-sans ${
                  statusMessage.type === 'err'
                    ? 'bg-red-950/40 border-red-500/40 text-red-200'
                    : statusMessage.type === 'warn'
                    ? 'bg-[#231d12] border-[#c9a24d]/50 text-[#e0be6f]'
                    : 'bg-[#12261c] border-[#789c80]/50 text-[#b6cfb9]'
                }`}
              >
                {statusMessage.text}
              </div>
            )}

            {/* Action Buttons */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#2c3339]">
              <button
                type="button"
                onClick={handleReset}
                disabled={isSaving}
                className="px-4 py-2.5 rounded-xl bg-[#171a1c] hover:bg-[#1f2428] border border-[#2c3339] text-[#c9c2b6] hover:text-[#f3efe6] text-xs font-hud font-bold flex items-center gap-2 cursor-pointer disabled:opacity-60"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset to Default Black</span>
              </button>

              <button
                type="button"
                onClick={handleApplyAndSave}
                disabled={isSaving}
                className="px-5 py-2.5 rounded-xl bg-[#153929] hover:bg-[#1f4f39] border border-[#c9a24d]/60 text-[#f3efe6] text-xs font-hud font-bold flex items-center gap-2 cursor-pointer shadow-lg disabled:opacity-60"
              >
                <Check className="w-4 h-4 text-[#e0be6f]" />
                <span>{isSaving ? 'Saving...' : 'Save & Apply'}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
