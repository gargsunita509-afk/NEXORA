/**
 * NEXORA Temporary PTM (Parent-Teacher Meeting) Service
 * Manages device-local PTM content, enable/disable state (preserving content),
 * and explicit permanent deletion without touching any other NEXORA modules.
 */

export interface SchoolLeadershipMember {
  designation: string;
  name: string;
}

export const SCHOOL_NAME = 'THE ABHINAV SCHOOL';

export const SCHOOL_LEADERSHIP: SchoolLeadershipMember[] = [
  { designation: 'Chairman', name: 'Shri Vijendra Prasad' },
  { designation: 'Principal', name: 'Mrs. Anju Kwatra' },
  { designation: 'Class In-Charge', name: 'Diksha Mam' },
];

export interface PTMSectionItem {
  id: string;
  number: number;
  title: string;
  content: string;
}

export interface PTMContent {
  schoolName: string;
  title: string;
  subtitle: string;
  meetingDate: string;
  meetingTime: string;
  announcement: string;
  sections: PTMSectionItem[];
  updatedAt: number;
}

const STORAGE_KEYS = {
  ENABLED: 'nexora_ptm_enabled_v1',
  CONTENT: 'nexora_ptm_content_v1',
};

export function createDefaultPTMContent(): PTMContent {
  return {
    schoolName: SCHOOL_NAME,
    title: 'PARENT-TEACHER MEETING',
    subtitle: 'PTM — SATURDAY',
    meetingDate: '05 December 2026',
    meetingTime: '09:00 PM to 12:30 PM',
    announcement: '',
    sections: [
      {
        id: 'welcome',
        number: 1,
        title: 'Welcome to Parents',
        content:
          'We warmly welcome all respected parents and guardians to The Abhinav School for today’s Saturday Parent-Teacher Meeting. Thank you for taking time to join us in supporting your ward’s Class 11th academic journey.',
      },
      {
        id: 'purpose',
        number: 2,
        title: 'Purpose of the Meeting',
        content:
          'Strong communication between parents and teachers is essential for a student’s overall growth. This meeting provides a shared platform to align classroom efforts with supportive guidance at home.',
      },
      {
        id: 'academic-progress',
        number: 3,
        title: 'Academic Progress',
        content:
          'Review of academic performance, concept understanding, written work, and subject-wise progress across streams, along with practical steps for steady improvement.',
      },
      {
        id: 'attendance-discipline',
        number: 4,
        title: 'Attendance and Discipline',
        content:
          'Discussion on regular school attendance, morning punctuality, classroom conduct, uniform standards, and attentive participation during lectures.',
      },
      {
        id: 'strengths-improvement',
        number: 5,
        title: 'Student Strengths and Improvement Areas',
        content:
          'Highlighting each student’s positive qualities, subject interests, and talents while identifying specific areas where timely practice and additional support will help.',
      },
      {
        id: 'interaction',
        number: 6,
        title: 'Parent-Teacher Interaction',
        content:
          'Dedicated one-on-one time for parents to share observations, raise academic or wellbeing concerns, and collaborate directly with teachers.',
      },
      {
        id: 'suggestions',
        number: 7,
        title: 'Suggestions and Feedback',
        content:
          'We sincerely invite constructive suggestions and feedback from parents to further strengthen classroom learning and student support.',
      },
      {
        id: 'thank-you',
        number: 8,
        title: 'Thank You Message',
        content:
          'Thank you for your valuable time, cooperation, and continued trust in The Abhinav School. Together, we look forward to guiding our students toward excellence.',
      },
    ],
    updatedAt: Date.now(),
  };
}

class PTMService {
  private memoryStore: Map<string, string> = new Map();
  private listeners = new Set<() => void>();

