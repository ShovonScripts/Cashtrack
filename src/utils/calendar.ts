/**
 * Pure calendar date, recurrence, special-day and month-marker rules.
 * Kept free of React Native and `@/` imports so it runs under the Node test runner.
 */
import type {
  CalendarCategory,
  CalendarDateKey,
  CalendarEntry,
  CalendarEntryKind,
  CalendarFilter,
  CalendarNotifyBefore,
  CalendarReminderEntry,
  CalendarRepeat,
  CalendarSpecialDayEntry,
  CalendarSpecialOccasion,
} from '../types/calendar.ts';
import type { NoteColor } from '../types/note.ts';

const DATE_KEY_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;
const TIME_24_PATTERN = /^([01]\d|2[0-3]):([0-5]\d)$/;

const WEEKDAYS_SUNDAY = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;
const WEEKDAYS_MONDAY = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const;

export const CALENDAR_CATEGORY_ORDER: readonly CalendarCategory[] = [
  'special',
  'reminder',
  'todo',
  'note',
  'bill',
  'debt',
];

const SPECIAL_OCCASIONS = new Set<CalendarSpecialOccasion>([
  'birthday',
  'anniversary',
  'milestone',
  'holiday',
  'other',
]);

const NOTE_COLORS = new Set<NoteColor>(['default', 'red', 'blue', 'green', 'yellow', 'purple']);
const CALENDAR_REPEATS = new Set<CalendarRepeat>(['none', 'daily', 'weekly', 'monthly', 'yearly']);
const CALENDAR_NOTIFY_BEFORE = new Set<CalendarNotifyBefore>(['none', 'at-time', '15m', '1h', '1d']);

let calendarIdCounter = 0;

function pad2(value: number): string {
  return String(value).padStart(2, '0');
}

export function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

/** Number of days in a 0-indexed month (`0` = Jan, `11` = Dec). */
export function daysInMonth(year: number, month0: number): number {
  return new Date(year, month0 + 1, 0).getDate();
}

