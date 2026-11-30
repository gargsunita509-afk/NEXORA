import React, { useEffect } from 'react';
import {
  X,
  BookOpen,
  ShieldCheck,
  AlertCircle,
} from 'lucide-react';
import { Student, StreamType } from '../types';
import { getStudentProfileData } from '../data/studentSubjectMapping';
import { audioFX } from '../services/audio';

interface StudentProfileModalProps {
  student: Student | null;
  isOpen: boolean;
  onClose: () => void;
}

const STREAM_THEMES: Record<
  StreamType,
  {
    border: string;
    badgeBg: string;
    badgeText: string;
    surfaceBg: string;
    accent: string;
  }
> = {
  PCM: {
    border: 'border-[#789c80]/40',
    badgeBg: 'bg-[#1f4f39]/40 border-[#789c80]/45',
    badgeText: 'text-[#b6cfb9]',
    surfaceBg: 'from-[#111315] via-[#121916] to-[#08090a]',
    accent: 'text-[#9ab8a0]',
  },
  PCB: {
    border: 'border-[#2d6a4f]/50',
    badgeBg: 'bg-[#153929]/55 border-[#789c80]/45',
    badgeText: 'text-[#9ab8a0]',
    surfaceBg: 'from-[#111315] via-[#101c16] to-[#08090a]',
    accent: 'text-[#789c80]',
  },
  HUMANITIES: {
    border: 'border-[#c9a24d]/40',
    badgeBg: 'bg-[#c9a24d]/15 border-[#c9a24d]/40',
    badgeText: 'text-[#e0be6f]',
    surfaceBg: 'from-[#111315] via-[#191611] to-[#08090a]',
    accent: 'text-[#e0be6f]',
  },
  COMMERCE: {
    border: 'border-[#c9a24d]/45',
    badgeBg: 'bg-[#c9a24d]/20 border-[#c9a24d]/45',
    badgeText: 'text-[#f3efe6]',
    surfaceBg: 'from-[#111315] via-[#181713] to-[#08090a]',
    accent: 'text-[#c9a24d]',
  },
};

