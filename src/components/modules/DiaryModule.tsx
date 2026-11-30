import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  BookMarked,
  Plus,
  Calendar,
  Tag,
  Trash2,
  Edit3,
  Upload,
  FileText,
  Image as ImageIcon,
  Eye,
  Download,
  CheckCircle2,
  AlertCircle,
  Clock,
  ShieldAlert,
  Lock,
  RefreshCw,
  Search,
  Filter,
  X,
  Send,
  Sparkles,
  Paperclip,
  CloudOff,
} from 'lucide-react';
import { DiaryEntry, DiaryAttachment, StreamType, StaffUser } from '../../types';
import { staffContentService } from '../../services/staffContentService';
import { formatReadableDate, type DiaryCycleInfo } from '../../utils/diaryHelper';
import {
  isAndroidApkEnvironment,
  saveBase64PdfViaAndroidBridge,
} from '../../utils/pdfGenerator';

const SUBJECT_CATALOG = [
  { id: 'eng', name: 'English' },
  { id: 'phy', name: 'Physics' },
  { id: 'chem', name: 'Chemistry' },
  { id: 'math', name: 'Mathematics' },
  { id: 'bio', name: 'Biology' },
  { id: 'acc', name: 'Accountancy' },
  { id: 'bst', name: 'Business Studies' },
  { id: 'eco', name: 'Economics' },
  { id: 'hist', name: 'History' },
  { id: 'pol', name: 'Political Science' },
  { id: 'geo', name: 'Geography' },
  { id: 'pe', name: 'Physical Education' },
  { id: 'ai', name: 'Artificial Intelligence' },
  { id: 'art', name: 'Fine Art' },
];

interface DiaryModuleProps {
  selectedStream?: StreamType | 'ALL';
  onRequestStaffLogin?: () => void;
}

