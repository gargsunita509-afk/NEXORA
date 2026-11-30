import React, { useState, useEffect, useMemo } from 'react';
import {
  StickyNote,
  Plus,
  Search,
  Pin,
  Edit3,
  Trash2,
  CheckCircle2,
  Clock,
  AlertCircle,
  ShieldAlert,
  Lock,
  RefreshCw,
  Send,
  X,
  CloudOff,
  Filter,
} from 'lucide-react';
import { StaffQuickNote, StaffUser, QuickNoteCategory } from '../../types';
import { staffContentService } from '../../services/staffContentService';

interface QuickNotesModuleProps {
  onRequestStaffLogin?: () => void;
}

const CATEGORY_META: Record<
  QuickNoteCategory,
  { label: string; badgeClass: string }
> = {
  general: {
    label: 'General Staff Note',
    badgeClass: 'bg-[#1f2428] text-[#e2dcd0] border-[#374047]',
  },
  announcement: {
    label: 'Staff Announcement',
    badgeClass: 'bg-[#153929]/70 text-[#b6cfb9] border-[#789c80]/40',
  },
  academic: {
    label: 'Academic Coordination',
    badgeClass: 'bg-[#1f4f39]/50 text-[#9ab8a0] border-[#789c80]/35',
  },
  moderation: {
    label: 'Moderation & Discipline',
    badgeClass: 'bg-[#c9a24d]/15 text-[#e0be6f] border-[#c9a24d]/40',
  },
  urgent: {
    label: 'Urgent Action',
    badgeClass: 'bg-rose-500/20 text-rose-300 border-rose-500/40',
  },
  handover: {
    label: 'Developer ↔ In-Charge Handover',
    badgeClass: 'bg-[#c9a24d]/20 text-[#f3efe6] border-[#c9a24d]/45',
  },
};