export const StudentProfileModal: React.FC<StudentProfileModalProps> = ({
  student,
  isOpen,
  onClose,
}) => {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    if (isOpen) {
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || !student) return null;

  const profile = getStudentProfileData(student);
  const theme = STREAM_THEMES[student.stream] || STREAM_THEMES.PCM;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="student-profile-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className={`relative w-full max-w-xl rounded-2xl sm:rounded-3xl bg-gradient-to-br ${theme.surfaceBg} border ${theme.border} p-5 sm:p-7 text-[#f3efe6] overflow-hidden shadow-2xl`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Close Button */}
        <button
          onClick={() => {
            audioFX.playClick();
            onClose();
          }}
          className="absolute top-4 right-4 sm:top-5 sm:right-5 p-2 rounded-xl bg-[#171a1c] hover:bg-[#1f2428] text-[#9c968a] hover:text-[#f3efe6] border border-[#2c3339] transition cursor-pointer z-10"
          aria-label="Close Profile"
        >
          <X className="w-4 h-4 sm:w-5 sm:h-5" />
        </button>

        {/* Header Section */}
        <div className="flex items-start gap-4 pb-5 border-b border-[#2c3339] relative z-10">
          <div
            className={`w-14 h-14 sm:w-16 sm:h-16 rounded-2xl flex items-center justify-center shrink-0 border ${theme.badgeBg} font-hud font-black text-xl sm:text-2xl shadow-lg`}
          >
            {student.gender === 'girl' ? '♀' : '♂'}
          </div>

          <div className="min-w-0 flex-1 pr-6">
            <div className="flex items-center gap-2 flex-wrap text-xs font-mono-code">
              <span className={`font-bold uppercase tracking-wider ${theme.badgeText}`}>
                {student.stream} STREAM
              </span>
              <span className="text-[#9c968a]">·</span>
              <span className="text-[#9c968a]">THE ABHINAV SCHOOL</span>
            </div>

            <h2
              id="student-profile-title"
              className="text-2xl sm:text-3xl font-hud font-extrabold text-[#f3efe6] mt-1 truncate tracking-wide"
            >
              {profile.name}
            </h2>

            <div className="flex items-center gap-2 text-xs text-[#c9c2b6] mt-1 font-sans flex-wrap">
              <span>Class 11th</span>
              <span aria-hidden="true">·</span>
              <span>
                Class In-Charge: <strong className="text-[#e0be6f]">Diksha Mam</strong>
              </span>
            </div>
          </div>
        </div>

        {/* Main Body: Confirmed Subjects & Teachers */}
        <div className="py-5 space-y-4 relative z-10">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-mono-code text-[#9ab8a0] uppercase tracking-widest font-bold flex items-center gap-2">
              <BookOpen className="w-3.5 h-3.5 text-[#c9a24d]" />
              <span>CONFIRMED SUBJECTS &amp; FACULTY</span>
            </h3>
            <span className="text-xs font-mono-code text-[#9c968a] tabular-nums">
              {profile.subjects.length} {profile.subjects.length === 1 ? 'Subject' : 'Subjects'}
            </span>
          </div>

          {/* Subjects List */}
          <div className="space-y-2.5 max-h-[45vh] overflow-y-auto pr-1">
            {profile.subjects.map((sub, idx) => (
              <div
                key={sub.name}
                className="p-3 sm:p-3.5 rounded-xl bg-[#08090a]/70 border border-[#2c3339] hover:border-[#789c80]/50 transition flex items-center justify-between gap-3 group"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-6 h-6 rounded-lg bg-[#153929]/50 border border-[#789c80]/30 text-[#9ab8a0] font-mono-code text-xs font-bold flex items-center justify-center shrink-0 tabular-nums">
                    {idx + 1}
                  </span>
                  <div className="min-w-0">
                    <div className="font-hud font-bold text-sm sm:text-base text-[#f3efe6] truncate group-hover:text-[#e0be6f] transition">
                      {sub.name}
                    </div>
                  </div>
                </div>

                <div className="text-right shrink-0">
                  {sub.teacher ? (
                    <div className="text-xs font-mono-code text-[#c9c2b6] bg-[#171a1c] border border-[#2c3339] px-2.5 py-1 rounded-lg">
                      <span className="text-[#9c968a] text-[10px] block sm:inline sm:mr-1">Faculty:</span>
                      <strong className={sub.teacher === 'Diksha Mam' ? 'text-[#e0be6f] font-semibold' : 'text-[#f3efe6] font-medium'}>
                        {sub.teacher}
                      </strong>
                    </div>
                  ) : (
                    <div className="text-[11px] font-mono-code text-[#9c968a] px-2 py-0.5">
                      —
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>

          {profile.specialNote && (
            <div className="p-3.5 rounded-xl bg-[#1c1810] border border-[#c9a24d]/40 text-[#e0be6f] text-xs flex items-center gap-2.5">
              <AlertCircle className="w-4 h-4 text-[#c9a24d] shrink-0" />
              <div className="font-sans font-medium tracking-wide">
                Note: <strong>{profile.specialNote}</strong>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="pt-4 border-t border-[#2c3339] flex items-center justify-between text-[11px] font-mono-code text-[#9c968a] relative z-10">
          <div className="flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-[#789c80]" />
            <span>NEXORA Academic Record</span>
          </div>
          <button
            onClick={() => {
              audioFX.playClick();
              onClose();
            }}
            className="px-4 py-1.5 rounded-lg bg-[#153929] hover:bg-[#1f4f39] border border-[#789c80]/40 text-[#f3efe6] font-hud font-bold text-xs transition cursor-pointer"
          >
            CLOSE
          </button>
        </div>
      </div>
    </div>
  );
};