/** Formats a Date into a local `YYYY-MM-DD` key. */
export function toDateKey(date: Date): CalendarDateKey {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

/** Parses a `YYYY-MM-DD` key into local noon Date, or null if invalid. */
export function parseDateKey(key: string): Date | null {
  const match = DATE_KEY_PATTERN.exec(key.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month1 = Number(match[2]);
  const day = Number(match[3]);
  if (month1 < 1 || month1 > 12 || day < 1 || day > 31) return null;
  const parsed = new Date(year, month1 - 1, day, 12, 0, 0, 0);
  if (
    parsed.getFullYear() !== year
    || parsed.getMonth() !== month1 - 1
    || parsed.getDate() !== day
  ) {
    return null;
  }
  return parsed;
}

export function isValidTime24(value: string): boolean {
  return TIME_24_PATTERN.test(value.trim());
}

/** Formats a valid 24-hour `HH:MM` string as `h:mm AM/PM`. */
export function formatTime12(time24: string): string {
  const match = TIME_24_PATTERN.exec(time24.trim());
  if (!match) return time24;
  const hours24 = Number(match[1]);
  const minutes = match[2];
  const period = hours24 >= 12 ? 'PM' : 'AM';
  const hours12 = hours24 % 12 === 0 ? 12 : hours24 % 12;
  return `${hours12}:${minutes} ${period}`;
}

export function createCalendarEntryId(
  kind: CalendarEntryKind,
  now: number = Date.now(),
  random: () => number = Math.random,
): string {
  calendarIdCounter += 1;
  return `cal-${kind}-${now}-${calendarIdCounter}-${random().toString(36).slice(2, 6)}`;
}

/**
 * Normalizes a stored record into a `CalendarEntry`. Legacy `kind: 'birthday'`
 * rows are transparently upgraded to `kind: 'special'` with `occasion: 'birthday'`.
 */
export function normalizeCalendarEntry(raw: unknown): CalendarEntry | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const row = raw as Record<string, unknown>;
  if (typeof row.id !== 'string' || !row.id) return null;

  if (row.kind === 'birthday') {
    const personName = typeof row.personName === 'string' ? row.personName.trim() : '';
    const month = typeof row.month === 'number' ? row.month : NaN;
    const day = typeof row.day === 'number' ? row.day : NaN;
    if (!personName || !Number.isInteger(month) || month < 1 || month > 12 || !Number.isInteger(day) || day < 1 || day > 31) {
      return null;
    }
    const birthYear = typeof row.birthYear === 'number' && Number.isInteger(row.birthYear) ? row.birthYear : null;
    const nowIso = new Date().toISOString();
    return {
      id: row.id,
      kind: 'special',
      title: personName,
      occasion: 'birthday',
      month,
      day,
      year: null,
      startYear: birthYear,
      repeatYearly: true,
      notifyOnDay: true,
      notifyDayBefore: true,
      note: typeof row.note === 'string' ? row.note : '',
      createdAt: typeof row.createdAt === 'string' ? row.createdAt : nowIso,
      updatedAt: typeof row.updatedAt === 'string' ? row.updatedAt : nowIso,
    };
  }

  if (row.kind === 'special') {
    const title = typeof row.title === 'string' ? row.title.trim() : '';
    const month = typeof row.month === 'number' ? row.month : NaN;
    const day = typeof row.day === 'number' ? row.day : NaN;
    if (!title || !Number.isInteger(month) || month < 1 || month > 12 || !Number.isInteger(day) || day < 1 || day > 31) {
      return null;
    }
    const occasion: CalendarSpecialOccasion =
      typeof row.occasion === 'string' && SPECIAL_OCCASIONS.has(row.occasion as CalendarSpecialOccasion)
        ? (row.occasion as CalendarSpecialOccasion)
        : 'other';
    const year = typeof row.year === 'number' && Number.isInteger(row.year) ? row.year : null;
    const startYear = typeof row.startYear === 'number' && Number.isInteger(row.startYear) ? row.startYear : null;
    const nowIso = new Date().toISOString();
    return {
      id: row.id,
      kind: 'special',
      title,
      occasion,
      month,
      day,
      year,
      startYear,
      repeatYearly: typeof row.repeatYearly === 'boolean' ? row.repeatYearly : true,
      ...(typeof row.notifyOnDay === 'boolean' ? { notifyOnDay: row.notifyOnDay } : {}),
      ...(typeof row.notifyDayBefore === 'boolean' ? { notifyDayBefore: row.notifyDayBefore } : {}),
      note: typeof row.note === 'string' ? row.note : '',
      createdAt: typeof row.createdAt === 'string' ? row.createdAt : nowIso,
      updatedAt: typeof row.updatedAt === 'string' ? row.updatedAt : nowIso,
    };
  }

  if (row.kind === 'note') {
    const parsedDate = typeof row.dateKey === 'string' ? parseDateKey(row.dateKey) : null;
    if (!parsedDate) return null;
    if (typeof row.title !== 'string' && typeof row.content !== 'string') return null;
    const nowIso = new Date().toISOString();
    const color: NoteColor =
      typeof row.color === 'string' && NOTE_COLORS.has(row.color as NoteColor)
        ? (row.color as NoteColor)
        : 'default';
    return {
      id: row.id,
      kind: 'note',
      dateKey: toDateKey(parsedDate),
      title: typeof row.title === 'string' ? row.title : '',
      content: typeof row.content === 'string' ? row.content : '',
      color,
      createdAt: typeof row.createdAt === 'string' ? row.createdAt : nowIso,
      updatedAt: typeof row.updatedAt === 'string' ? row.updatedAt : nowIso,
    };
  }

  if (row.kind === 'reminder') {
    const parsedDate = typeof row.dateKey === 'string' ? parseDateKey(row.dateKey) : null;
    const title = typeof row.title === 'string' ? row.title.trim() : '';
    const rawTime = typeof row.time === 'string' ? row.time.trim() : '';
    if (!parsedDate || !title || !isValidTime24(rawTime)) return null;
    const nowIso = new Date().toISOString();
    const repeat: CalendarRepeat =
      typeof row.repeat === 'string' && CALENDAR_REPEATS.has(row.repeat as CalendarRepeat)
        ? (row.repeat as CalendarRepeat)
        : 'none';
    const notifyBefore =
      typeof row.notifyBefore === 'string' && CALENDAR_NOTIFY_BEFORE.has(row.notifyBefore as CalendarNotifyBefore)
        ? (row.notifyBefore as CalendarNotifyBefore)
        : undefined;
    const completedDates = Array.isArray(row.completedDates)
      ? [
          ...new Set(
            row.completedDates
              .map((item) => (typeof item === 'string' ? parseDateKey(item) : null))
              .filter((d): d is Date => d !== null)
              .map((d) => toDateKey(d)),
          ),
        ]
      : undefined;
    return {
      id: row.id,
      kind: 'reminder',
      dateKey: toDateKey(parsedDate),
      title,
      notes: typeof row.notes === 'string' ? row.notes : '',
      time: rawTime,
      repeat,
      ...(notifyBefore !== undefined ? { notifyBefore } : {}),
      completed: typeof row.completed === 'boolean' ? row.completed : false,
      ...(completedDates !== undefined ? { completedDates } : {}),
      createdAt: typeof row.createdAt === 'string' ? row.createdAt : nowIso,
      updatedAt: typeof row.updatedAt === 'string' ? row.updatedAt : nowIso,
    };
  }

  return null;
}

/** True when a special day falls on `(year, month1, day)`. Feb 29 maps to Feb 28 in non-leap years. */
export function specialDayOccursOnDate(
  entry: CalendarSpecialDayEntry,
  year: number,
  month1: number,
  day: number,
): boolean {
  if (!entry.repeatYearly) {
    return entry.year === year && entry.month === month1 && entry.day === day;
  }
  if (entry.month === 2 && entry.day === 29 && !isLeapYear(year)) {
    return month1 === 2 && day === 28;
  }
  return entry.month === month1 && entry.day === day;
}

/** Returns years elapsed since `startYear` in `year`, or null when unset/future. */
export function getSpecialDayYears(entry: CalendarSpecialDayEntry, year: number): number | null {
  const startYear = entry.startYear;
  if (typeof startYear !== 'number' || !Number.isInteger(startYear) || startYear <= 0 || startYear > year) {
    return null;
  }
  return year - startYear;
}

export function formatOrdinal(n: number): string {
  const mod100 = n % 100;
  if (mod100 >= 11 && mod100 <= 13) return `${n}th`;
  switch (n % 10) {
    case 1:
      return `${n}st`;
    case 2:
      return `${n}nd`;
    case 3:
      return `${n}rd`;
    default:
      return `${n}th`;
  }
}

export function formatSpecialDayMilestone(
  occasion: CalendarSpecialOccasion,
  years: number | null,
): string | null {
  if (years === null || years <= 0) return null;
  if (occasion === 'birthday') return `Turns ${years}`;
  if (occasion === 'anniversary') return `${formatOrdinal(years)} anniversary`;
  return `${years} ${years === 1 ? 'year' : 'years'}`;
}

/** True when a personal reminder occurs on `dateKey`. */
export function reminderOccursOnDate(entry: CalendarReminderEntry, dateKey: CalendarDateKey): boolean {
  if (dateKey < entry.dateKey) return false;
  if (entry.repeat === 'none') return dateKey === entry.dateKey;
  if (entry.repeat === 'daily') return true;

  const start = parseDateKey(entry.dateKey);
  const target = parseDateKey(dateKey);
  if (!start || !target) return false;

  if (entry.repeat === 'weekly') {
    return start.getDay() === target.getDay();
  }

  const targetYear = target.getFullYear();
  const targetMonth0 = target.getMonth();
  const targetDay = target.getDate();
  const clampedDay = Math.min(start.getDate(), daysInMonth(targetYear, targetMonth0));

  if (entry.repeat === 'monthly') {
    return targetDay === clampedDay;
  }

  // yearly
  return targetMonth0 === start.getMonth() && targetDay === clampedDay;
}

export function isReminderCompletedOn(entry: CalendarReminderEntry, dateKey: CalendarDateKey): boolean {
  if (entry.repeat === 'none') return entry.completed;
  return (entry.completedDates ?? []).includes(dateKey);
}

export function toggleReminderCompletion(
  entry: CalendarReminderEntry,
  dateKey: CalendarDateKey,
  nowIso: string = new Date().toISOString(),
): CalendarReminderEntry {
  if (entry.repeat === 'none') {
    return { ...entry, completed: !entry.completed, updatedAt: nowIso };
  }
  const existing = entry.completedDates ?? [];
  const nextDates = existing.includes(dateKey)
    ? existing.filter((d) => d !== dateKey)
    : [...existing, dateKey].sort();
  return { ...entry, completedDates: nextDates, updatedAt: nowIso };
}

export function getWeekdayLabels(firstDayOfWeek: 'sunday' | 'monday'): readonly string[] {
  return firstDayOfWeek === 'monday' ? WEEKDAYS_MONDAY : WEEKDAYS_SUNDAY;
}

/** Builds a flat 7-column month grid with leading `null` padding cells. */
export function buildMonthGrid(
  year: number,
  month0: number,
  firstDayOfWeek: 'sunday' | 'monday',
): (number | null)[] {
  const firstDow = new Date(year, month0, 1).getDay();
  const leading = firstDayOfWeek === 'monday' ? (firstDow + 6) % 7 : firstDow;
  const totalDays = daysInMonth(year, month0);
  const cells: (number | null)[] = Array.from({ length: leading }, () => null);
  for (let day = 1; day <= totalDays; day += 1) {
    cells.push(day);
  }
  return cells;
}

/** Builds exact 7-cell week rows so every column aligns dead-center on all platforms. */
export function buildMonthWeeks(
  year: number,
  month0: number,
  firstDayOfWeek: 'sunday' | 'monday',
): (number | null)[][] {
  const cells = buildMonthGrid(year, month0, firstDayOfWeek);
  const remainder = cells.length % 7;
  if (remainder !== 0) {
    for (let i = 0; i < 7 - remainder; i += 1) {
      cells.push(null);
    }
  }
  const weeks: (number | null)[][] = [];
  for (let i = 0; i < cells.length; i += 7) {
    weeks.push(cells.slice(i, i + 7));
  }
  return weeks;
}

/**
 * Parses either a `YYYY-MM-DD` date key (as local noon) or an ISO timestamp
 * into a local `Date`, returning `null` if invalid.
 */
export function parseLocalDueDate(raw?: string | null): Date | null {
  if (!raw) return null;
  const direct = parseDateKey(raw);
  if (direct) return direct;
  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed;
}

/** Resolves an arbitrary stored date string (`YYYY-MM-DD` or ISO timestamp) to a local date key. */
export function normalizeToDateKey(raw?: string | null): CalendarDateKey | null {
  const parsed = parseLocalDueDate(raw);
  return parsed ? toDateKey(parsed) : null;
}

export type DayMarker = {
  categories: CalendarCategory[];
  hasOverdue: boolean;
  count: number;
};

type TodoMarkerInput = { dueDate?: string; completed?: boolean };
type BillMarkerInput = { dueDate: string; derivedStatus?: string };
type DebtMarkerInput = { dueDate?: string | null; status: string };

export function filterAllowsCategory(filter: CalendarFilter, category: CalendarCategory): boolean {
  if (filter === 'all') return true;
  if (filter === 'bill') return category === 'bill' || category === 'debt';
  return filter === category;
}

/** Computes color-coded markers for every day in `(year, month0)` that has activity. */
export function getMonthDayMarkers(params: {
  year: number;
  month0: number;
  entries: readonly CalendarEntry[];
  todos?: readonly TodoMarkerInput[];
  bills?: readonly BillMarkerInput[];
  debts?: readonly DebtMarkerInput[];
  filter?: CalendarFilter;
}): Map<number, DayMarker> {
  const {
    year,
    month0,
    entries,
    todos = [],
    bills = [],
    debts = [],
    filter = 'all',
  } = params;
  const totalDays = daysInMonth(year, month0);
  const monthPrefix = `${year}-${pad2(month0 + 1)}-`;
  const month1 = month0 + 1;

  const buckets = new Map<number, { cats: Set<CalendarCategory>; hasOverdue: boolean; count: number }>();
  const add = (day: number, category: CalendarCategory, overdue = false) => {
    if (day < 1 || day > totalDays || !filterAllowsCategory(filter, category)) return;
    let bucket = buckets.get(day);
    if (!bucket) {
      bucket = { cats: new Set<CalendarCategory>(), hasOverdue: false, count: 0 };
      buckets.set(day, bucket);
    }
    bucket.cats.add(category);
    if (overdue) bucket.hasOverdue = true;
    bucket.count += 1;
  };

  for (const entry of entries) {
    if (entry.kind === 'special') {
      for (let day = 1; day <= totalDays; day += 1) {
        if (specialDayOccursOnDate(entry, year, month1, day)) {
          add(day, 'special');
        }
      }
    } else if (entry.kind === 'note') {
      if (entry.dateKey.startsWith(monthPrefix)) {
        const day = Number(entry.dateKey.slice(8, 10));
        add(day, 'note');
      }
    } else if (entry.kind === 'reminder') {
      for (let day = 1; day <= totalDays; day += 1) {
        const key = `${monthPrefix}${pad2(day)}`;
        if (reminderOccursOnDate(entry, key)) {
          add(day, 'reminder');
        }
      }
    }
  }

  for (const todo of todos) {
    const key = normalizeToDateKey(todo.dueDate);
    if (key && key.startsWith(monthPrefix)) {
      add(Number(key.slice(8, 10)), 'todo');
    }
  }

  for (const bill of bills) {
    const key = normalizeToDateKey(bill.dueDate);
    if (key && key.startsWith(monthPrefix)) {
      add(Number(key.slice(8, 10)), 'bill', bill.derivedStatus === 'overdue');
    }
  }

  for (const debt of debts) {
    if (debt.status !== 'active') continue;
    const key = normalizeToDateKey(debt.dueDate);
    if (key && key.startsWith(monthPrefix)) {
      add(Number(key.slice(8, 10)), 'debt');
    }
  }

  const result = new Map<number, DayMarker>();
  for (const [day, bucket] of buckets.entries()) {
    const categories = CALENDAR_CATEGORY_ORDER.filter((cat) => bucket.cats.has(cat));
    result.set(day, { categories, hasOverdue: bucket.hasOverdue, count: bucket.count });
  }
  return result;
}

export type UpcomingSpecialDay = {
  entry: CalendarSpecialDayEntry;
  daysUntil: number;
  dateKey: CalendarDateKey;
  years: number | null;
};

/** Lists special days occurring within the next `daysAhead` days (inclusive of today). */
export function getUpcomingSpecialDays(
  entries: readonly CalendarEntry[],
  fromDate: Date,
  daysAhead: number = 14,
): UpcomingSpecialDay[] {
  const specials = entries.filter((entry): entry is CalendarSpecialDayEntry => entry.kind === 'special');
  if (specials.length === 0) return [];

  const upcoming: UpcomingSpecialDay[] = [];
  const start = new Date(fromDate.getFullYear(), fromDate.getMonth(), fromDate.getDate(), 12, 0, 0, 0);

  for (let offset = 0; offset <= daysAhead; offset += 1) {
    const target = new Date(start);
    target.setDate(start.getDate() + offset);
    const year = target.getFullYear();
    const month1 = target.getMonth() + 1;
    const day = target.getDate();
    const dateKey = toDateKey(target);

    for (const entry of specials) {
      if (specialDayOccursOnDate(entry, year, month1, day)) {
        upcoming.push({
          entry,
          daysUntil: offset,
          dateKey,
          years: getSpecialDayYears(entry, year),
        });
      }
    }
  }

  return upcoming.sort((a, b) => a.daysUntil - b.daysUntil || a.entry.title.localeCompare(b.entry.title));
}
