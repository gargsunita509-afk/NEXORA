import React, { useState } from 'react';
import {
  Users,
  Maximize2,
  Minimize2,
  Filter,
  Search,
  Sparkles,
  GraduationCap,
} from 'lucide-react';
import { storage } from '../../services/storage';
import { Student, StreamType, StaffUser } from '../../types';
import { audioFX } from '../../services/audio';
import { StudentProfileModal } from '../StudentProfileModal';

interface ClassIntroModuleProps {
  staffUser?: StaffUser | null;
  onOpenManageCharacters?: () => void;
}

const STREAM_COLORS: Record<StreamType, { border: string; bg: string; badge: string; text: string }> = {
  PCM: {
    border: 'border-[#c9a24d]/35 hover:border-[#c9a24d]',
    bg: 'bg-[#171a1c]/90 hover:bg-[#1f2428]',
    badge: 'bg-[#c9a24d]/15 text-[#e0be6f] border-[#c9a24d]/40',
    text: 'text-[#e0be6f]',
  },
  PCB: {
    border: 'border-[#789c80]/35 hover:border-[#789c80]',
    bg: 'bg-[#153929]/40 hover:bg-[#153929]/65',
    badge: 'bg-[#1f4f39]/60 text-[#b6cfb9] border-[#789c80]/45',
    text: 'text-[#b6cfb9]',
  },
  HUMANITIES: {
    border: 'border-[#9ab8a0]/35 hover:border-[#9ab8a0]',
    bg: 'bg-[#171c19]/90 hover:bg-[#1e2621]',
    badge: 'bg-[#2c3339]/80 text-[#e2dcd0] border-[#9ab8a0]/40',
    text: 'text-[#e2dcd0]',
  },
  COMMERCE: {
    border: 'border-[#c9a24d]/40 hover:border-[#e0be6f]',
    bg: 'bg-[#1e1a12]/80 hover:bg-[#272116]',
    badge: 'bg-[#c9a24d]/20 text-[#e0be6f] border-[#c9a24d]/45',
    text: 'text-[#f3efe6]',
  },
};

