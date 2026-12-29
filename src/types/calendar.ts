import type { NoteColor } from './note.ts';

/** Local calendar date key formatted as `YYYY-MM-DD`. */
export type CalendarDateKey = string;

export type CalendarRepeat = 'none' | 'daily' | 'weekly' | 'monthly' | 'yearly';

export type CalendarNotifyBefore = 'none' | 'at-time' | '15m' | '1h' | '1d';

export type CalendarEntryKind = 'note' | 'reminder' | 'special';

export type CalendarSpecialOccasion = 'birthday' | 'anniversary' | 'milestone' | 'holiday' | 'other';

export type CalendarFilter = 'all' | 'note' | 'reminder' | 'special' | 'todo' | 'bill';

export type CalendarCategory = 'special' | 'reminder' | 'note' | 'todo' | 'bill' | 'debt';

/** Silent note pinned to a specific calendar date (no alarm or notification). */
export type CalendarNoteEntry = {
  id: string;
  kind: 'note';
  dateKey: CalendarDateKey;
  title: string;
  content: string;
  color: NoteColor;
  createdAt: string;
  updatedAt: string;
};

/** Time-based personal reminder with optional repeat rules (distinct from notes). */
export type CalendarReminderEntry = {
  id: string;
  kind: 'reminder';
  dateKey: CalendarDateKey;
  title: string;
  notes: string;
  /** 24-hour local time formatted as `HH:MM`. */
  time: string;
  repeat: CalendarRepeat;
  /** When to fire the local notification; absent defaults to `at-time`. */
  notifyBefore?: CalendarNotifyBefore;
  completed: boolean;
  /** Date keys marked done for repeating reminders. */
  completedDates?: CalendarDateKey[];
  createdAt: string;
  updatedAt: string;
};

/**
 * Universal special day entry (birthday, anniversary, milestone, holiday, or
 * custom occasion). Feb 29 yearly dates celebrate on Feb 28 in non-leap years.
 */
export type CalendarSpecialDayEntry = {
  id: string;
  kind: 'special';
  title: string;
  occasion: CalendarSpecialOccasion;
  /** 1-indexed month (1 = January, 12 = December). */
  month: number;
  /** 1-indexed day of month (1..31). */
  day: number;
  /** Specific year when `repeatYearly` is false. */
  year?: number | null;
  /** Optional origin or birth year for milestone/age labels. */
  startYear?: number | null;
  repeatYearly: boolean;
  /** Notify at 9:00 AM on the special day; absent defaults to true. */
  notifyOnDay?: boolean;
  /** Notify at 6:00 PM the evening before; absent defaults to true. */
  notifyDayBefore?: boolean;
  note: string;
  createdAt: string;
  updatedAt: string;
};

export type CalendarEntry = CalendarNoteEntry | CalendarReminderEntry | CalendarSpecialDayEntry;
