import type { DayOfWeek, Period, TimetableSchedule, StreamType, SubjectAllocation } from '../types/index.ts';

export type TimetableVersion = 'winter' | 'summer';

export interface TimetableMetadata {
  version: TimetableVersion;
  label: string;
  shortLabel: string;
  hoursLabel: string;
  classesEndLabel: string;
  waitingLabel: string;
  inCharge: string;
  description: string;
}

export const CURRENT_CLASS_IN_CHARGE = 'Diksha Mam';
export const OLD_CLASS_IN_CHARGE = 'Diksha Mam';

export const TIMETABLE_METADATA: Record<TimetableVersion, TimetableMetadata> = {
  winter: {
    version: 'winter',
    label: 'WINTER TIMETABLE',
    shortLabel: 'Winter (Default)',
    hoursLabel: '08:40 AM – 02:30 PM',
    classesEndLabel: '01:40 PM',
    waitingLabel: '01:40 PM – 02:30 PM',
    inCharge: 'Diksha Mam',
    description: 'Winter schedule (08:40 AM – 02:30 PM • Regular classes end at 01:40 PM)',
  },
  summer: {
    version: 'summer',
    label: 'SUMMER TIMETABLE',
    shortLabel: 'Summer',
    hoursLabel: '7:30 AM – 2:00 PM',
    classesEndLabel: '1:05 PM',
    waitingLabel: '1:05 PM – 2:00 PM',
    inCharge: 'Diksha Mam',
    description: 'Summer schedule (7:30 AM – 2:00 PM • Regular classes end at 1:05 PM)',
  },
};

export const DAYS_OF_WEEK: DayOfWeek[] = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];

export function normalizeTimetableVersion(version?: string | null): TimetableVersion {
  if (version === 'summer' || version === 'old') {
    return 'summer';
  }
  return 'winter';
}

// Session-scoped active timetable version.
// Always starts as 'winter' (WINTER TIMETABLE) on every fresh app opening,
// and remains preserved during module navigation within the active session.
let activeTimetableVersion: TimetableVersion = 'winter';
const versionListeners = new Set<(version: TimetableVersion) => void>();

export function getActiveTimetableVersion(): TimetableVersion {
  return activeTimetableVersion;
}

export function setActiveTimetableVersion(version: TimetableVersion | 'current' | 'old'): void {
  activeTimetableVersion = normalizeTimetableVersion(version);
  versionListeners.forEach((listener) => {
    try {
      listener(activeTimetableVersion);
    } catch {
      // ignore listener errors
    }
  });
}

export function resetTimetableVersionToDefault(): void {
  setActiveTimetableVersion('winter');
}

export function subscribeTimetableVersion(listener: (version: TimetableVersion) => void): () => void {
  versionListeners.add(listener);
  return () => {
    versionListeners.delete(listener);
  };
}

export function getActiveClassInCharge(_version: TimetableVersion | 'current' | 'old' = activeTimetableVersion): string {
  return CURRENT_CLASS_IN_CHARGE;
}

export function getActiveTimetableMetadata(
  version: TimetableVersion | 'current' | 'old' = activeTimetableVersion
): TimetableMetadata {
  return TIMETABLE_METADATA[normalizeTimetableVersion(version)];
}

/**
 * WINTER CLASS 11 TIMETABLE (Default)
 * Hours: 08:40 AM – 02:30 PM (Regular classes finish at 01:40 PM)
 * Class In-Charge: Diksha Mam
 */