export const QuickNotesModule: React.FC<QuickNotesModuleProps> = ({
  onRequestStaffLogin,
}) => {
  const [staffUser, setStaffUser] = useState<StaffUser | null>(
    staffContentService.getCurrentStaffUser()
  );
  const [notes, setNotes] = useState<StaffQuickNote[]>(
    staffContentService.getMemoryQuickNotes()
  );
  const [loading, setLoading] = useState(false);
  const [isOfflineMode, setIsOfflineMode] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [statusBanner, setStatusBanner] = useState<string | null>(null);

  // Composer / Editor state
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [baseVersion, setBaseVersion] = useState<number | undefined>(undefined);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [category, setCategory] = useState<QuickNoteCategory>('general');
  const [pinned, setPinned] = useState(false);
  const [saving, setSaving] = useState(false);
  const [conflictNote, setConflictNote] = useState<StaffQuickNote | null>(null);

  // Search & Filter state
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [roleFilter, setRoleFilter] = useState<'ALL' | 'teacher_in_charge' | 'developer'>('ALL');

  // Delete confirmation modal
  const [confirmDeleteNote, setConfirmDeleteNote] = useState<StaffQuickNote | null>(null);

  useEffect(() => {
    const unsub = staffContentService.subscribe(() => {
      setStaffUser(staffContentService.getCurrentStaffUser());
      setNotes(staffContentService.getMemoryQuickNotes());
    });
    return unsub;
  }, []);

  useEffect(() => {
    if (staffUser) {
      loadQuickNotes();
    } else {
      setNotes([]);
    }
  }, [staffUser?.id]);

  const loadQuickNotes = async () => {
    setLoading(true);
    setErrorMsg(null);
    const res = await staffContentService.fetchQuickNotes();
    setLoading(false);
    setIsOfflineMode(res.offline);
    if (res.error) {
      setErrorMsg(res.error);
    } else {
      setNotes(res.notes);
    }
  };

  const resetComposer = () => {
    setEditingNoteId(null);
    setBaseVersion(undefined);
    setTitle('');
    setContent('');
    setCategory('general');
    setPinned(false);
    setConflictNote(null);
  };

  const handleStartEdit = (note: StaffQuickNote) => {
    setEditingNoteId(note.id);
    setBaseVersion(note.version);
    setTitle(note.title || '');
    setContent(note.content);
    setCategory(note.category || 'general');
    setPinned(Boolean(note.pinned));
    setConflictNote(null);
    setErrorMsg(null);
  };

  const handleSubmitNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;

    setErrorMsg(null);
    setStatusBanner(null);

    if (!content.trim()) {
      setErrorMsg('Quick Note content cannot be empty.');
      return;
    }

    setSaving(true);
    if (editingNoteId) {
      const res = await staffContentService.updateQuickNote(editingNoteId, {
        title: title.trim(),
        content: content.trim(),
        category,
        pinned,
        baseVersion,
      });
      setSaving(false);

      if (res.conflict && res.latestNote) {
        setConflictNote(res.latestNote);
        setErrorMsg(
          res.error ||
            'Concurrent edit conflict detected. Review the latest server note before saving.'
        );
        return;
      }

      if (!res.success) {
        setErrorMsg(res.error || 'Failed to update Quick Note.');
        return;
      }

      resetComposer();
      setStatusBanner('Quick Note updated and synchronized with all authorized staff.');
    } else {
      const res = await staffContentService.createQuickNote({
        title: title.trim(),
        content: content.trim(),
        category,
        pinned,
      });
      setSaving(false);

      if (!res.success) {
        setErrorMsg(res.error || 'Failed to save Quick Note.');
        return;
      }

      resetComposer();
      if (res.queuedOffline) {
        setStatusBanner(
          'Saved to your encrypted offline staff queue (Pending Sync — not yet visible to other staff until connection is restored).'
        );
      } else {
        setStatusBanner(
          'Quick Note published to the private Teacher/In-Charge & Developer feed.'
        );
      }
    }
  };

  const handleTogglePin = async (note: StaffQuickNote) => {
    setErrorMsg(null);
    const res = await staffContentService.updateQuickNote(note.id, {
      title: note.title,
      content: note.content,
      category: note.category,
      pinned: !note.pinned,
      baseVersion: note.version,
    });
    if (!res.success) {
      setErrorMsg(res.error || 'Could not update pin status.');
    }
  };

  const handleConfirmDelete = async () => {
    if (!confirmDeleteNote) return;
    const target = confirmDeleteNote;
    setConfirmDeleteNote(null);
    setErrorMsg(null);
    const res = await staffContentService.deleteQuickNote(target.id);
    if (!res.success) {
      setErrorMsg(res.error || 'Failed to delete Quick Note.');
    } else {
      setStatusBanner('Quick Note permanently deleted from the staff feed.');
    }
  };

  const filteredNotes = useMemo(() => {
    return notes.filter((n) => {
      const matchCat = categoryFilter === 'ALL' || (n.category || 'general') === categoryFilter;
      const matchRole = roleFilter === 'ALL' || n.authorRole === roleFilter;
      const q = searchQuery.trim().toLowerCase();
      const matchQuery =
        !q ||
        (n.title || '').toLowerCase().includes(q) ||
        n.content.toLowerCase().includes(q) ||
        n.authorName.toLowerCase().includes(q);
      return matchCat && matchRole && matchQuery;
    });
  }, [notes, categoryFilter, roleFilter, searchQuery]);

  // Strict Permission Gate
  if (!staffUser) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center p-6 animate-fade-in">
        <div className="max-w-lg w-full rounded-2xl bg-[#111315]/95 border border-rose-500/35 p-8 text-center space-y-5 shadow-[0_0_50px_rgba(244,63,94,0.12)]">
          <div className="w-16 h-16 rounded-2xl bg-rose-500/15 border border-rose-500/40 flex items-center justify-center mx-auto text-rose-400">
            <ShieldAlert className="w-8 h-8" />
          </div>
          <div className="space-y-2">
            <span className="px-3 py-1 rounded-full bg-rose-500/15 border border-rose-500/30 text-rose-300 text-[11px] font-mono uppercase tracking-widest">
              Private Staff Channel
            </span>
            <h2 className="text-xl font-bold text-[#f3efe6]">
              Quick Notes — Restricted to Teacher/In-Charge &amp; Developer
            </h2>
            <p className="text-xs text-[#9c968a] leading-relaxed">
              Quick Notes is a private internal communication and coordination feed shared exclusively between the{' '}
              <strong className="text-[#e2dcd0]">Teacher / In-Charge</strong> and{' '}
              <strong className="text-[#e2dcd0]">Developer</strong>. Students and unauthenticated visitors have zero access.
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
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-[#2c3339]">
        <div>
          <div className="flex flex-wrap items-center gap-2.5 min-w-0">
            <StickyNote className="w-6 h-6 text-[#c9a24d] shrink-0" />
            <h2 className="text-xl sm:text-2xl font-bold font-display tracking-tight text-[#f3efe6]">
              Staff Quick Notes — Shared Internal Feed
            </h2>
            <span className="px-2.5 py-0.5 rounded-md bg-[#1f4f39]/60 border border-[#789c80]/40 text-[#b6cfb9] text-[11px] font-mono">
              Private: Staff / In-Charge ↔ Developer
            </span>
          </div>
          <p className="text-[#9c968a] text-sm mt-1">
            Write, edit, and synchronize private internal operational notes between Authorized Staff / In-Charge and the Developer across Website &amp; APK
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => {
              staffContentService.syncPendingMutations().then(() => loadQuickNotes());
            }}
            disabled={loading}
            className="px-3.5 py-2 rounded-xl bg-[#1f2428] hover:bg-[#2c3339] border border-[#374047] text-[#e2dcd0] text-xs font-semibold flex items-center gap-2 transition-colors cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-[#c9a24d] ${loading ? 'animate-spin' : ''}`} />
            Sync Shared Feed
          </button>
        </div>
      </div>

      {/* Banners */}
      {isOfflineMode && (
        <div className="p-3.5 rounded-xl bg-[#c9a24d]/10 border border-[#c9a24d]/35 text-[#e0be6f] text-xs flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <CloudOff className="w-4 h-4 text-[#c9a24d] shrink-0" />
            <span>
              <strong>Offline Staff Mode:</strong> Showing account-isolated cached Quick Notes for{' '}
              <strong>{staffUser.displayName}</strong>. Notes created while offline are marked as{' '}
              <em>Pending Sync (Local Only)</em> until server confirmation.
            </span>
          </div>
          <button
            type="button"
            onClick={loadQuickNotes}
            className="px-2.5 py-1 rounded-lg bg-[#c9a24d]/20 hover:bg-[#c9a24d]/30 text-[#f3efe6] font-semibold shrink-0 cursor-pointer"
          >
            Reconnect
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

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Quick Note Composer */}
        <div className="lg:col-span-5 min-w-0">
          <form
            onSubmit={handleSubmitNote}
            className="rounded-2xl bg-[#111315]/95 border border-[#c9a24d]/35 p-4 sm:p-5 space-y-4 shadow-[0_12px_36px_rgba(0,0,0,0.45)] lg:sticky lg:top-24 min-w-0"
          >
            <div className="flex items-center justify-between border-b border-[#2c3339] pb-3">
              <div className="flex items-center gap-2">
                <Plus className="w-4 h-4 text-[#c9a24d]" />
                <h3 className="text-sm font-bold uppercase tracking-wider text-[#e0be6f]">
                  {editingNoteId ? 'Edit Shared Quick Note' : 'Compose Shared Staff Note'}
                </h3>
              </div>
              {editingNoteId && (
                <button
                  type="button"
                  onClick={resetComposer}
                  className="text-xs text-[#9c968a] hover:text-[#f3efe6]"
                >
                  Cancel Edit
                </button>
              )}
            </div>

            {conflictNote && (
              <div className="p-3.5 rounded-xl bg-[#c9a24d]/15 border border-[#c9a24d]/40 text-xs text-[#e0be6f] space-y-2">
                <div className="font-bold text-[#f3efe6]">
                  Concurrent Edit Conflict (Server v{conflictNote.version})
                </div>
                <p>
                  {conflictNote.authorName} updated this note while you were editing. Load the latest server version below so no changes are lost.
                </p>
                <button
                  type="button"
                  onClick={() => handleStartEdit(conflictNote)}
                  className="px-3 py-1.5 rounded-lg bg-[#c9a24d]/30 hover:bg-[#c9a24d]/45 text-[#f3efe6] font-semibold"
                >
                  Load Latest Version
                </button>
              </div>
            )}

            <div>
              <label className="block text-xs text-[#9c968a] mb-1">
                Note Title / Subject (Optional)
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Morning Assembly Roster / Quiz Moderation Update"
                className="w-full px-3.5 py-2 rounded-xl bg-[#171a1c] border border-[#2c3339] text-xs text-[#f3efe6] placeholder:text-[#7e786e] focus:border-[#c9a24d] focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-[#9c968a] mb-1">Category</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as any)}
                  className="w-full px-3 py-2 rounded-xl bg-[#171a1c] border border-[#2c3339] text-xs text-[#f3efe6] focus:border-[#c9a24d] focus:outline-none"
                >
                  <option value="general">General Staff Note</option>
                  <option value="academic">Academic Coordination</option>
                  <option value="moderation">Moderation &amp; Discipline</option>
                  <option value="urgent">Urgent Action</option>
                  <option value="handover">Dev ↔ In-Charge Handover</option>
                </select>
              </div>

              <div className="flex items-end">
                <button
                  type="button"
                  onClick={() => setPinned((p) => !p)}
                  className={`w-full py-2 px-3 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                    pinned
                      ? 'bg-[#c9a24d]/20 border-[#c9a24d]/50 text-[#e0be6f]'
                      : 'bg-[#171a1c] border-[#2c3339] text-[#9c968a] hover:text-[#f3efe6]'
                  }`}
                >
                  <Pin className="w-3.5 h-3.5" />
                  {pinned ? 'Pinned to Top' : 'Pin Note'}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs text-[#9c968a] mb-1">
                Quick Note Content *
              </label>
              <textarea
                value={content}
                onChange={(e) => setContent(e.target.value)}
                rows={5}
                placeholder="Write a private staff note visible to Teacher/In-Charge and Developer..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#171a1c] border border-[#2c3339] text-sm text-[#f3efe6] placeholder:text-[#7e786e] focus:border-[#c9a24d] focus:outline-none"
                required
              />
            </div>

            <div className="pt-1 flex items-center justify-between gap-3">
              <span className="text-[11px] text-[#9c968a] font-mono">
                Posting as: <strong className="text-[#e2dcd0]">{staffUser.displayName}</strong>
              </span>
              <button
                type="submit"
                disabled={saving || !content.trim()}
                className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#1f4f39] to-[#255d43] hover:brightness-110 border border-[#789c80]/45 text-[#f3efe6] text-xs font-bold flex items-center gap-2 shadow-lg disabled:opacity-50 cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                {saving
                  ? 'Saving...'
                  : editingNoteId
                  ? 'Save Changes'
                  : 'Post to Staff Feed'}
              </button>
            </div>
          </form>
        </div>

        {/* Right Column: Shared Staff Feed */}
        <div className="lg:col-span-7 space-y-4 min-w-0">
          {/* Search & Filters */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-[#111315]/90 p-3.5 rounded-2xl border border-[#2c3339]">
            <div className="relative sm:col-span-1">
              <Search className="w-4 h-4 text-[#9c968a] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search notes or author..."
                className="w-full pl-9 pr-3 py-2 rounded-xl bg-[#171a1c] border border-[#2c3339] text-xs text-[#f3efe6] placeholder:text-[#7e786e] focus:border-[#c9a24d] focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-2">
              <Filter className="w-3.5 h-3.5 text-[#9c968a] shrink-0" />
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[#171a1c] border border-[#2c3339] text-xs text-[#f3efe6] focus:border-[#c9a24d] focus:outline-none"
              >
                <option value="ALL">All Categories</option>
                <option value="general">General</option>
                <option value="academic">Academic</option>
                <option value="moderation">Moderation</option>
                <option value="urgent">Urgent</option>
                <option value="handover">Dev ↔ In-Charge</option>
              </select>
            </div>

            <div>
              <select
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value as any)}
                className="w-full px-3 py-2 rounded-xl bg-[#171a1c] border border-[#2c3339] text-xs text-[#f3efe6] focus:border-[#c9a24d] focus:outline-none"
              >
                <option value="ALL">All Staff Roles</option>
                <option value="teacher_in_charge">Teacher / In-Charge</option>
                <option value="developer">Developer</option>
              </select>
            </div>
          </div>

          {/* Notes List */}
          {loading && notes.length === 0 ? (
            <div className="py-16 text-center text-[#9c968a] space-y-2">
              <RefreshCw className="w-6 h-6 animate-spin text-[#c9a24d] mx-auto" />
              <p className="text-xs">Loading shared staff Quick Notes...</p>
            </div>
          ) : filteredNotes.length === 0 ? (
            <div className="rounded-2xl bg-[#111315]/80 border border-[#2c3339] p-10 text-center space-y-2">
              <StickyNote className="w-9 h-9 text-[#7e786e] mx-auto" />
              <h4 className="text-sm font-bold text-[#f3efe6]">No Staff Quick Notes Found</h4>
              <p className="text-xs text-[#9c968a] max-w-sm mx-auto">
                Use the composer on the left to share a private operational note between the Teacher/In-Charge and Developer.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredNotes.map((note) => {
                const catInfo =
                  CATEGORY_META[note.category || 'general'] || CATEGORY_META.general;
                const isPending = note.syncStatus === 'pending';
                const isFailed = note.syncStatus === 'failed';

                return (
                  <div
                    key={note.id}
                    className={`rounded-2xl bg-[#111315]/95 border p-4 transition-all space-y-3 ${
                      note.pinned
                        ? 'border-[#c9a24d]/50 shadow-[0_0_25px_rgba(201,162,77,0.1)]'
                        : 'border-[#2c3339] hover:border-[#789c80]/45'
                    }`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        {note.pinned && (
                          <span className="px-2 py-0.5 rounded bg-[#c9a24d]/20 border border-[#c9a24d]/45 text-[#e0be6f] text-[10px] font-bold flex items-center gap-1">
                            <Pin className="w-3 h-3" />
                            PINNED
                          </span>
                        )}
                        <span
                          className={`text-[10px] font-bold px-2.5 py-0.5 rounded border ${catInfo.badgeClass}`}
                        >
                          {catInfo.label}
                        </span>

                        {isPending ? (
                          <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-[#c9a24d]/20 text-[#e0be6f] border border-[#c9a24d]/40 flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            Pending Sync (Local Only)
                          </span>
                        ) : isFailed ? (
                          <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-rose-500/20 text-rose-300 border border-rose-500/40">
                            Sync Failed
                          </span>
                        ) : (
                          <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-[#153929]/70 text-[#b6cfb9] border border-[#789c80]/40 flex items-center gap-1">
                            <CheckCircle2 className="w-3 h-3" />
                            Synced to Staff Feed
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleTogglePin(note)}
                          className={`p-1.5 rounded-lg border text-xs transition-colors cursor-pointer ${
                            note.pinned
                              ? 'bg-[#c9a24d]/20 border-[#c9a24d]/45 text-[#e0be6f]'
                              : 'bg-[#1f2428] border-[#2c3339] text-[#9c968a] hover:text-[#f3efe6]'
                          }`}
                          title={note.pinned ? 'Unpin note' : 'Pin note'}
                        >
                          <Pin className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleStartEdit(note)}
                          className="p-1.5 rounded-lg bg-[#1f2428] hover:bg-[#2c3339] border border-[#2c3339] text-[#e2dcd0] hover:text-[#f3efe6] cursor-pointer"
                          title="Edit note"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteNote(note)}
                          className="p-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-rose-400 cursor-pointer"
                          title="Delete note"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {note.title && (
                      <h4 className="text-sm font-bold text-[#f3efe6]">{note.title}</h4>
                    )}

                    <p className="text-sm text-[#e2dcd0] whitespace-pre-wrap leading-relaxed">
                      {note.content}
                    </p>

                    <div className="pt-2.5 border-t border-[#2c3339] flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#9c968a]">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-[#e2dcd0]">{note.authorName}</span>
                        <span
                          className={`px-2 py-0.5 rounded font-mono text-[10px] ${
                            note.authorRole === 'developer'
                              ? 'bg-[#c9a24d]/15 text-[#e0be6f] border border-[#c9a24d]/35'
                              : 'bg-[#1f4f39]/60 text-[#b6cfb9] border border-[#789c80]/35'
                          }`}
                        >
                          {note.authorRoleLabel}
                        </span>
                      </div>
                      <div className="font-mono">
                        {new Date(note.updatedAt || note.createdAt).toLocaleString()} • v
                        {note.version || 1}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      {confirmDeleteNote && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/80 backdrop-blur-md">
          <div className="w-full max-w-[calc(100vw-1rem)] sm:max-w-md rounded-2xl bg-[#111315] border border-rose-500/40 p-5 sm:p-6 space-y-4">
            <div className="flex items-center gap-3 text-rose-400">
              <Trash2 className="w-6 h-6" />
              <h3 className="text-base font-bold text-[#f3efe6]">Delete Staff Quick Note?</h3>
            </div>
            <p className="text-xs text-[#c9c2b6] leading-relaxed">
              Are you sure you want to permanently delete this Quick Note by{' '}
              <strong className="text-[#f3efe6]">{confirmDeleteNote.authorName}</strong> from the shared staff feed?
            </p>
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setConfirmDeleteNote(null)}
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
    </div>
  );
};