  private safeGet(key: string): string | null {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        return window.localStorage.getItem(key);
      }
    } catch {}
    return this.memoryStore.get(key) ?? null;
  }

  private safeSet(key: string, value: string): void {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem(key, value);
        return;
      }
    } catch {}
    this.memoryStore.set(key, value);
  }

  private safeRemove(key: string): void {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.removeItem(key);
        return;
      }
    } catch {}
    this.memoryStore.delete(key);
  }

  private notify(): void {
    this.listeners.forEach((cb) => {
      try {
        cb();
      } catch {}
    });
  }

  subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  /**
   * Returns whether PTM is enabled on the Main Hub.
   * Defaults to true for the upcoming Saturday PTM; never auto-disables by date.
   */
  isEnabled(): boolean {
    const raw = this.safeGet(STORAGE_KEYS.ENABLED);
    if (raw === 'false') return false;
    return true;
  }

  /**
   * Enables or disables PTM on the Main Hub WITHOUT deleting saved content.
   */
  setEnabled(enabled: boolean): void {
    this.safeSet(STORAGE_KEYS.ENABLED, enabled ? 'true' : 'false');
    this.notify();
  }

  hasSavedCustomContent(): boolean {
    return this.safeGet(STORAGE_KEYS.CONTENT) !== null;
  }

  getContent(): PTMContent {
    const defaults = createDefaultPTMContent();
    try {
      const raw = this.safeGet(STORAGE_KEYS.CONTENT);
      if (!raw) return defaults;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return defaults;

      const parsedSections = Array.isArray(parsed.sections) ? parsed.sections : [];
      const mergedSections: PTMSectionItem[] = defaults.sections.map((defSec, idx) => {
        const match =
          parsedSections.find((s: any) => s && s.id === defSec.id) || parsedSections[idx];
        return {
          id: defSec.id,
          number: defSec.number,
          title:
            match && typeof match.title === 'string' && match.title.trim()
              ? match.title
              : defSec.title,
          content:
            match && typeof match.content === 'string' ? match.content : defSec.content,
        };
      });

      return {
        schoolName:
          typeof parsed.schoolName === 'string' && parsed.schoolName.trim()
            ? parsed.schoolName
            : defaults.schoolName,
        title:
          typeof parsed.title === 'string' && parsed.title.trim()
            ? parsed.title
            : defaults.title,
        subtitle:
          typeof parsed.subtitle === 'string' && parsed.subtitle.trim()
            ? parsed.subtitle
            : defaults.subtitle,
        meetingDate:
          typeof parsed.meetingDate === 'string' && parsed.meetingDate.trim()
            ? parsed.meetingDate
            : defaults.meetingDate,
        meetingTime:
          typeof parsed.meetingTime === 'string' && parsed.meetingTime.trim()
            ? parsed.meetingTime
            : defaults.meetingTime,
        announcement: typeof parsed.announcement === 'string' ? parsed.announcement : '',
        sections: mergedSections,
        updatedAt: typeof parsed.updatedAt === 'number' ? parsed.updatedAt : Date.now(),
      };
    } catch {
      return defaults;
    }
  }

  saveContent(content: PTMContent): PTMContent {
    const defaults = createDefaultPTMContent();
    const next: PTMContent = {
      ...content,
      schoolName: content.schoolName?.trim() || SCHOOL_NAME,
      title: content.title?.trim() || defaults.title,
      subtitle: content.subtitle?.trim() || defaults.subtitle,
      meetingDate: content.meetingDate?.trim() || defaults.meetingDate,
      meetingTime: content.meetingTime?.trim() || defaults.meetingTime,
      updatedAt: Date.now(),
    };
    this.safeSet(STORAGE_KEYS.CONTENT, JSON.stringify(next));
    this.notify();
    return next;
  }

  resetContentToDefaults(): PTMContent {
    const fresh = createDefaultPTMContent();
    this.safeSet(STORAGE_KEYS.CONTENT, JSON.stringify(fresh));
    this.notify();
    return fresh;
  }

  /**
   * Permanently deletes saved PTM content and disables PTM on the Main Hub.
   * Only runs upon explicit teacher confirmation.
   */
  permanentlyDeleteAll(): void {
    this.safeRemove(STORAGE_KEYS.CONTENT);
    this.safeSet(STORAGE_KEYS.ENABLED, 'false');
    this.notify();
  }
}

export const ptmService = new PTMService();