export function createWinterDaySchedule(day: DayOfWeek): Period[] {
  const isFirstHalfOfWeek = day === 'Monday' || day === 'Tuesday' || day === 'Wednesday';

  return [
    // 1. SCHOOL ENTRY — 08:40 AM to 09:00 AM
    {
      id: `${day}-entry`,
      periodNumber: -10,
      title: 'School Entry',
      startTime: '08:40',
      endTime: '09:00',
      isMorningRoutine: true,
      statusText: 'Campus Entry',
      description: 'Campus gates open, student entry, arrival verification and settling in.',
      notes: 'Campus gates open, student entry, arrival verification and settling in.',
      allocations: {
        PCM: { subject: 'School Entry' },
        PCB: { subject: 'School Entry' },
        HUMANITIES: { subject: 'School Entry' },
        COMMERCE: { subject: 'School Entry' },
      },
    },

    // 2. ASSEMBLY — 09:00 AM to 09:20 AM
    {
      id: `${day}-prayer`,
      periodNumber: -11,
      title: 'Assembly',
      startTime: '09:00',
      endTime: '09:20',
      isMorningRoutine: true,
      statusText: 'Morning Assembly',
      description: 'Morning assembly, school prayer, pledge, thought for the day, and national anthem.',
      notes: 'Morning assembly, school prayer, pledge, thought for the day, and national anthem.',
      allocations: {
        PCM: { subject: 'Assembly' },
        PCB: { subject: 'Assembly' },
        HUMANITIES: { subject: 'Assembly' },
        COMMERCE: { subject: 'Assembly' },
      },
    },

    // 3. 1st LECTURE — 09:20 AM to 10:00 AM
    {
      id: `${day}-p1`,
      periodNumber: 1,
      title: '1st Lecture',
      startTime: '09:20',
      endTime: '10:00',
      allocations: {
        PCM: { subject: 'Physics' },
        PCB: { subject: 'Physics' },
        COMMERCE: { subject: 'Business Studies' },
        HUMANITIES: { subject: 'Free', isFree: true },
      },
    },

    // 4. 2nd LECTURE — 10:00 AM to 10:40 AM
    {
      id: `${day}-p2`,
      periodNumber: 2,
      title: '2nd Lecture',
      startTime: '10:00',
      endTime: '10:40',
      allocations: {
        PCM: { subject: 'English' },
        PCB: { subject: 'English' },
        COMMERCE: { subject: 'English' },
        HUMANITIES: { subject: 'English' },
      },
    },

    // 5. FRUIT BREAK — 10:40 AM to 10:45 AM
    {
      id: `${day}-fruit-break`,
      periodNumber: -1,
      title: 'Fruit Break',
      startTime: '10:40',
      endTime: '10:45',
      isBreak: true,
      allocations: {
        PCM: { subject: 'Fruit Break' },
        PCB: { subject: 'Fruit Break' },
        HUMANITIES: { subject: 'Fruit Break' },
        COMMERCE: { subject: 'Fruit Break' },
      },
    },

    // 6. 3rd LECTURE — 10:45 AM to 11:25 AM
    {
      id: `${day}-p3`,
      periodNumber: 3,
      title: '3rd Lecture',
      startTime: '10:45',
      endTime: '11:25',
      allocations: {
        PCM: { subject: 'Chemistry' },
        PCB: { subject: 'Chemistry' },
        COMMERCE: { subject: 'Accountancy' },
        HUMANITIES: isFirstHalfOfWeek
          ? { subject: 'Political Science' }
          : { subject: 'History' },
      },
    },

    // 7. 4th LECTURE — 11:25 AM to 12:00 PM
    {
      id: `${day}-p4`,
      periodNumber: 4,
      title: '4th Lecture',
      startTime: '11:25',
      endTime: '12:00',
      allocations: {
        PCM: { subject: 'Mathematics' },
        PCB: { subject: 'Biology' },
        COMMERCE: { subject: 'Free', isFree: true },
        HUMANITIES: { subject: 'Free', isFree: true },
      },
    },

    // 8. LUNCH — 12:00 PM to 12:20 PM
    {
      id: `${day}-lunch`,
      periodNumber: -2,
      title: 'Lunch',
      startTime: '12:00',
      endTime: '12:20',
      isBreak: true,
      allocations: {
        PCM: { subject: 'Lunch' },
        PCB: { subject: 'Lunch' },
        HUMANITIES: { subject: 'Lunch' },
        COMMERCE: { subject: 'Lunch' },
      },
    },

    // 9. 5th LECTURE — 12:20 PM to 01:00 PM
    // PCM & PCB: Mon–Wed Physics, Thu–Sat Chemistry; Commerce & Humanities: Economics
    {
      id: `${day}-p5`,
      periodNumber: 5,
      title: '5th Lecture',
      startTime: '12:20',
      endTime: '13:00',
      notes: 'PCM & PCB: Mon–Wed Physics • Thu–Sat Chemistry',
      allocations: {
        PCM: isFirstHalfOfWeek ? { subject: 'Physics' } : { subject: 'Chemistry' },
        PCB: isFirstHalfOfWeek ? { subject: 'Physics' } : { subject: 'Chemistry' },
        COMMERCE: { subject: 'Economics' },
        HUMANITIES: { subject: 'Economics' },
      },
    },

    // 10. 6th LECTURE — 01:00 PM to 01:40 PM
    // Mon–Wed: Physical Education + AI; Thu–Sat: Fine Arts + AI (AI included on all 6 days)
    {
      id: `${day}-p6`,
      periodNumber: 6,
      title: '6th Lecture',
      startTime: '13:00',
      endTime: '13:40',
      notes: 'Mon–Wed: Physical Education + AI • Thu–Sat: Fine Arts + AI',
      allocations: {
        PCM: isFirstHalfOfWeek ? { subject: 'Physical Education + AI' } : { subject: 'Fine Arts + AI' },
        PCB: isFirstHalfOfWeek ? { subject: 'Physical Education + AI' } : { subject: 'Fine Arts + AI' },
        COMMERCE: isFirstHalfOfWeek ? { subject: 'Physical Education + AI' } : { subject: 'Fine Arts + AI' },
        HUMANITIES: isFirstHalfOfWeek ? { subject: 'Physical Education + AI' } : { subject: 'Fine Arts + AI' },
      },
    },

    // 11. WAITING / DISPERSAL — 01:40 PM to 02:30 PM
    {
      id: `${day}-after-school`,
      periodNumber: -3,
      title: 'Waiting / Dispersal',
      startTime: '13:40',
      endTime: '14:30',
      isAfterSchool: true,
      statusText: 'All regular classes finished at 01:40 PM',
      description:
        'All regular classes finished at 01:40 PM. Students may wait for their siblings, school bus/van, or parents until departure at 02:30 PM.',
      notes:
        'Waiting period for siblings, school bus/van (not an academic lecture).',
      allocations: {
        PCM: { subject: 'Waiting / Dispersal', isFree: true },
        PCB: { subject: 'Waiting / Dispersal', isFree: true },
        HUMANITIES: { subject: 'Waiting / Dispersal', isFree: true },
        COMMERCE: { subject: 'Waiting / Dispersal', isFree: true },
      },
    },
  ];
}