export const DiaryModule: React.FC<DiaryModuleProps> = ({
  selectedStream = 'ALL',
  onRequestStaffLogin,
}) => {
  const [staffUser, setStaffUser] = useState<StaffUser | null>(
    staffContentService.getCurrentStaffUser()
  );
  const [entries, setEntries] = useState<DiaryEntry[]>(
    staffContentService.getMemoryDiaryEntries()
  );
  const [cycleInfo, setCycleInfo] = useState<DiaryCycleInfo>(() =>
    staffContentService.getDiaryCycleState()
  );
  const [loading, setLoading] = useState(false);
  const [isOfflineMode, setIsOfflineMode] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [statusBanner, setStatusBanner] = useState<string | null>(null);

  // Filters
  const [streamFilter, setStreamFilter] = useState<StreamType | 'ALL'>(selectedStream);
  const [typeFilter, setTypeFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'published' | 'draft'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  // Composer / Editor state
  const [isComposing, setIsComposing] = useState(false);
  const [editingEntryId, setEditingEntryId] = useState<string | null>(null);
  const [baseVersion, setBaseVersion] = useState<number | undefined>(undefined);
  const [date, setDate] = useState(() => staffContentService.getActiveDiaryCycleDate());
  const [title, setTitle] = useState('');
  const [subject, setSubject] = useState(SUBJECT_CATALOG[0]?.name || 'English');
  const [type, setType] = useState<
    'Homework' | 'Remark' | 'Notice' | 'Announcement' | 'Circular'
  >('Homework');
  const [targetStream, setTargetStream] = useState<StreamType | 'ALL'>(
    selectedStream === 'ALL' ? 'ALL' : selectedStream
  );
  const [content, setContent] = useState('');
  const [homework, setHomework] = useState('');
  const [remarks, setRemarks] = useState('');
  const [notices, setNotices] = useState('');
  const [publishStatus, setPublishStatus] = useState<'published' | 'draft'>('published');
  const [attachments, setAttachments] = useState<DiaryAttachment[]>([]);
  const [uploadingFile, setUploadingFile] = useState(false);
  const [savingEntry, setSavingEntry] = useState(false);
  const [showPreviewModal, setShowPreviewModal] = useState(false);

  // Confirmation & Attachment Viewer modals
  const [confirmDeleteEntry, setConfirmDeleteEntry] = useState<DiaryEntry | null>(null);
  const [previewAttachment, setPreviewAttachment] = useState<{
    attachment: DiaryAttachment;
    url: string;
  } | null>(null);
  const [conflictEntry, setConflictEntry] = useState<DiaryEntry | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const updateCycle = () => {
      setCycleInfo(staffContentService.getDiaryCycleState());
    };
    updateCycle();
    const interval = setInterval(updateCycle, 10000);

    const unsub = staffContentService.subscribe(() => {
      setStaffUser(staffContentService.getCurrentStaffUser());
      setEntries(staffContentService.getMemoryDiaryEntries());
      setCycleInfo(staffContentService.getDiaryCycleState());
    });
    return () => {
      clearInterval(interval);
      unsub();
    };
  }, []);

  const formatCountdown = (ms: number): string => {
    if (ms <= 0) return 'Refreshing now...';
    const totalSec = Math.floor(ms / 1000);
    const hours = Math.floor(totalSec / 3600);
    const minutes = Math.floor((totalSec % 3600) / 60);
    const seconds = totalSec % 60;
    if (hours > 0) {
      return `${hours}h ${minutes}m ${seconds}s`;
    }
    return `${minutes}m ${seconds}s`;
  };

  useEffect(() => {
    if (staffUser) {
      loadDiaryEntries();
    } else {
      setEntries([]);
    }
  }, [staffUser?.id]);

  const loadDiaryEntries = async () => {
    setLoading(true);
    setErrorMsg(null);
    const res = await staffContentService.fetchDiaryEntries();
    setLoading(false);
    setIsOfflineMode(res.offline);
    setCycleInfo(staffContentService.getDiaryCycleState());
    if (res.error) {
      setErrorMsg(res.error);
    } else {
      setEntries(res.entries);
    }
  };

  const resetComposer = () => {
    setEditingEntryId(null);
    setBaseVersion(undefined);
    setDate(staffContentService.getActiveDiaryCycleDate());
    setTitle('');
    setSubject(SUBJECT_CATALOG[0]?.name || 'English');
    setType('Homework');
    setTargetStream(selectedStream === 'ALL' ? 'ALL' : selectedStream);
    setContent('');
    setHomework('');
    setRemarks('');
    setNotices('');
    setPublishStatus('published');
    setAttachments([]);
    setConflictEntry(null);
    setShowPreviewModal(false);
  };

  const handleStartEdit = (entry: DiaryEntry) => {
    setEditingEntryId(entry.id);
    setBaseVersion(entry.version);
    setDate(entry.date || new Date().toISOString().split('T')[0]);
    setTitle(entry.title || '');
    setSubject(entry.subject || 'English');
    setType(entry.type || 'Homework');
    setTargetStream(entry.targetStream || 'ALL');
    setContent(entry.content || '');
    setHomework(entry.homework || '');
    setRemarks(entry.remarks || '');
    setNotices(entry.notices || '');
    setPublishStatus(entry.status || 'published');
    setAttachments(Array.isArray(entry.attachments) ? entry.attachments : []);
    setConflictEntry(null);
    setIsComposing(true);
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setErrorMsg(null);
    setUploadingFile(true);
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const res = await staffContentService.uploadDiaryAttachment(file);
      if (!res.success || !res.attachment) {
        setErrorMsg(res.error || `Failed to upload ${file.name}`);
      } else {
        setAttachments((prev) => [...prev, res.attachment!]);
      }
    }
    setUploadingFile(false);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleRemoveAttachment = (attId: string) => {
    setAttachments((prev) => prev.filter((a) => a.id !== attId));
  };

  const handleSaveOrPublish = async (overrideStatus?: 'published' | 'draft') => {
    if (savingEntry) return;
    setErrorMsg(null);
    setStatusBanner(null);

    const finalContent = content.trim();
    const finalTitle = title.trim() || `${subject} — ${type}`;
    if (!finalContent && !homework.trim() && !remarks.trim() && !notices.trim()) {
      setErrorMsg(
        'Please provide a diary description, homework details, remarks, or notice content before saving.'
      );
      return;
    }

    const desiredStatus = overrideStatus || publishStatus;
    setSavingEntry(true);
    const res = await staffContentService.saveDiaryEntry({
      id: editingEntryId || undefined,
      date,
      subject,
      title: finalTitle,
      type,
      content:
        finalContent ||
        [homework.trim(), remarks.trim(), notices.trim()].filter(Boolean).join('\n\n'),
      homework: homework.trim(),
      remarks: remarks.trim(),
      notices: notices.trim(),
      targetStream,
      status: desiredStatus,
      attachments,
      baseVersion,
    });
    setSavingEntry(false);

    if (res.conflict && res.latestEntry) {
      setConflictEntry(res.latestEntry);
      setErrorMsg(
        res.error ||
          'Another staff member updated this diary entry. Review the latest server version below.'
      );
      return;
    }

    if (!res.success) {
      setErrorMsg(res.error || 'Failed to save diary entry.');
      return;
    }

    setShowPreviewModal(false);
    setIsComposing(false);
    resetComposer();
    if (res.queuedOffline) {
      setStatusBanner(
        'Saved to your encrypted offline staff queue (Pending Sync). It will publish to all staff once connection is restored.'
      );
    } else {
      setStatusBanner(
        desiredStatus === 'draft'
          ? 'Diary entry saved as Draft.'
          : editingEntryId
          ? 'Diary entry updated and synchronized across Web & APK.'
          : 'Diary entry published and synchronized across Web & APK.'
      );
    }
  };

  const handleConfirmDelete = async () => {
    if (!confirmDeleteEntry) return;
    const target = confirmDeleteEntry;
    setConfirmDeleteEntry(null);
    setErrorMsg(null);
    const res = await staffContentService.deleteDiaryEntry(target.id);
    if (!res.success) {
      setErrorMsg(res.error || 'Failed to delete diary entry.');
    } else {
      setStatusBanner(`Deleted diary entry "${target.title || target.subject}".`);
    }
  };

  const handleOpenAttachment = async (att: DiaryAttachment, inline: boolean) => {
    setErrorMsg(null);
    const res = await staffContentService.getProtectedAttachmentUrl(att.id, inline);
    if (res.error || !res.url) {
      setErrorMsg(res.error || 'Could not load protected attachment.');
      return;
    }
    if (inline && (att.mimeType.startsWith('image/') || att.mimeType === 'application/pdf')) {
      setPreviewAttachment({ attachment: att, url: res.url });
    } else {
      if (
        att.mimeType === 'application/pdf' &&
        isAndroidApkEnvironment() &&
        res.url.startsWith('data:application/pdf;base64,')
      ) {
        const nativeSave = saveBase64PdfViaAndroidBridge(att.originalName, res.url);
        if (nativeSave.invoked) {
          if (nativeSave.ok) {
            setStatusBanner(`PDF saved to Downloads (${nativeSave.displayPath || att.originalName}).`);
          } else {
            setErrorMsg(`Could not save PDF to Downloads: ${nativeSave.error || 'Storage error.'}`);
          }
          return;
        }
      }
      const link = document.createElement('a');
      link.href = res.url;
      link.download = att.originalName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  };

  const filteredEntries = useMemo(() => {
    return entries.filter((entry) => {
      const matchStream =
        streamFilter === 'ALL' ||
        entry.targetStream === 'ALL' ||
        entry.targetStream === streamFilter;
      const matchType = typeFilter === 'ALL' || entry.type === typeFilter;
      const matchStatus =
        statusFilter === 'ALL' || (entry.status || 'published') === statusFilter;
      const q = searchQuery.trim().toLowerCase();
      const matchQuery =
        !q ||
        (entry.title || '').toLowerCase().includes(q) ||
        entry.subject.toLowerCase().includes(q) ||
        entry.content.toLowerCase().includes(q) ||
        (entry.homework || '').toLowerCase().includes(q) ||
        (entry.remarks || '').toLowerCase().includes(q) ||
        (entry.notices || '').toLowerCase().includes(q) ||
        entry.authorName.toLowerCase().includes(q);
      return matchStream && matchType && matchStatus && matchQuery;
    });
  }, [entries, streamFilter, typeFilter, statusFilter, searchQuery]);

  // Strict Permission Gate: Block Students and Unauthenticated Visitors
  if (!staffUser) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center p-6 animate-fade-in">
        <div className="max-w-lg w-full rounded-2xl bg-[#111315]/95 border border-rose-500/35 p-8 text-center space-y-5 shadow-[0_0_50px_rgba(244,63,94,0.12)]">
          <div className="w-16 h-16 rounded-2xl bg-rose-500/15 border border-rose-500/40 flex items-center justify-center mx-auto text-rose-400">
            <ShieldAlert className="w-8 h-8" />
          </div>
          <div className="space-y-2">
            <span className="px-3 py-1 rounded-full bg-rose-500/15 border border-rose-500/30 text-rose-300 text-[11px] font-mono uppercase tracking-widest">
              Restricted Staff Module
            </span>
            <h2 className="text-xl font-bold text-[#f3efe6]">
              Staff / In-Charge &amp; Developer Access Only
            </h2>
            <p className="text-xs text-[#9c968a] leading-relaxed">
              The Protected Class Diary and document upload vault are restricted to authenticated{' '}
              <strong className="text-[#e2dcd0]">Staff / In-Charge</strong> and{' '}
              <strong className="text-[#e2dcd0]">Developer</strong> accounts. Students and unauthorized users are blocked from viewing or downloading protected diary records.
            </p>
          </div>
          {onRequestStaffLogin && (
            <button
              type="button"
              onClick={onRequestStaffLogin}
              className="px-6 py-3 rounded-xl bg-gradient-to-r from-[#c9a24d] to-[#9b7a32] hover:brightness-110 text-[#050507] text-xs font-bold tracking-wider uppercase inline-flex items-center gap-2 shadow-lg transition-all cursor-pointer"
            >
              <Lock className="w-4 h-4" />
              Sign In as Authorized Staff
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-[#2c3339]">
        <div>
          <div className="flex flex-wrap items-center gap-2.5 min-w-0">
            <BookMarked className="w-6 h-6 text-[#c9a24d] shrink-0" />
            <h2 className="text-xl sm:text-2xl font-bold font-display tracking-tight text-[#f3efe6]">
              Protected Digital Class Diary &amp; Vault
            </h2>
            <span className="px-2.5 py-0.5 rounded-md bg-[#1f4f39]/60 border border-[#789c80]/40 text-[#b6cfb9] text-[11px] font-mono">
              {staffUser.roleLabel}
            </span>
          </div>
          <p className="text-[#9c968a] text-sm mt-1">
            Publish verified Class 11 homework, remarks, notices, and protected attachments synchronized across Website &amp; Android APK
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => {
              staffContentService.syncPendingMutations().then(() => loadDiaryEntries());
            }}
            disabled={loading}
            className="px-3.5 py-2 rounded-xl bg-[#1f2428] hover:bg-[#2c3339] border border-[#374047] text-[#e2dcd0] text-xs font-semibold flex items-center gap-2 transition-colors cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-[#c9a24d] ${loading ? 'animate-spin' : ''}`} />
            Sync Feed
          </button>

          <button
            type="button"
            onClick={() => {
              if (isComposing) {
                setIsComposing(false);
                resetComposer();
              } else {
                resetComposer();
                setIsComposing(true);
              }
            }}
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#1f4f39] to-[#255d43] hover:brightness-110 border border-[#789c80]/45 text-[#f3efe6] text-xs font-bold tracking-wide flex items-center gap-2 shadow-lg transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4 text-[#e0be6f]" />
            {isComposing ? 'Close Diary Editor' : 'New Diary / Upload'}
          </button>
        </div>
      </div>

      {/* 2:00 PM IST Authoritative Daily Refresh & Cycle Banner */}
      <div className="p-4 rounded-2xl bg-gradient-to-r from-[#153929]/55 via-[#171a1c] to-[#111315] border border-[#c9a24d]/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start sm:items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-[#c9a24d]/15 border border-[#c9a24d]/35 flex items-center justify-center text-[#e0be6f] shrink-0 mt-0.5 sm:mt-0">
            <Clock className="w-5 h-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold text-[#f3efe6] tracking-wide">
                Active Cycle: {formatReadableDate(cycleInfo.activeCycleDate)}
              </span>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-[#1f4f39]/60 border border-[#789c80]/40 text-[#b6cfb9]">
                {cycleInfo.activeCycleDate}
              </span>
              <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#c9a24d]/15 border border-[#c9a24d]/35 text-[#e0be6f]">
                2:00 PM IST Daily Refresh
              </span>
            </div>
            <p className="text-[11px] text-[#9c968a] mt-0.5">
              Authoritative server time (Asia/Kolkata). Daily cycle refreshes automatically at 2:00 PM IST. Historical entries are permanently preserved.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto shrink-0 bg-[#171a1c] px-3 py-1.5 rounded-xl border border-[#2c3339] text-xs">
          <span className="text-[#9c968a] text-[11px]">Next Refresh:</span>
          <span className="font-mono font-bold text-[#e0be6f] text-[11px]">
            {formatCountdown(cycleInfo.msUntilNextRefresh)}
          </span>
        </div>
      </div>

      {/* Offline / Error / Status Banners */}
      {isOfflineMode && (
        <div className="p-3.5 rounded-xl bg-[#c9a24d]/10 border border-[#c9a24d]/35 text-[#e0be6f] text-xs flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <CloudOff className="w-4 h-4 text-[#c9a24d] shrink-0" />
            <span>
              <strong>Offline Staff Vault Active:</strong> Viewing account-isolated cached diary records for{' '}
              <strong>{staffUser.displayName}</strong>. New entries will be queued locally as Pending Sync.
            </span>
          </div>
          <button
            type="button"
            onClick={loadDiaryEntries}
            className="px-2.5 py-1 rounded-lg bg-[#c9a24d]/20 hover:bg-[#c9a24d]/30 text-[#f3efe6] font-semibold shrink-0 cursor-pointer"
          >
            Retry Connection
          </button>
        </div>
      )}

      {errorMsg && (
        <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-200 text-xs flex items-start justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
          <button
            type="button"
            onClick={() => setErrorMsg(null)}
            className="text-rose-300 hover:text-[#f3efe6]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {statusBanner && (
        <div className="p-3.5 rounded-xl bg-[#153929]/50 border border-[#789c80]/40 text-[#b6cfb9] text-xs flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="w-4 h-4 text-[#9ab8a0] shrink-0" />
            <span>{statusBanner}</span>
          </div>
          <button
            type="button"
            onClick={() => setStatusBanner(null)}
            className="text-[#9ab8a0] hover:text-[#f3efe6]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Composer / Upload Panel */}
      {isComposing && (
        <div className="rounded-2xl bg-[#111315]/95 border border-[#c9a24d]/35 p-6 space-y-5 shadow-[0_14px_40px_rgba(0,0,0,0.45)]">
          <div className="flex items-center justify-between border-b border-[#2c3339] pb-3">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#c9a24d]" />
              <h3 className="text-sm font-bold uppercase tracking-wider text-[#e0be6f]">
                {editingEntryId
                  ? 'Edit Protected Diary Entry'
                  : 'Create & Upload Protected Diary Entry'}
              </h3>
            </div>
            <span className="text-xs text-[#9c968a] font-mono">
              Author: {staffUser.displayName} ({staffUser.roleLabel})
            </span>
          </div>

          {conflictEntry && (
            <div className="p-4 rounded-xl bg-[#c9a24d]/15 border border-[#c9a24d]/40 text-xs text-[#e0be6f] space-y-2">
              <div className="font-bold text-[#f3efe6]">
                Concurrent Edit Conflict Detected (Version {conflictEntry.version})
              </div>
              <p>
                Another staff member ({conflictEntry.authorName}) updated this entry. Click below to load their latest version before applying your changes.
              </p>
              <button
                type="button"
                onClick={() => handleStartEdit(conflictEntry)}
                className="px-3 py-1.5 rounded-lg bg-[#c9a24d]/30 hover:bg-[#c9a24d]/45 text-[#f3efe6] font-semibold"
              >
                Load Latest Server Version
              </button>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs text-[#9c968a]">Diary Date *</label>
                {date !== cycleInfo.activeCycleDate && (
                  <button
                    type="button"
                    onClick={() => setDate(cycleInfo.activeCycleDate)}
                    className="text-[10px] text-[#c9a24d] hover:text-[#e0be6f] underline"
                  >
                    Use Active Cycle ({cycleInfo.activeCycleDate})
                  </button>
                )}
              </div>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[#171a1c] border border-[#2c3339] text-xs text-[#f3efe6] focus:border-[#c9a24d] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs text-[#9c968a] mb-1">Subject *</label>
              <select
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[#171a1c] border border-[#2c3339] text-xs text-[#f3efe6] focus:border-[#c9a24d] focus:outline-none"
              >
                {SUBJECT_CATALOG.map((s) => (
                  <option key={s.id} value={s.name}>
                    {s.name}
                  </option>
                ))}
                <option value="General Administration">General Administration</option>
              </select>
            </div>

            <div>
              <label className="block text-xs text-[#9c968a] mb-1">Entry Category *</label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value as any)}
                className="w-full px-3 py-2 rounded-xl bg-[#171a1c] border border-[#2c3339] text-xs text-[#f3efe6] focus:border-[#c9a24d] focus:outline-none"
              >
                <option value="Homework">Homework</option>
                <option value="Remark">Remark</option>
                <option value="Notice">Notice</option>
                <option value="Announcement">Announcement</option>
                <option value="Circular">Official Circular</option>
              </select>
            </div>

            <div>
              <label className="block text-xs text-[#9c968a] mb-1">Target Stream *</label>
              <select
                value={targetStream}
                onChange={(e) => setTargetStream(e.target.value as any)}
                className="w-full px-3 py-2 rounded-xl bg-[#171a1c] border border-[#2c3339] text-xs text-[#f3efe6] focus:border-[#c9a24d] focus:outline-none"
              >
                <option value="ALL">All Class 11 Streams</option>
                <option value="PCM">PCM (Non-Medical)</option>
                <option value="PCB">PCB (Medical)</option>
                <option value="COMMERCE">Commerce</option>
                <option value="HUMANITIES">Humanities</option>
              </select>
            </div>

            <div>
              <label className="block text-xs text-[#9c968a] mb-1">Visibility Status</label>
              <select
                value={publishStatus}
                onChange={(e) => setPublishStatus(e.target.value as 'published' | 'draft')}
                className="w-full px-3 py-2 rounded-xl bg-[#171a1c] border border-[#2c3339] text-xs text-[#f3efe6] focus:border-[#c9a24d] focus:outline-none"
              >
                <option value="published">Published (Staff Feed)</option>
                <option value="draft">Draft</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs text-[#9c968a] mb-1">Diary Title / Headline *</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Chapter 4 Laws of Motion — Numericals & Lab Record Submission"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#171a1c] border border-[#2c3339] text-sm text-[#f3efe6] placeholder:text-[#7e786e] focus:border-[#c9a24d] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs text-[#9c968a] mb-1">
              Main Diary Description / Class Summary *
            </label>
            <textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              rows={3}
              placeholder="Enter detailed class summary, topics covered today, or instructions..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#171a1c] border border-[#2c3339] text-sm text-[#f3efe6] placeholder:text-[#7e786e] focus:border-[#c9a24d] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#9ab8a0] mb-1">
                Homework Assignment
              </label>
              <textarea
                value={homework}
                onChange={(e) => setHomework(e.target.value)}
                rows={2}
                placeholder="Specific exercises, page numbers, or submission deadlines..."
                className="w-full px-3 py-2 rounded-xl bg-[#171a1c] border border-[#2c3339] text-xs text-[#f3efe6] placeholder:text-[#7e786e] focus:border-[#c9a24d] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#e0be6f] mb-1">
                Staff Remarks
              </label>
              <textarea
                value={remarks}
                onChange={(e) => setRemarks(e.target.value)}
                rows={2}
                placeholder="Class discipline, copy check status, or student observations..."
                className="w-full px-3 py-2 rounded-xl bg-[#171a1c] border border-[#2c3339] text-xs text-[#f3efe6] placeholder:text-[#7e786e] focus:border-[#c9a24d] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#b6cfb9] mb-1">
                Official Notices / Circulars
              </label>
              <textarea
                value={notices}
                onChange={(e) => setNotices(e.target.value)}
                rows={2}
                placeholder="Upcoming tests, PTM reminders, or school notices..."
                className="w-full px-3 py-2 rounded-xl bg-[#171a1c] border border-[#2c3339] text-xs text-[#f3efe6] placeholder:text-[#7e786e] focus:border-[#c9a24d] focus:outline-none"
              />
            </div>
          </div>

          {/* Protected Attachment Upload Zone */}
          <div className="p-4 rounded-xl bg-[#171a1c]/70 border border-dashed border-[#c9a24d]/35 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-xs font-bold text-[#f3efe6] flex items-center gap-2">
                  <Paperclip className="w-4 h-4 text-[#c9a24d]" />
                  Protected Diary Documents &amp; Images
                </div>
                <p className="text-[11px] text-[#9c968a]">
                  Supported: .png, .jpg, .webp, .gif, .pdf, .doc, .docx, .txt (Max 5 MB per file). Stored in encrypted server vault outside public web root.
                </p>
              </div>
              <div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".png,.jpg,.jpeg,.webp,.gif,.pdf,.txt,.doc,.docx"
                  multiple
                  onChange={handleFileSelect}
                  className="hidden"
                />
                <button
                  type="button"
                  disabled={uploadingFile}
                  onClick={() => fileInputRef.current?.click()}
                  className="px-3.5 py-2 rounded-xl bg-[#1f2428] hover:bg-[#153929] border border-[#c9a24d]/40 text-[#e0be6f] text-xs font-semibold flex items-center gap-2 transition-colors disabled:opacity-50 cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" />
                  {uploadingFile ? 'Uploading & Validating...' : 'Upload Document / Image'}
                </button>
              </div>
            </div>

            {attachments.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2">
                {attachments.map((att) => (
                  <div
                    key={att.id}
                    className="p-2.5 rounded-lg bg-[#111315] border border-[#2c3339] flex items-center justify-between gap-2"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      {att.mimeType.startsWith('image/') ? (
                        <ImageIcon className="w-4 h-4 text-[#c9a24d] shrink-0" />
                      ) : (
                        <FileText className="w-4 h-4 text-[#9ab8a0] shrink-0" />
                      )}
                      <div className="truncate">
                        <div className="text-xs font-medium text-[#f3efe6] truncate">
                          {att.originalName}
                        </div>
                        <div className="text-[10px] text-[#9c968a]">
                          {(att.sizeBytes / 1024).toFixed(1)} KB • Protected Vault
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemoveAttachment(att.id)}
                      className="p-1 text-[#9c968a] hover:text-rose-400"
                      title="Remove attachment"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Action Buttons: Preview before Publish, Save Draft, Publish */}
          <div className="flex flex-wrap items-center justify-end gap-3 pt-2 border-t border-[#2c3339]">
            <button
              type="button"
              onClick={() => {
                setIsComposing(false);
                resetComposer();
              }}
              className="px-4 py-2 rounded-xl bg-[#1f2428] hover:bg-[#2c3339] text-[#c9c2b6] text-xs font-semibold cursor-pointer"
            >
              Cancel
            </button>

            <button
              type="button"
              onClick={() => setShowPreviewModal(true)}
              className="px-4 py-2 rounded-xl bg-[#1f2428] hover:bg-[#2c3339] border border-[#c9a24d]/40 text-[#e0be6f] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <Eye className="w-3.5 h-3.5" />
              Preview Entry
            </button>

            <button
              type="button"
              disabled={savingEntry || uploadingFile}
              onClick={() => handleSaveOrPublish('draft')}
              className="px-4 py-2 rounded-xl bg-[#171a1c] hover:bg-[#2c3339] border border-[#374047] text-[#e2dcd0] text-xs font-semibold disabled:opacity-50 cursor-pointer"
            >
              Save as Draft
            </button>

            <button
              type="button"
              disabled={savingEntry || uploadingFile}
              onClick={() => handleSaveOrPublish('published')}
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#1f4f39] to-[#255d43] hover:brightness-110 border border-[#789c80]/45 text-[#f3efe6] text-xs font-bold flex items-center gap-2 shadow-lg disabled:opacity-50 cursor-pointer"
            >
              <Send className="w-3.5 h-3.5 text-[#e0be6f]" />
              {savingEntry
                ? 'Publishing...'
                : editingEntryId
                ? 'Update & Publish Entry'
                : 'Publish Diary Entry'}
            </button>
          </div>
        </div>
      )}

      {/* Search & Filter Controls */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-3 bg-[#111315]/90 p-3.5 rounded-2xl border border-[#2c3339]">
        <div className="relative md:col-span-2">
          <Search className="w-4 h-4 text-[#9c968a] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search diary by title, subject, homework, remarks, or staff author..."
            className="w-full pl-10 pr-4 py-2 rounded-xl bg-[#171a1c] border border-[#2c3339] text-xs text-[#f3efe6] placeholder:text-[#7e786e] focus:border-[#c9a24d] focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-2">
          <Filter className="w-3.5 h-3.5 text-[#9c968a] shrink-0" />
          <select
            value={streamFilter}
            onChange={(e) => setStreamFilter(e.target.value as any)}
            className="w-full px-3 py-2 rounded-xl bg-[#171a1c] border border-[#2c3339] text-xs text-[#f3efe6] focus:border-[#c9a24d] focus:outline-none"
          >
            <option value="ALL">All Streams</option>
            <option value="PCM">PCM Stream</option>
            <option value="PCB">PCB Stream</option>
            <option value="COMMERCE">Commerce Stream</option>
            <option value="HUMANITIES">Humanities Stream</option>
          </select>
        </div>

        <div className="flex items-center gap-2">
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="w-full px-3 py-2 rounded-xl bg-[#171a1c] border border-[#2c3339] text-xs text-[#f3efe6] focus:border-[#c9a24d] focus:outline-none"
          >
            <option value="ALL">All Categories</option>
            <option value="Homework">Homework</option>
            <option value="Remark">Remark</option>
            <option value="Notice">Notice</option>
            <option value="Announcement">Announcement</option>
            <option value="Circular">Circular</option>
          </select>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as any)}
            className="w-full px-3 py-2 rounded-xl bg-[#171a1c] border border-[#2c3339] text-xs text-[#f3efe6] focus:border-[#c9a24d] focus:outline-none"
          >
            <option value="ALL">All Status</option>
            <option value="published">Published</option>
            <option value="draft">Drafts</option>
          </select>
        </div>
      </div>

      {/* Chronological Diary Feed */}
      {loading && entries.length === 0 ? (
        <div className="py-16 text-center text-[#9c968a] space-y-3">
          <RefreshCw className="w-7 h-7 animate-spin text-[#c9a24d] mx-auto" />
          <p className="text-xs">Loading protected diary entries...</p>
        </div>
      ) : filteredEntries.length === 0 ? (
        <div className="rounded-2xl bg-[#111315]/80 border border-[#2c3339] p-12 text-center space-y-3">
          <BookMarked className="w-10 h-10 text-[#7e786e] mx-auto" />
          <h3 className="text-base font-bold text-[#f3efe6]">No Protected Diary Entries Found</h3>
          <p className="text-xs text-[#9c968a] max-w-md mx-auto">
            No diary records match your current filter criteria. Click &ldquo;New Diary / Upload&rdquo; above to publish a diary entry or upload class attachments.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredEntries.map((entry) => {
            const isDraft = entry.status === 'draft';
            const isPending = entry.syncStatus === 'pending';
            const isFailed = entry.syncStatus === 'failed';

            return (
              <div
                key={entry.id}
                className="rounded-2xl bg-[#111315]/95 border border-[#2c3339] hover:border-[#c9a24d]/40 p-5 transition-all space-y-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`text-[11px] font-bold px-2.5 py-0.5 rounded-md border ${
                          entry.type === 'Homework'
                            ? 'bg-[#1f4f39]/60 text-[#b6cfb9] border-[#789c80]/40'
                            : entry.type === 'Remark'
                            ? 'bg-[#c9a24d]/15 text-[#e0be6f] border-[#c9a24d]/40'
                            : 'bg-[#1f2428] text-[#e2dcd0] border-[#374047]'
                        }`}
                      >
                        {entry.type}
                      </span>

                      <span className="text-xs font-mono px-2.5 py-0.5 rounded-md bg-[#171a1c] border border-[#2c3339] text-[#e2dcd0] flex items-center gap-1">
                        <Tag className="w-3 h-3 text-[#c9a24d]" />
                        {entry.subject}
                      </span>

                      <span className="text-xs font-mono px-2.5 py-0.5 rounded-md bg-[#171a1c] border border-[#2c3339] text-[#c9c2b6] flex items-center gap-1">
                        <Calendar className="w-3 h-3 text-[#9c968a]" />
                        {entry.date}
                      </span>

                      {entry.date === cycleInfo.activeCycleDate ? (
                        <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#c9a24d]/20 text-[#e0be6f] border border-[#c9a24d]/40">
                          Active Cycle (2:00 PM IST)
                        </span>
                      ) : (
                        <span className="text-[10px] text-[#9c968a] px-2 py-0.5 rounded bg-[#171a1c] border border-[#2c3339]">
                          Archived History
                        </span>
                      )}

                      <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-[#1f2428] text-[#b6cfb9] border border-[#789c80]/35">
                        Stream: {entry.targetStream}
                      </span>

                      {isDraft && (
                        <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-[#c9a24d]/20 text-[#e0be6f] border border-[#c9a24d]/40">
                          DRAFT
                        </span>
                      )}

                      {isPending ? (
                        <span className="text-[11px] font-mono px-2.5 py-0.5 rounded bg-[#c9a24d]/20 text-[#e0be6f] border border-[#c9a24d]/40 flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          Pending Sync (Local Only)
                        </span>
                      ) : isFailed ? (
                        <span className="text-[11px] font-mono px-2.5 py-0.5 rounded bg-rose-500/20 text-rose-300 border border-rose-500/40">
                          Sync Failed
                        </span>
                      ) : (
                        <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-[#153929]/70 text-[#b6cfb9] border border-[#789c80]/40 flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3" />
                          Synced
                        </span>
                      )}
                    </div>

                    <h3 className="text-base font-bold text-[#f3efe6] pt-1">
                      {entry.title || `${entry.subject} — ${entry.type}`}
                    </h3>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleStartEdit(entry)}
                      className="px-3 py-1.5 rounded-lg bg-[#1f2428] hover:bg-[#2c3339] border border-[#2c3339] text-[#e2dcd0] text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5 text-[#c9a24d]" />
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteEntry(entry)}
                      className="p-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-rose-400 transition-colors cursor-pointer"
                      title="Delete diary entry"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Main Content */}
                <p className="text-sm text-[#e2dcd0] whitespace-pre-wrap leading-relaxed">
                  {entry.content}
                </p>

                {/* Structured Homework / Remarks / Notices Sub-sections */}
                {(entry.homework || entry.remarks || entry.notices) && (
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-2">
                    {entry.homework && (
                      <div className="p-3 rounded-xl bg-[#153929]/30 border border-[#789c80]/30">
                        <div className="text-[11px] font-bold uppercase tracking-wider text-[#9ab8a0] mb-1">
                          Homework
                        </div>
                        <p className="text-xs text-[#e2dcd0] whitespace-pre-wrap">
                          {entry.homework}
                        </p>
                      </div>
                    )}
                    {entry.remarks && (
                      <div className="p-3 rounded-xl bg-[#c9a24d]/10 border border-[#c9a24d]/30">
                        <div className="text-[11px] font-bold uppercase tracking-wider text-[#e0be6f] mb-1">
                          Remarks
                        </div>
                        <p className="text-xs text-[#e2dcd0] whitespace-pre-wrap">
                          {entry.remarks}
                        </p>
                      </div>
                    )}
                    {entry.notices && (
                      <div className="p-3 rounded-xl bg-[#1f2428] border border-[#374047]">
                        <div className="text-[11px] font-bold uppercase tracking-wider text-[#b6cfb9] mb-1">
                          Notices
                        </div>
                        <p className="text-xs text-[#e2dcd0] whitespace-pre-wrap">
                          {entry.notices}
                        </p>
                      </div>
                    )}
                  </div>
                )}

                {/* Protected Attachments List */}
                {Array.isArray(entry.attachments) && entry.attachments.length > 0 && (
                  <div className="pt-2 space-y-2">
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-[#9c968a] flex items-center gap-1.5">
                      <Paperclip className="w-3.5 h-3.5 text-[#c9a24d]" />
                      Protected Attachments ({entry.attachments.length})
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                      {entry.attachments.map((att) => (
                        <div
                          key={att.id}
                          className="p-2.5 rounded-xl bg-[#171a1c] border border-[#2c3339] flex items-center justify-between gap-2"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            {att.mimeType.startsWith('image/') ? (
                              <ImageIcon className="w-4 h-4 text-[#c9a24d] shrink-0" />
                            ) : (
                              <FileText className="w-4 h-4 text-[#9ab8a0] shrink-0" />
                            )}
                            <div className="truncate">
                              <div className="text-xs font-medium text-[#f3efe6] truncate">
                                {att.originalName}
                              </div>
                              <div className="text-[10px] text-[#9c968a]">
                                {(att.sizeBytes / 1024).toFixed(1)} KB
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            {(att.mimeType.startsWith('image/') ||
                              att.mimeType === 'application/pdf') && (
                              <button
                                type="button"
                                onClick={() => handleOpenAttachment(att, true)}
                                className="p-1.5 rounded-lg bg-[#1f2428] hover:bg-[#2c3339] text-[#e0be6f] cursor-pointer"
                                title="Preview attachment"
                              >
                                <Eye className="w-3.5 h-3.5" />
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => handleOpenAttachment(att, false)}
                              className="p-1.5 rounded-lg bg-[#1f2428] hover:bg-[#2c3339] text-[#e2dcd0] cursor-pointer"
                              title="Download protected attachment"
                            >
                              <Download className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Footer Metadata */}
                <div className="pt-3 border-t border-[#2c3339] flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#9c968a]">
                  <div className="flex items-center gap-2">
                    <span>
                      Published by <strong className="text-[#e2dcd0]">{entry.authorName}</strong>
                    </span>
                    <span className="px-2 py-0.5 rounded bg-[#1f2428] text-[#e0be6f] font-mono">
                      {entry.authorRoleLabel ||
                        (entry.authorRole === 'developer' ? 'Developer' : 'Staff / In-Charge')}
                    </span>
                  </div>
                  <div className="font-mono">
                    {entry.updatedAt
                      ? `Updated ${new Date(entry.updatedAt).toLocaleString()}`
                      : entry.publishedAt
                      ? `Published ${new Date(entry.publishedAt).toLocaleString()}`
                      : ''}
                    {entry.version ? ` • v${entry.version}` : ''}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Preview Before Publishing Modal */}
      {showPreviewModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/80 backdrop-blur-md">
          <div className="w-full max-w-[calc(100vw-1rem)] sm:max-w-2xl rounded-2xl bg-[#111315] border border-[#c9a24d]/40 p-4 sm:p-6 space-y-5 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-[#2c3339] pb-3">
              <div className="flex items-center gap-2">
                <Eye className="w-5 h-5 text-[#c9a24d]" />
                <h3 className="text-base font-bold text-[#f3efe6]">
                  Preview Diary Entry Before Publishing
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowPreviewModal(false)}
                className="text-[#9c968a] hover:text-[#f3efe6]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 rounded-xl bg-[#171a1c] border border-[#2c3339] space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-bold px-2.5 py-0.5 rounded bg-[#1f4f39]/60 text-[#b6cfb9]">
                  {type}
                </span>
                <span className="text-xs font-mono px-2.5 py-0.5 rounded bg-[#111315] text-[#e2dcd0]">
                  {subject}
                </span>
                <span className="text-xs font-mono px-2.5 py-0.5 rounded bg-[#111315] text-[#c9c2b6]">
                  {date}
                </span>
                <span className="text-xs font-mono px-2.5 py-0.5 rounded bg-[#c9a24d]/15 text-[#e0be6f]">
                  Stream: {targetStream}
                </span>
              </div>

              <h4 className="text-lg font-bold text-[#f3efe6]">
                {title.trim() || `${subject} — ${type}`}
              </h4>

              <p className="text-sm text-[#e2dcd0] whitespace-pre-wrap">
                {content.trim() || '(No main description entered)'}
              </p>

              {(homework.trim() || remarks.trim() || notices.trim()) && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {homework.trim() && (
                    <div className="p-3 rounded-lg bg-[#153929]/35 border border-[#789c80]/30">
                      <div className="text-[10px] font-bold uppercase text-[#9ab8a0]">Homework</div>
                      <p className="text-xs text-[#e2dcd0] mt-1 whitespace-pre-wrap">{homework}</p>
                    </div>
                  )}
                  {remarks.trim() && (
                    <div className="p-3 rounded-lg bg-[#c9a24d]/10 border border-[#c9a24d]/30">
                      <div className="text-[10px] font-bold uppercase text-[#e0be6f]">Remarks</div>
                      <p className="text-xs text-[#e2dcd0] mt-1 whitespace-pre-wrap">{remarks}</p>
                    </div>
                  )}
                  {notices.trim() && (
                    <div className="p-3 rounded-lg bg-[#1f2428] border border-[#374047]">
                      <div className="text-[10px] font-bold uppercase text-[#b6cfb9]">Notices</div>
                      <p className="text-xs text-[#e2dcd0] mt-1 whitespace-pre-wrap">{notices}</p>
                    </div>
                  )}
                </div>
              )}

              {attachments.length > 0 && (
                <div className="pt-2 border-t border-[#2c3339]">
                  <div className="text-xs font-semibold text-[#c9c2b6] mb-2">
                    Attached Files ({attachments.length}):
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {attachments.map((a) => (
                      <span
                        key={a.id}
                        className="px-2.5 py-1 rounded bg-[#111315] border border-[#2c3339] text-xs text-[#e0be6f]"
                      >
                        {a.originalName} ({(a.sizeBytes / 1024).toFixed(1)} KB)
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowPreviewModal(false)}
                className="px-4 py-2 rounded-xl bg-[#1f2428] hover:bg-[#2c3339] text-[#c9c2b6] text-xs font-semibold cursor-pointer"
              >
                Back to Editing
              </button>
              <button
                type="button"
                disabled={savingEntry}
                onClick={() => handleSaveOrPublish('published')}
                className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#1f4f39] to-[#255d43] border border-[#789c80]/45 text-[#f3efe6] text-xs font-bold flex items-center gap-2 cursor-pointer"
              >
                <Send className="w-3.5 h-3.5 text-[#e0be6f]" />
                {savingEntry ? 'Publishing...' : 'Confirm & Publish Now'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {confirmDeleteEntry && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/80 backdrop-blur-md">
          <div className="w-full max-w-[calc(100vw-1rem)] sm:max-w-md rounded-2xl bg-[#111315] border border-rose-500/40 p-5 sm:p-6 space-y-4">
            <div className="flex items-center gap-3 text-rose-400">
              <Trash2 className="w-6 h-6" />
              <h3 className="text-base font-bold text-[#f3efe6]">Delete Protected Diary Entry?</h3>
            </div>
            <p className="text-xs text-[#c9c2b6] leading-relaxed">
              Are you sure you want to permanently delete{' '}
              <strong className="text-[#f3efe6]">
                {confirmDeleteEntry.title || confirmDeleteEntry.subject}
              </strong>{' '}
              ({confirmDeleteEntry.date}) and remove its protected attachments? This action cannot be undone.
            </p>
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setConfirmDeleteEntry(null)}
                className="px-4 py-2 rounded-xl bg-[#1f2428] hover:bg-[#2c3339] text-[#e2dcd0] text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold cursor-pointer"
              >
                Confirm Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Protected Attachment Inline Preview Modal */}
      {previewAttachment && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/85 backdrop-blur-md">
          <div className="w-full max-w-[calc(100vw-1rem)] sm:max-w-3xl rounded-2xl bg-[#111315] border border-[#c9a24d]/40 overflow-hidden flex flex-col max-h-[90vh]">
            <div className="p-4 border-b border-[#2c3339] flex items-center justify-between">
              <div>
                <h4 className="text-sm font-bold text-[#f3efe6]">
                  {previewAttachment.attachment.originalName}
                </h4>
                <p className="text-[11px] text-[#9c968a]">
                  Protected Staff Vault Attachment • Authorized Session Verified
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleOpenAttachment(previewAttachment.attachment, false)}
                  className="px-3 py-1.5 rounded-lg bg-[#1f2428] hover:bg-[#2c3339] border border-[#c9a24d]/40 text-[#e0be6f] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  Download
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewAttachment(null)}
                  className="p-1.5 text-[#9c968a] hover:text-[#f3efe6] cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>
            <div className="p-4 flex-1 overflow-auto flex items-center justify-center bg-[#050507]/85">
              {previewAttachment.attachment.mimeType.startsWith('image/') ? (
                <img
                  src={previewAttachment.url}
                  alt={previewAttachment.attachment.originalName}
                  className="max-h-[75vh] w-auto object-contain rounded-lg"
                />
              ) : (
                <iframe
                  src={previewAttachment.url}
                  title={previewAttachment.attachment.originalName}
                  className="w-full h-[75vh] rounded-lg border-0 bg-white"
                />
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
