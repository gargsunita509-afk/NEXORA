import React from 'react';
import {
  TimetableVersion,
  getActiveTimetableVersion,
  getActiveTimetableMetadata,
  normalizeTimetableVersion,
} from '../data/initialTimetable';
import { StreamType } from '../types';

export interface PrintableTimetableProps {
  version?: TimetableVersion | 'current' | 'old';
}

export const PrintableTimetable: React.FC<PrintableTimetableProps> = ({ version }) => {
  const activeVersion: TimetableVersion = normalizeTimetableVersion(
    version || getActiveTimetableVersion()
  );
  const isSummer = activeVersion === 'summer';
  const meta = getActiveTimetableMetadata(activeVersion);

  const printDate = new Date().toLocaleDateString('en-IN', {
    weekday: 'short',
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });

  const streams: { id: StreamType; name: string }[] = [
    { id: 'PCM', name: 'PCM (Science)' },
    { id: 'PCB', name: 'PCB (Medical)' },
    { id: 'COMMERCE', name: 'Commerce' },
    { id: 'HUMANITIES', name: 'Humanities (Arts)' },
  ];

  return (
    <div
      id="nexora-printable-timetable"
      className="hidden print:block text-slate-900 bg-white font-sans text-xs w-full max-w-full m-0 p-0"
    >
      {/* Official Master Header */}
      <div className="border-b-2 border-slate-900 pb-1 mb-1.5">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-lg font-bold tracking-tight text-slate-900 font-hud uppercase">
              THE ABHINAV SCHOOL — CLASS 11TH OFFICIAL TIMETABLE
            </h1>
            <div className="flex items-center gap-2.5 text-[10.5px] font-semibold text-slate-700 mt-0.5">
              <span>
                Class In-Charge: <strong>{meta.inCharge}</strong>
              </span>
              <span>•</span>
              <span>
                Academic Session: <strong>2026–2027</strong>
              </span>
              <span>•</span>
              <span>
                School Hours: <strong>{meta.hoursLabel}</strong>
              </span>
              <span>•</span>
              <span>
                Schedule: <strong>Monday to Saturday</strong>
              </span>
            </div>
          </div>
          <div className="text-right text-[10px] text-slate-600">
            <span className="font-bold text-slate-800">{meta.label}</span>
            <div>Printed: {printDate}</div>
          </div>
        </div>
      </div>

      {/* Master Weekly Matrix Table */}
      <table className="w-full border-collapse border border-slate-800 text-[10px] leading-tight">
        <thead>
          <tr className="bg-slate-200 border-b border-slate-800 text-slate-900 font-bold uppercase">
            <th className="py-1 px-2 border-r border-slate-800 w-[17%] text-left">
              Lecture &amp; Timing
            </th>
            {streams.map((s) => (
              <th
                key={s.id}
                className="py-1 px-2 border-r last:border-r-0 border-slate-800 text-center w-[20.75%]"
              >
                {s.name}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {!isSummer ? (
            <>
              {/* WINTER: SCHOOL ENTRY TIME — 8:00 AM – 8:20 AM */}
              <tr className="border-b border-slate-700">
                <td className="py-1 px-2 border-r border-slate-800 font-bold bg-slate-100">
                  <div>School Entry Time</div>
                  <div className="text-[9.5px] text-slate-600 font-mono">8:00 AM – 8:20 AM</div>
                </td>
                <td colSpan={4} className="py-1 px-2 text-center bg-slate-50 font-semibold text-slate-800">
                  Campus Gates Open, Student Entry, Arrival Verification &amp; Settling In (All Streams)
                </td>
              </tr>

              {/* WINTER: ZERO LECTURE — 8:20 AM – 8:30 AM */}
              <tr className="border-b border-slate-700">
                <td className="py-1 px-2 border-r border-slate-800 font-bold bg-slate-100">
                  <div>Zero Lecture</div>
                  <div className="text-[9.5px] text-slate-600 font-mono">8:20 AM – 8:30 AM</div>
                </td>
                <td colSpan={4} className="py-1 px-2 text-center bg-slate-50 font-semibold text-slate-800">
                  Class Meeting, Attendance &amp; Morning Announcements — {meta.inCharge} (All Streams)
                </td>
              </tr>

              {/* WINTER: MORNING PRAYER — 8:30 AM – 9:00 AM */}
              <tr className="border-b border-slate-700">
                <td className="py-1 px-2 border-r border-slate-800 font-bold bg-slate-100">
                  <div>Morning Prayer</div>
                  <div className="text-[9.5px] text-slate-600 font-mono">8:30 AM – 9:00 AM</div>
                </td>
                <td colSpan={4} className="py-1 px-2 text-center bg-slate-50 font-semibold text-slate-800">
                  Morning Assembly, School Prayer, Pledge, Thought for the Day &amp; National Anthem (All Streams)
                </td>
              </tr>

              {/* WINTER: FIRST LECTURE — 9:00 AM – 9:40 AM */}
              <tr className="border-b border-slate-700">
                <td className="py-1 px-2 border-r border-slate-800 font-bold bg-slate-100">
                  <div>First Lecture</div>
                  <div className="text-[9.5px] text-slate-600 font-mono">9:00 AM – 9:40 AM</div>
                </td>
                <td className="py-1 px-2 border-r border-slate-800 text-center">
                  <div className="font-bold text-slate-900">Physics</div>
                  <div className="text-[9.5px] text-slate-600">Teacher: Diksha Mam</div>
                </td>
                <td className="py-1 px-2 border-r border-slate-800 text-center">
                  <div className="font-bold text-slate-900">Physics</div>
                  <div className="text-[9.5px] text-slate-600">Teacher: Diksha Mam</div>
                </td>
                <td className="py-1 px-2 border-r border-slate-800 text-center">
                  <div className="font-bold text-slate-900">Business Studies</div>
                  <div className="text-[9.5px] text-slate-600">Teacher: Parul Mam</div>
                </td>
                <td className="py-1 px-2 border-slate-800 text-center bg-slate-50">
                  <div className="font-bold text-slate-700">Free</div>
                </td>
              </tr>

              {/* WINTER: SECOND LECTURE — 9:40 AM – 10:20 AM */}
              <tr className="border-b border-slate-700">
                <td className="py-1 px-2 border-r border-slate-800 font-bold bg-slate-100">
                  <div>Second Lecture</div>
                  <div className="text-[9.5px] text-slate-600 font-mono">9:40 AM – 10:20 AM</div>
                </td>
                {streams.map((s) => (
                  <td key={s.id} className="py-1 px-2 border-r last:border-r-0 border-slate-800 text-center">
                    <div className="font-bold text-slate-900">English</div>
                    <div className="text-[9.5px] text-slate-600">Teacher: Nancy Mam</div>
                  </td>
                ))}
              </tr>

              {/* WINTER: FRUIT BREAK — 10:20 AM – 10:30 AM */}
              <tr className="border-b border-slate-700 bg-amber-50/80">
                <td className="py-0.5 px-2 border-r border-slate-800 font-bold text-slate-800">
                  <span className="text-[9.5px] font-mono">10:20 AM – 10:30 AM</span>
                </td>
                <td colSpan={4} className="py-0.5 px-2 text-center font-bold text-slate-800 uppercase tracking-wider text-[10px]">
                  — Fruit Break (Nutrition &amp; Classroom Relaxation) —
                </td>
              </tr>

              {/* WINTER: THIRD LECTURE — 10:30 AM – 11:10 AM */}
              <tr className="border-b border-slate-700">
                <td className="py-1 px-2 border-r border-slate-800 font-bold bg-slate-100">
                  <div>Third Lecture</div>
                  <div className="text-[9.5px] text-slate-600 font-mono">10:30 AM – 11:10 AM</div>
                </td>
                <td className="py-1 px-2 border-r border-slate-800 text-center">
                  <div className="font-bold text-slate-900">Chemistry</div>
                </td>
                <td className="py-1 px-2 border-r border-slate-800 text-center">
                  <div className="font-bold text-slate-900">Chemistry</div>
                </td>
                <td className="py-1 px-2 border-r border-slate-800 text-center">
                  <div className="font-bold text-slate-900">Accountancy</div>
                  <div className="text-[9.5px] text-slate-600">Teacher: Alka Mam</div>
                </td>
                <td className="py-1 px-2 border-slate-800 text-center">
                  <div className="font-bold text-slate-900">Political Science (Mon–Wed) / History (Thu–Sat)</div>
                  <div className="text-[9.5px] text-slate-600">Teacher: Ritu Mam</div>
                </td>
              </tr>

              {/* WINTER: FOURTH LECTURE — 11:10 AM – 11:50 AM */}
              <tr className="border-b border-slate-700">
                <td className="py-1 px-2 border-r border-slate-800 font-bold bg-slate-100">
                  <div>Fourth Lecture</div>
                  <div className="text-[9.5px] text-slate-600 font-mono">11:10 AM – 11:50 AM</div>
                </td>
                <td className="py-1 px-2 border-r border-slate-800 text-center">
                  <div className="font-bold text-slate-900">Mathematics</div>
                  <div className="text-[9.5px] text-slate-600">Teacher: Anita Mam</div>
                </td>
                <td className="py-1 px-2 border-r border-slate-800 text-center">
                  <div className="font-bold text-slate-900">Biology</div>
                  <div className="text-[9.5px] text-slate-600">Teacher: Shalini Mam</div>
                </td>
                <td className="py-1 px-2 border-r border-slate-800 text-center bg-slate-50">
                  <div className="font-bold text-slate-700">Free</div>
                </td>
                <td className="py-1 px-2 border-slate-800 text-center bg-slate-50">
                  <div className="font-bold text-slate-700">Free</div>
                </td>
              </tr>

              {/* WINTER: LUNCH BREAK — 11:50 AM – 12:15 PM */}
              <tr className="border-b border-slate-700 bg-amber-50/80">
                <td className="py-0.5 px-2 border-r border-slate-800 font-bold text-slate-800">
                  <span className="text-[9.5px] font-mono">11:50 AM – 12:15 PM</span>
                </td>
                <td colSpan={4} className="py-0.5 px-2 text-center font-bold text-slate-800 uppercase tracking-wider text-[10px]">
                  — Lunch Break (Cafeteria &amp; Recess) —
                </td>
              </tr>

              {/* WINTER: FIFTH LECTURE — 12:15 PM – 12:55 PM */}
              <tr className="border-b border-slate-700">
                <td className="py-1 px-2 border-r border-slate-800 font-bold bg-slate-100">
                  <div>Fifth Lecture</div>
                  <div className="text-[9.5px] text-slate-600 font-mono">12:15 PM – 12:55 PM</div>
                </td>
                <td className="py-1 px-2 border-r border-slate-800 text-center bg-slate-50">
                  <div className="font-bold text-slate-700">Free</div>
                </td>
                <td className="py-1 px-2 border-r border-slate-800 text-center bg-slate-50">
                  <div className="font-bold text-slate-700">Free</div>
                </td>
                <td className="py-1 px-2 border-r border-slate-800 text-center">
                  <div className="font-bold text-slate-900">Economics</div>
                  <div className="text-[9.5px] text-slate-600">Teacher: Alka Mam</div>
                </td>
                <td className="py-1 px-2 border-slate-800 text-center">
                  <div className="font-bold text-slate-900">Economics</div>
                  <div className="text-[9.5px] text-slate-600">Teacher: Alka Mam</div>
                </td>
              </tr>

              {/* WINTER: SIXTH LECTURE — 12:55 PM – 1:35 PM */}
              <tr className="border-b border-slate-700">
                <td className="py-1 px-2 border-r border-slate-800 font-bold bg-slate-100">
                  <div>Sixth Lecture</div>
                  <div className="text-[9.5px] text-slate-600 font-mono">12:55 PM – 1:35 PM</div>
                </td>
                {streams.map((s) => (
                  <td key={s.id} className="py-1 px-2 border-r last:border-r-0 border-slate-800 text-center">
                    <div className="font-bold text-slate-900">Physical Education (Mon–Wed) / Fine Arts (Thu–Sat)</div>
                    <div className="text-[8.5px] text-slate-600">Supports individual AI option</div>
                  </td>
                ))}
              </tr>
            </>
          ) : (
            <>
              {/* SUMMER: SCHOOL ENTRY TIME — 7:30 AM – 8:00 AM */}
              <tr className="border-b border-slate-700">
                <td className="py-1 px-2 border-r border-slate-800 font-bold bg-slate-100">
                  <div>School Entry Time</div>
                  <div className="text-[9.5px] text-slate-600 font-mono">7:30 AM – 8:00 AM</div>
                </td>
                <td colSpan={4} className="py-1 px-2 text-center bg-slate-50 font-semibold text-slate-800">
                  Campus Gates Open, Student Entry, Arrival Verification &amp; Settling In (All Streams)
                </td>
              </tr>

              {/* SUMMER: MORNING PRAYER — 8:00 AM – 8:20 AM */}
              <tr className="border-b border-slate-700">
                <td className="py-1 px-2 border-r border-slate-800 font-bold bg-slate-100">
                  <div>Morning Prayer</div>
                  <div className="text-[9.5px] text-slate-600 font-mono">8:00 AM – 8:20 AM</div>
                </td>
                <td colSpan={4} className="py-1 px-2 text-center bg-slate-50 font-semibold text-slate-800">
                  Morning Assembly, School Prayer, Pledge, Thought for the Day &amp; National Anthem (All Streams)
                </td>
              </tr>

              {/* SUMMER: ZERO LECTURE — 8:20 AM – 8:30 AM */}
              <tr className="border-b border-slate-700">
                <td className="py-1 px-2 border-r border-slate-800 font-bold bg-slate-100">
                  <div>Zero Lecture</div>
                  <div className="text-[9.5px] text-slate-600 font-mono">8:20 AM – 8:30 AM</div>
                </td>
                <td colSpan={4} className="py-1 px-2 text-center bg-slate-50 font-semibold text-slate-800">
                  Class Meeting, Attendance &amp; Morning Announcements — {meta.inCharge} (All Streams)
                </td>
              </tr>

              {/* SUMMER: FIRST LECTURE */}
              <tr className="border-b border-slate-700">
                <td className="py-1 px-2 border-r border-slate-800 font-bold bg-slate-100">
                  <div>First Lecture</div>
                  <div className="text-[9.5px] text-slate-600 font-mono">8:30 AM – 9:10 AM</div>
                </td>
                <td className="py-1 px-2 border-r border-slate-800 text-center">
                  <div className="font-bold text-slate-900">Physics</div>
                  <div className="text-[9.5px] text-slate-600">Teacher: Diksha Mam</div>
                </td>
                <td className="py-1 px-2 border-r border-slate-800 text-center">
                  <div className="font-bold text-slate-900">Physics</div>
                  <div className="text-[9.5px] text-slate-600">Teacher: Diksha Mam</div>
                </td>
                <td className="py-1 px-2 border-r border-slate-800 text-center">
                  <div className="font-bold text-slate-900">Business Studies</div>
                  <div className="text-[9.5px] text-slate-600">Teacher: Parul Mam</div>
                </td>
                <td className="py-1 px-2 border-slate-800 text-center bg-slate-50">
                  <div className="font-bold text-slate-700">Free</div>
                </td>
              </tr>

              {/* SUMMER: SECOND LECTURE */}
              <tr className="border-b border-slate-700">
                <td className="py-1 px-2 border-r border-slate-800 font-bold bg-slate-100">
                  <div>Second Lecture</div>
                  <div className="text-[9.5px] text-slate-600 font-mono">9:10 AM – 9:50 AM</div>
                </td>
                {streams.map((s) => (
                  <td key={s.id} className="py-1 px-2 border-r last:border-r-0 border-slate-800 text-center">
                    <div className="font-bold text-slate-900">English</div>
                    <div className="text-[9.5px] text-slate-600">Teacher: Nancy Mam</div>
                  </td>
                ))}
              </tr>

              {/* FRUIT BREAK */}
              <tr className="border-b border-slate-700 bg-amber-50/80">
                <td className="py-0.5 px-2 border-r border-slate-800 font-bold text-slate-800">
                  <span className="text-[9.5px] font-mono">9:50 AM – 10:00 AM</span>
                </td>
                <td colSpan={4} className="py-0.5 px-2 text-center font-bold text-slate-800 uppercase tracking-wider text-[10px]">
                  — Fruit Break (Nutrition &amp; Classroom Relaxation) —
                </td>
              </tr>

              {/* SUMMER: THIRD LECTURE (Chemistry teacher blank) */}
              <tr className="border-b border-slate-700">
                <td className="py-1 px-2 border-r border-slate-800 font-bold bg-slate-100">
                  <div>Third Lecture</div>
                  <div className="text-[9.5px] text-slate-600 font-mono">10:00 AM – 10:40 AM</div>
                </td>
                <td className="py-1 px-2 border-r border-slate-800 text-center">
                  <div className="font-bold text-slate-900">Chemistry</div>
                </td>
                <td className="py-1 px-2 border-r border-slate-800 text-center">
                  <div className="font-bold text-slate-900">Chemistry</div>
                </td>
                <td className="py-1 px-2 border-r border-slate-800 text-center">
                  <div className="font-bold text-slate-900">Accountancy</div>
                  <div className="text-[9.5px] text-slate-600">Teacher: Alka Mam</div>
                </td>
                <td className="py-1 px-2 border-slate-800 text-center">
                  <div className="font-bold text-slate-900">Political Science (Mon–Wed) / History (Thu–Sat)</div>
                  <div className="text-[9.5px] text-slate-600">Teacher: Ritu Mam</div>
                </td>
              </tr>

              {/* SUMMER: FOURTH LECTURE */}
              <tr className="border-b border-slate-700">
                <td className="py-1 px-2 border-r border-slate-800 font-bold bg-slate-100">
                  <div>Fourth Lecture</div>
                  <div className="text-[9.5px] text-slate-600 font-mono">10:40 AM – 11:20 AM</div>
                </td>
                <td className="py-1 px-2 border-r border-slate-800 text-center">
                  <div className="font-bold text-slate-900">Mathematics</div>
                  <div className="text-[9.5px] text-slate-600">Teacher: Anita Mam</div>
                </td>
                <td className="py-1 px-2 border-r border-slate-800 text-center">
                  <div className="font-bold text-slate-900">Biology</div>
                  <div className="text-[9.5px] text-slate-600">Teacher: Shalini Mam</div>
                </td>
                <td className="py-1 px-2 border-r border-slate-800 text-center bg-slate-50">
                  <div className="font-bold text-slate-700">Free</div>
                </td>
                <td className="py-1 px-2 border-slate-800 text-center bg-slate-50">
                  <div className="font-bold text-slate-700">Free</div>
                </td>
              </tr>

              {/* LUNCH BREAK */}
              <tr className="border-b border-slate-700 bg-amber-50/80">
                <td className="py-0.5 px-2 border-r border-slate-800 font-bold text-slate-800">
                  <span className="text-[9.5px] font-mono">11:20 AM – 11:45 AM</span>
                </td>
                <td colSpan={4} className="py-0.5 px-2 text-center font-bold text-slate-800 uppercase tracking-wider text-[10px]">
                  — Lunch Break (Cafeteria &amp; Recess) —
                </td>
              </tr>

              {/* SUMMER: FIFTH LECTURE */}
              <tr className="border-b border-slate-700">
                <td className="py-1 px-2 border-r border-slate-800 font-bold bg-slate-100">
                  <div>Fifth Lecture</div>
                  <div className="text-[9.5px] text-slate-600 font-mono">11:45 AM – 12:25 PM</div>
                </td>
                <td className="py-1 px-2 border-r border-slate-800 text-center">
                  <div className="font-bold text-slate-900">Physics (Mon–Wed) / Chemistry (Thu–Sat)</div>
                </td>
                <td className="py-1 px-2 border-r border-slate-800 text-center">
                  <div className="font-bold text-slate-900">Physics (Mon–Wed) / Chemistry (Thu–Sat)</div>
                </td>
                <td className="py-1 px-2 border-r border-slate-800 text-center">
                  <div className="font-bold text-slate-900">Economics</div>
                  <div className="text-[9.5px] text-slate-600">Teacher: Alka Mam</div>
                </td>
                <td className="py-1 px-2 border-slate-800 text-center">
                  <div className="font-bold text-slate-900">Economics</div>
                  <div className="text-[9.5px] text-slate-600">Teacher: Alka Mam</div>
                </td>
              </tr>

              {/* SUMMER: SIXTH LECTURE */}
              <tr className="border-b border-slate-700">
                <td className="py-1 px-2 border-r border-slate-800 font-bold bg-slate-100">
                  <div>Sixth Lecture</div>
                  <div className="text-[9.5px] text-slate-600 font-mono">12:25 PM – 1:05 PM</div>
                </td>
                {streams.map((s) => (
                  <td key={s.id} className="py-1 px-2 border-r last:border-r-0 border-slate-800 text-center">
                    <div className="font-bold text-slate-900">Physical Education (Mon–Wed) / Fine Arts (Thu–Sat)</div>
                  </td>
                ))}
              </tr>
            </>
          )}

          {/* AFTER-SCHOOL WAITING PERIOD */}
          <tr className="bg-slate-100/90 font-semibold text-slate-900">
            <td className="py-1 px-2 border-r border-slate-800 font-bold bg-slate-200">
              <div className="text-[10px] font-bold">School Off / Dispersal</div>
              <div className="text-[9.5px] text-slate-700 font-mono">{meta.waitingLabel}</div>
            </td>
            <td colSpan={4} className="py-1 px-2.5 border-slate-800 text-left">
              <div className="flex items-center justify-between mb-0.5">
                <span className="font-bold text-slate-900 text-[11px]">
                  School Off / Dispersal &amp; Waiting Period
                </span>
                <span className="px-1.5 py-0.5 rounded border border-slate-400 bg-white text-[9px] font-bold uppercase">
                  Status: All regular classes finished at {meta.classesEndLabel}
                </span>
              </div>
              <p className="text-[9.5px] text-slate-700 font-normal">
                Students are free from classes and may wait for their siblings, school bus/van, or parents until departure (Waiting window ends at {isSummer ? '2:00 PM' : '2:30 PM'}; not a lecture).
              </p>
            </td>
          </tr>
        </tbody>
      </table>

      {/* Institutional Info Footer */}
      <div className="mt-1.5 pt-1 border-t border-slate-400 flex items-center justify-between text-[9.5px] text-slate-600">
        <div>
          <span className="font-bold text-slate-800">THE ABHINAV SCHOOL</span>
          <span className="mx-1.5">•</span>
          <span>NEXORA Class 11 Command Center</span>
          <span className="mx-1.5">•</span>
          <span>Official Institutional Matrix (Permanently Read-Only)</span>
        </div>
        <div>
          <span>Class 11th ({isSummer ? 'Summer Timetable' : 'Winter Timetable'})</span>
        </div>
      </div>

      {/* Timetable Disclaimer Note */}
      <div className="mt-1 text-center text-[9px] text-slate-600 font-sans leading-tight bg-transparent border-0 p-0">
        Note: This timetable is for regular school days. In case of any school function, special event, or other activities, the timetable may vary for that day or for a few days.
      </div>
    </div>
  );
};