/**
 * SUMMER CLASS 11 TIMETABLE (Preserved 7:30 AM – 2:00 PM schedule)
 */
export function createSummerDaySchedule(day: DayOfWeek): Period[] {
  const isFirstHalfOfWeek = day === 'Monday' || day === 'Tuesday' || day === 'Wednesday';

  return [
    // 1. SCHOOL ENTRY TIME — 7:30 AM to 8:00 AM
    {
      id: `${day}-entry`,
      periodNumber: -10,
      title: 'School Entry Time',
      startTime: '07:30',
      endTime: '08:00',
      isMorningRoutine: true,
      statusText: 'Campus Entry',
      description: 'Campus gates open, student entry, arrival verification and settling in.',
      notes: 'Campus gates open, student entry, arrival verification and settling in.',
      allocations: {
        PCM: { subject: 'School Entry Time', teacher: 'Campus Arrival' },
        PCB: { subject: 'School Entry Time', teacher: 'Campus Arrival' },
        HUMANITIES: { subject: 'School Entry Time', teacher: 'Campus Arrival' },
        COMMERCE: { subject: 'School Entry Time', teacher: 'Campus Arrival' },
      },
    },

    // 2. MORNING PRAYER — 8:00 AM to 8:20 AM
    {
      id: `${day}-prayer`,
      periodNumber: -11,
      title: 'Morning Prayer',
      startTime: '08:00',
      endTime: '08:20',
      isMorningRoutine: true,
      statusText: 'Morning Assembly',
      description: 'Morning assembly, school prayer, pledge, thought for the day, and national anthem.',
      notes: 'Morning assembly, school prayer, pledge, thought for the day, and national anthem.',
      allocations: {
        PCM: { subject: 'Morning Prayer', teacher: 'School Assembly' },
        PCB: { subject: 'Morning Prayer', teacher: 'School Assembly' },
        HUMANITIES: { subject: 'Morning Prayer', teacher: 'School Assembly' },
        COMMERCE: { subject: 'Morning Prayer', teacher: 'School Assembly' },
      },
    },

    // 1st LECTURE — 8:30 AM to 9:10 AM
    {
      id: `${day}-p1`,
      periodNumber: 1,
      title: 'First Lecture',
      startTime: '08:30',
      endTime: '09:10',
      allocations: {
        PCM: { subject: 'Physics' },
        PCB: { subject: 'Physics' },
        COMMERCE: { subject: 'Business Studies' },
        HUMANITIES: { subject: 'Free', isFree: true },
      },
    },

    // 2nd LECTURE — 9:10 AM to 9:50 AM
    {
      id: `${day}-p2`,
      periodNumber: 2,
      title: 'Second Lecture',
      startTime: '09:10',
      endTime: '09:50',
      allocations: {
        PCM: { subject: 'English' },
        PCB: { subject: 'English' },
        COMMERCE: { subject: 'English' },
        HUMANITIES: { subject: 'English' },
      },
    },

    // FRUIT BREAK — 9:50 AM to 10:00 AM
    {
      id: `${day}-fruit-break`,
      periodNumber: -1,
      title: 'Fruit Break',
      startTime: '09:50',
      endTime: '10:00',
      isBreak: true,
      allocations: {
        PCM: { subject: 'Fruit Break', teacher: 'Nutrition & Relaxation' },
        PCB: { subject: 'Fruit Break', teacher: 'Nutrition & Relaxation' },
        HUMANITIES: { subject: 'Fruit Break', teacher: 'Nutrition & Relaxation' },
        COMMERCE: { subject: 'Fruit Break', teacher: 'Nutrition & Relaxation' },
      },
    },

    // 3rd LECTURE — 10:00 AM to 10:40 AM (Chemistry teacher intentionally left blank)
    {
      id: `${day}-p3`,
      periodNumber: 3,
      title: 'Third Lecture',
      startTime: '10:00',
      endTime: '10:40',
      allocations: {
        PCM: { subject: 'Chemistry' },
        PCB: { subject: 'Chemistry' },
        COMMERCE: { subject: 'Accountancy' },
        HUMANITIES: isFirstHalfOfWeek
          ? { subject: 'Political Science' }
          : { subject: 'History' },
      },
    },

    // 4th LECTURE — 10:40 AM to 11:20 AM
    {
      id: `${day}-p4`,
      periodNumber: 4,
      title: 'Fourth Lecture',
      startTime: '10:40',
      endTime: '11:20',
      allocations: {
        PCM: { subject: 'Mathematics' },
        PCB: { subject: 'Biology' },
        COMMERCE: { subject: 'Free', isFree: true },
        HUMANITIES: { subject: 'Free', isFree: true },
      },
    },

    // LUNCH — 11:20 AM to 11:45 AM
    {
      id: `${day}-lunch`,
      periodNumber: -2,
      title: 'Lunch Break',
      startTime: '11:20',
      endTime: '11:45',
      isBreak: true,
      allocations: {
        PCM: { subject: 'Lunch Break', teacher: 'Cafeteria & Recess' },
        PCB: { subject: 'Lunch Break', teacher: 'Cafeteria & Recess' },
        HUMANITIES: { subject: 'Lunch Break', teacher: 'Cafeteria & Recess' },
        COMMERCE: { subject: 'Lunch Break', teacher: 'Cafeteria & Recess' },
      },
    },

    // 5th LECTURE — 11:45 AM to 12:25 PM
    {
      id: `${day}-p5`,
      periodNumber: 5,
      title: 'Fifth Lecture',
      startTime: '11:45',
      endTime: '12:25',
      allocations: {
        PCM: isFirstHalfOfWeek ? { subject: 'Physics' } : { subject: 'Chemistry' },
        PCB: isFirstHalfOfWeek ? { subject: 'Physics' } : { subject: 'Chemistry' },
        COMMERCE: { subject: 'Economics' },
        HUMANITIES: { subject: 'Economics' },
      },
    },

    // 6th LECTURE — 12:25 PM to 1:05 PM
    // Mon–Wed: Physical Education + AI; Thu–Sat: Fine Arts + AI (AI included on all 6 days)
    {
      id: `${day}-p6`,
      periodNumber: 6,
      title: 'Sixth Lecture',
      startTime: '12:25',
      endTime: '13:05',
      notes: 'Mon–Wed: Physical Education + AI • Thu–Sat: Fine Arts + AI',
      allocations: {
        PCM: isFirstHalfOfWeek ? { subject: 'Physical Education + AI' } : { subject: 'Fine Arts + AI' },
        PCB: isFirstHalfOfWeek ? { subject: 'Physical Education + AI' } : { subject: 'Fine Arts + AI' },
        COMMERCE: isFirstHalfOfWeek ? { subject: 'Physical Education + AI' } : { subject: 'Fine Arts + AI' },
        HUMANITIES: isFirstHalfOfWeek ? { subject: 'Physical Education + AI' } : { subject: 'Fine Arts + AI' },
      },
    },

    // AFTER-SCHOOL WAITING PERIOD — 1:05 PM to 2:00 PM
    {
      id: `${day}-after-school`,
      periodNumber: -3,
      title: 'School Off / Dispersal & Waiting Period',
      startTime: '13:05',
      endTime: '14:00',
      isAfterSchool: true,
      statusText: 'All regular classes finished at 1:05 PM',
      description:
        'Students are free from classes and may wait for their school bus/van, siblings, or parents until departure.',
      notes:
        'Students are free from classes and may wait for their school bus/van, siblings, or parents until departure.',
      allocations: {
        PCM: { subject: 'School Off / Dispersal & Waiting Period', isFree: true },
        PCB: { subject: 'School Off / Dispersal & Waiting Period', isFree: true },
        HUMANITIES: { subject: 'School Off / Dispersal & Waiting Period', isFree: true },
        COMMERCE: { subject: 'School Off / Dispersal & Waiting Period', isFree: true },
      },
    },
  ];
}