export const ClassIntroModule: React.FC<ClassIntroModuleProps> = ({
  staffUser,
  onOpenManageCharacters,
}) => {
  const [students, setStudents] = useState<Student[]>(() => storage.getStudents());
  const [selectedStream, setSelectedStream] = useState<StreamType | 'ALL'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [isFullScreen, setIsFullScreen] = useState(false);
  const [selectedStudentForProfile, setSelectedStudentForProfile] = useState<Student | null>(null);

  // Sync roster with backend data/students.json
  React.useEffect(() => {
    storage
      .syncStudentsWithBackend()
      .then((synced) => {
        setStudents(synced);
      })
      .catch(() => {
        setStudents(storage.getStudents());
      });
  }, []);

  const filteredStudents = students.filter((s) => {
    const matchesStream = selectedStream === 'ALL' || s.stream === selectedStream;
    const matchesSearch =
      s.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.stream.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesStream && matchesSearch;
  });

  return (
    <div
      className={`space-y-6 transition-all duration-300 animate-in fade-in ${
        isFullScreen ? 'fixed inset-0 z-50 bg-[#050507] p-4 sm:p-8 overflow-y-auto' : ''
      }`}
    >
      {/* Top Banner & Fullscreen Toggle */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 sm:p-6 rounded-2xl jarvis-panel border border-[#2c3339]">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded bg-[#1f4f39]/60 border border-[#789c80]/40 text-[#b6cfb9] font-mono-code text-xs font-bold uppercase">
              MODULE 09
            </span>
            <span className="text-xs font-mono-code text-[#9c968a]">CLASS 11TH ROSTER</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-bold font-hud text-[#f3efe6] mt-1">
            CLASS 11TH ROSTER & ACADEMIC STREAMS
          </h2>
          <p className="text-xs sm:text-sm text-[#c9c2b6] font-sans mt-0.5">
            The Abhinav School • Complete verified student registry
          </p>
        </div>

        <div className="flex items-center flex-wrap gap-2 max-w-full">
          {/* Stream Filter Pills */}
          <div className="flex items-center flex-wrap gap-1 bg-[#111315] border border-[#2c3339] p-1 rounded-xl max-w-full">
            {(['ALL', 'PCM', 'PCB', 'HUMANITIES', 'COMMERCE'] as (StreamType | 'ALL')[]).map((st) => (
              <button
                key={st}
                onClick={() => {
                  audioFX.playClick();
                  setSelectedStream(st);
                }}
                className={`px-2.5 py-1 rounded-lg text-xs font-mono-code font-bold transition whitespace-nowrap cursor-pointer ${
                  selectedStream === st
                    ? 'bg-[#c9a24d] text-[#050507]'
                    : 'text-[#9c968a] hover:text-[#f3efe6]'
                }`}
              >
                {st}
              </button>
            ))}
          </div>

          {/* Developer-Only: Manage / Add Characters Button */}
          {staffUser?.role === 'developer' && onOpenManageCharacters && (
            <button
              onClick={() => {
                audioFX.playClick();
                onOpenManageCharacters();
              }}
              className="px-3 py-2 rounded-xl bg-[#1f2428] border border-[#c9a24d]/45 text-[#e0be6f] hover:bg-[#c9a24d]/15 flex items-center gap-1.5 text-xs font-hud font-bold transition cursor-pointer"
              title="Developer Mode: Add or Manage Class Students / Characters"
            >
              <Sparkles className="w-3.5 h-3.5 text-[#c9a24d]" />
              <span>+ MANAGE CHARACTERS</span>
            </button>
          )}

          {/* Fullscreen Toggle */}
          <button
            onClick={() => {
              audioFX.playClick();
              setIsFullScreen(!isFullScreen);
            }}
            className="p-2 sm:px-3 sm:py-2 rounded-xl bg-[#1f2428] border border-[#2c3339] text-[#e0be6f] hover:border-[#c9a24d]/50 flex items-center gap-1.5 text-xs font-hud font-bold cursor-pointer"
            title={isFullScreen ? 'Exit Full Screen' : 'Full Screen Smart Board'}
          >
            {isFullScreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            <span className="hidden md:inline">{isFullScreen ? 'EXIT' : 'FULLSCREEN'}</span>
          </button>
        </div>
      </div>

      {/* SECTION 1: CLASS IN-CHARGE (FIRST) */}
      <div className="p-6 sm:p-8 rounded-2xl jarvis-panel-glow border border-[#c9a24d]/40 text-center relative overflow-hidden">
        {/* Subtle background glow */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-80 h-32 rounded-full bg-[#1f4f39]/25 blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col items-center justify-center">
          <span className="text-[11px] sm:text-xs font-mono-code text-[#c9a24d] uppercase tracking-[0.25em] font-semibold mb-1">
            CLASS IN-CHARGE
          </span>
          <h3
            className="text-3xl sm:text-5xl font-hud font-black text-[#f3efe6] tracking-wider"
            style={{
              textShadow: '0 0 25px rgba(201, 162, 77, 0.25)',
            }}
          >
            Diksha Mam
          </h3>
          <p className="text-xs sm:text-sm font-sans text-[#c9c2b6] mt-1.5">
            Faculty Mentor & Department Coordinator • Class 11th, The Abhinav School
          </p>
        </div>
      </div>

      {/* Glowing Divider & Instructions */}
      <div className="relative flex flex-col items-center justify-center py-2">
        <div className="w-full h-px bg-gradient-to-r from-transparent via-[#c9a24d]/45 to-transparent" />
        <span className="bg-[#050507] px-3 sm:px-4 text-[11px] sm:text-xs font-hud font-bold text-[#e0be6f] uppercase tracking-wider sm:tracking-widest border border-[#c9a24d]/35 rounded-xl py-1 text-center max-w-full">
          ALL STUDENTS ({students.length}) • CLICK ANY STUDENT TO VIEW PROFILE
        </span>
      </div>

      {/* SECTION 2: ALL STUDENTS TOGETHER (UNIFIED SIMULTANEOUS GRID) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
        {filteredStudents.map((student) => {
          const streamStyle = STREAM_COLORS[student.stream] || STREAM_COLORS.PCM;

          return (
            <div
              key={student.id}
              onClick={() => {
                audioFX.playClick();
                setSelectedStudentForProfile(student);
              }}
              className={`p-4 rounded-xl border backdrop-blur-md transition-all duration-200 flex items-center justify-between gap-3 group jarvis-panel-interactive cursor-pointer select-none hover:shadow-lg ${streamStyle.border} ${streamStyle.bg}`}
              title={`Click to view ${student.name}'s academic profile & confirmed subjects`}
            >
              <div className="flex-1 min-w-0">
                {/* Student Name */}
                <div className="font-hud font-bold text-base sm:text-lg text-[#f3efe6] group-hover:text-[#e0be6f] transition truncate flex items-center gap-1.5">
                  <span>{student.name}</span>
                  <span className="text-[10px] text-[#c9a24d] opacity-0 group-hover:opacity-100 transition">↗</span>
                </div>
                {/* Stream Subtitle */}
                <div className="text-xs font-mono-code text-[#9c968a] mt-0.5">
                  Stream: <span className="font-semibold text-[#e2dcd0]">{student.stream}</span>
                </div>
              </div>

              {/* Stream Badge */}
              <div
                className={`px-2.5 py-1 rounded-lg text-xs font-mono-code font-bold uppercase shrink-0 border ${streamStyle.badge}`}
              >
                {student.stream}
              </div>
            </div>
          );
        })}
      </div>

      {/* Footer Info Counter */}
      <div className="p-3.5 rounded-xl bg-[#111315]/80 border border-[#2c3339] text-center text-xs font-mono-code text-[#9c968a]">
        Showing {filteredStudents.length} of {students.length} verified Class 11th students at The Abhinav School. Click any student to view their confirmed subject list.
      </div>

      {/* Student Profile Modal */}
      <StudentProfileModal
        student={selectedStudentForProfile}
        isOpen={Boolean(selectedStudentForProfile)}
        onClose={() => setSelectedStudentForProfile(null)}
      />
    </div>
  );
};
