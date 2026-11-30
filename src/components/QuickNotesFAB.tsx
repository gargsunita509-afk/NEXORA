import React, { useState, useEffect } from 'react';
import {
  StickyNote,
  X,
  Send,
  Trash2,
  Pin,
  ExternalLink,
  CheckCircle2,
  Clock,
  Lock,
} from 'lucide-react';
import { StaffQuickNote, StaffUser } from '../types';
import { staffContentService } from '../services/staffContentService';

interface QuickNotesFABProps {
  onOpenFullModule?: () => void;
}

export const QuickNotesFAB: React.FC<QuickNotesFABProps> = ({ onOpenFullModule }) => {
  const [staffUser, setStaffUser] = useState<StaffUser | null>(
    staffContentService.getCurrentStaffUser()
  );
  const [isOpen, setIsOpen] = useState(false);
  const [notes, setNotes] = useState<StaffQuickNote[]>(
    staffContentService.getMemoryQuickNotes()
  );
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const unsub = staffContentService.subscribe(() => {
      const current = staffContentService.getCurrentStaffUser();
      setStaffUser(current);
      setNotes(staffContentService.getMemoryQuickNotes());
      if (!current) {
        setIsOpen(false);
      }
    });
    return unsub;
  }, []);

  useEffect(() => {
    if (isOpen && staffUser) {
      staffContentService.fetchQuickNotes().then((res) => {
        if (!res.error) {
          setNotes(res.notes);
        }
      });
    }
  }, [isOpen, staffUser?.id]);

  // Strictly hide QuickNotesFAB from students and unauthenticated users
  if (
    !staffUser ||
    (staffUser.role !== 'teacher_in_charge' && staffUser.role !== 'developer')
  ) {
    return null;
  }

  const handleQuickAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving || !content.trim()) return;
    setError(null);
    setSaving(true);
    const res = await staffContentService.createQuickNote({
      title: title.trim(),
      content: content.trim(),
      category: 'general',
    });
    setSaving(false);
    if (!res.success) {
      setError(res.error || 'Failed to save Quick Note');
      return;
    }
    setTitle('');
    setContent('');
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="fixed bottom-20 lg:bottom-8 right-6 z-40 px-4 py-3 rounded-2xl bg-gradient-to-tr from-[#1f4f39] to-[#2d6a4f] text-[#f3efe6] shadow-[0_0_25px_rgba(31,79,57,0.45)] flex items-center gap-2 hover:scale-105 active:scale-95 transition-all cursor-pointer border border-[#c9a24d]/45"
        title="Staff Quick Notes (Teacher/In-Charge & Developer Only)"
      >
        <StickyNote className="w-5 h-5 text-[#e0be6f]" />
        <span className="text-xs font-bold tracking-wide hidden sm:inline">
          Staff Quick Notes
        </span>
        {notes.length > 0 && (
          <span className="px-1.5 py-0.5 rounded-full bg-[#050507]/60 text-[#e0be6f] text-[10px] font-mono">
            {notes.length}
          </span>
        )}
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/65 backdrop-blur-sm animate-fade-in">
          <div className="w-full max-w-md bg-[#111315]/95 border-l border-[#c9a24d]/35 h-full flex flex-col shadow-2xl">
            <div className="p-4 border-b border-[#2c3339] flex items-center justify-between bg-[#171a1c]">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-[#153929]/70 border border-[#789c80]/40 flex items-center justify-center text-[#e0be6f]">
                  <Lock className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-[#f3efe6] flex items-center gap-2">
                    Staff Quick Notes
                  </h3>
                  <p className="text-[11px] text-[#9c968a]">
                    {staffUser.displayName} ({staffUser.roleLabel})
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                {onOpenFullModule && (
                  <button
                    type="button"
                    onClick={() => {
                      setIsOpen(false);
                      onOpenFullModule();
                    }}
                    className="px-2.5 py-1.5 rounded-lg bg-[#153929]/70 hover:bg-[#1f4f39] border border-[#789c80]/30 text-[#9ab8a0] hover:text-[#f3efe6] text-xs font-semibold flex items-center gap-1 cursor-pointer"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    Full View
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="p-1.5 rounded-lg text-[#9c968a] hover:text-[#f3efe6] hover:bg-[#1f2428] cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <form onSubmit={handleQuickAdd} className="p-4 border-b border-[#2c3339] space-y-2.5">
              {error && (
                <div className="p-2 rounded-lg bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs">
                  {error}
                </div>
              )}
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Note subject (optional)..."
                className="w-full px-3 py-1.5 rounded-lg bg-[#050507] border border-[#2c3339] text-xs text-[#f3efe6] placeholder:text-[#9c968a]/70 focus:border-[#c9a24d] focus:outline-none"
              />
              <textarea
                value={content}
                onChange={(e) => setContent(e.target.value)}
                rows={3}
                placeholder="Write a private note shared between Teacher/In-Charge and Developer..."
                className="w-full px-3 py-2 rounded-lg bg-[#050507] border border-[#2c3339] text-xs text-[#f3efe6] placeholder:text-[#9c968a]/70 focus:border-[#c9a24d] focus:outline-none"
                required
              />
              <button
                type="submit"
                disabled={saving || !content.trim()}
                className="w-full py-2 rounded-lg bg-gradient-to-r from-[#1f4f39] to-[#2d6a4f] border border-[#c9a24d]/40 text-[#f3efe6] text-xs font-bold flex items-center justify-center gap-1.5 disabled:opacity-50 cursor-pointer"
              >
                <Send className="w-3.5 h-3.5 text-[#e0be6f]" />
                {saving ? 'Posting...' : 'Post to Shared Staff Feed'}
              </button>
            </form>

            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {notes.length === 0 ? (
                <div className="py-12 text-center text-xs text-[#9c968a]">
                  No staff Quick Notes yet.
                </div>
              ) : (
                notes.map((n) => (
                  <div
                    key={n.id}
                    className="p-3.5 rounded-xl bg-[#171a1c]/80 border border-[#2c3339] space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        {n.pinned && <Pin className="w-3 h-3 text-[#e0be6f]" />}
                        <span className="text-xs font-bold text-[#e0be6f]">{n.authorName}</span>
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#153929]/60 text-[#9ab8a0] font-mono">
                          {n.authorRoleLabel}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => staffContentService.deleteQuickNote(n.id)}
                        className="text-[#9c968a] hover:text-rose-400 cursor-pointer"
                        title="Delete note"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    {n.title && <div className="text-xs font-bold text-[#f3efe6]">{n.title}</div>}
                    <p className="text-xs text-[#e2dcd0] whitespace-pre-wrap">{n.content}</p>
                    <div className="flex items-center justify-between text-[10px] text-[#9c968a] font-mono pt-1">
                      <span>{new Date(n.updatedAt || n.createdAt).toLocaleString()}</span>
                      {n.syncStatus === 'pending' ? (
                        <span className="text-[#e0be6f] flex items-center gap-1">
                          <Clock className="w-3 h-3" /> Pending Sync
                        </span>
                      ) : (
                        <span className="text-[#9ab8a0] flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3" /> Synced
                        </span>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
};