export function createDaySchedule(
  day: DayOfWeek,
  version: TimetableVersion | 'current' | 'old' = activeTimetableVersion
): Period[] {
  return normalizeTimetableVersion(version) === 'summer'
    ? createSummerDaySchedule(day)
    : createWinterDaySchedule(day);
}

export interface DayGroupColumn {
  heading: string;
  subheading: string;
  dayRange: DayOfWeek[];
  allocations: Record<StreamType, SubjectAllocation>;
  isConfigurableNotice?: string;
}

export interface DualColumnLectureDef {
  periodNumber: number;
  title: string;
  startTime: string;
  endTime: string;
  note?: string;
  column1: DayGroupColumn;
  column2: DayGroupColumn;
}

export function getWinterTimetable(): TimetableSchedule {
  const schedule: Partial<TimetableSchedule> = {};
  for (const day of DAYS_OF_WEEK) {
    schedule[day] = createWinterDaySchedule(day);
  }
  return schedule as TimetableSchedule;
}

export function getSummerTimetable(): TimetableSchedule {
  const schedule: Partial<TimetableSchedule> = {};
  for (const day of DAYS_OF_WEEK) {
    schedule[day] = createSummerDaySchedule(day);
  }
  return schedule as TimetableSchedule;
}

// Compatibility aliases mapped cleanly to Winter (default) & Summer timetables
export const getCurrentTimetable = getWinterTimetable;
export const getOldTimetable = getSummerTimetable;
export const createCurrentDaySchedule = createWinterDaySchedule;
export const createOldDaySchedule = createSummerDaySchedule;

export function getInitialTimetable(
  version: TimetableVersion | 'current' | 'old' = activeTimetableVersion
): TimetableSchedule {
  return normalizeTimetableVersion(version) === 'summer'
    ? getSummerTimetable()
    : getWinterTimetable();
}
