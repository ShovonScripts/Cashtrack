import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import type {
  CalendarNoteEntry,
  CalendarReminderEntry,
  CalendarSpecialDayEntry,
} from '../src/types/calendar.ts';
import {
  buildMonthGrid,
  buildMonthWeeks,
  formatOrdinal,
  formatSpecialDayMilestone,
  formatTime12,
  getMonthDayMarkers,
  getSpecialDayYears,
  getUpcomingSpecialDays,
  isReminderCompletedOn,
  isValidTime24,
  normalizeCalendarEntry,
  parseDateKey,
  reminderOccursOnDate,
  specialDayOccursOnDate,
  toDateKey,
  toggleReminderCompletion,
} from '../src/utils/calendar.ts';
import {
  CALENDAR_ENTRY_NOTIFICATION_PREFIX,
  planCalendarEntryNotifications,
} from '../src/utils/calendar-notifications-plan.ts';
import { getTodoDueDateInfo } from '../src/utils/todo.ts';

function makeSpecial(overrides: Partial<CalendarSpecialDayEntry> = {}): CalendarSpecialDayEntry {
  return {
    id: 'spec-1',
    kind: 'special',
    title: 'Rafi’s Birthday',
    occasion: 'birthday',
    month: 5,
    day: 14,
    year: null,
    startYear: 1998,
    repeatYearly: true,
    note: '',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
  };
}

function makeReminder(overrides: Partial<CalendarReminderEntry> = {}): CalendarReminderEntry {
  return {
    id: 'rem-1',
    kind: 'reminder',
    dateKey: '2026-01-15',
    title: 'Pay rent',
    notes: '',
    time: '09:00',
    repeat: 'none',
    completed: false,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
  };
}

function makeNote(overrides: Partial<CalendarNoteEntry> = {}): CalendarNoteEntry {
  return {
    id: 'note-1',
    kind: 'note',
    dateKey: '2026-01-15',
    title: 'Lunch idea',
    content: 'Try the new place',
    color: 'default',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
  };
}

describe('calendar date helpers', () => {
  it('formats and parses valid local date keys', () => {
    const key = toDateKey(new Date(2026, 11, 29, 23, 30));
    assert.equal(key, '2026-12-29');
    const parsed = parseDateKey(key);
    assert.ok(parsed);
    assert.equal(parsed.getFullYear(), 2026);
    assert.equal(parsed.getMonth(), 11);
    assert.equal(parsed.getDate(), 29);
  });

  it('rejects impossible or malformed date keys', () => {
    assert.equal(parseDateKey('2026-02-30'), null);
    assert.equal(parseDateKey('2026-13-01'), null);
    assert.equal(parseDateKey('29-12-2026'), null);
    assert.equal(parseDateKey(''), null);
  });

  it('validates and formats 24-hour times', () => {
    assert.equal(isValidTime24('00:00'), true);
    assert.equal(isValidTime24('23:59'), true);
    assert.equal(isValidTime24('24:00'), false);
    assert.equal(isValidTime24('9:00'), false);
    assert.equal(formatTime12('00:05'), '12:05 AM');
    assert.equal(formatTime12('09:30'), '9:30 AM');
    assert.equal(formatTime12('12:00'), '12:00 PM');
    assert.equal(formatTime12('18:45'), '6:45 PM');
    assert.equal(formatTime12('invalid'), 'invalid');
  });
});

describe('special days', () => {
  it('matches repeating and one-time special days and formats milestones', () => {
    const bday = makeSpecial({ month: 5, day: 14, occasion: 'birthday', startYear: 1998 });
    assert.equal(specialDayOccursOnDate(bday, 2026, 5, 14), true);
    assert.equal(specialDayOccursOnDate(bday, 2026, 5, 15), false);
    assert.equal(getSpecialDayYears(bday, 2026), 28);
    assert.equal(formatSpecialDayMilestone('birthday', 28), 'Turns 28');
    assert.equal(formatSpecialDayMilestone('anniversary', 5), '5th anniversary');
    assert.equal(formatSpecialDayMilestone('milestone', 1), '1 year');
    assert.equal(formatSpecialDayMilestone('holiday', 3), '3 years');
    assert.equal(formatOrdinal(1), '1st');
    assert.equal(formatOrdinal(2), '2nd');
    assert.equal(formatOrdinal(3), '3rd');
    assert.equal(formatOrdinal(11), '11th');
    assert.equal(formatOrdinal(21), '21st');

    const oneTime = makeSpecial({
      occasion: 'milestone',
      month: 6,
      day: 20,
      year: 2026,
      repeatYearly: false,
      startYear: null,
    });
    assert.equal(specialDayOccursOnDate(oneTime, 2026, 6, 20), true);
    assert.equal(specialDayOccursOnDate(oneTime, 2027, 6, 20), false);
  });

  it('handles Feb 29 special days on Feb 28 in non-leap years and Feb 29 in leap years', () => {
    const leap = makeSpecial({ month: 2, day: 29, startYear: 2000 });
    assert.equal(specialDayOccursOnDate(leap, 2026, 2, 28), true);
    assert.equal(specialDayOccursOnDate(leap, 2026, 2, 29), false);
    assert.equal(specialDayOccursOnDate(leap, 2028, 2, 29), true);
    assert.equal(specialDayOccursOnDate(leap, 2028, 2, 28), false);
  });

  it('upgrades legacy birthday rows transparently via normalizeCalendarEntry', () => {
    const upgraded = normalizeCalendarEntry({
      id: 'bday-old',
      kind: 'birthday',
      personName: 'Ammu',
      month: 3,
      day: 10,
      birthYear: 1972,
      relation: 'family',
      note: 'Bring flowers',
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
    });
    assert.ok(upgraded && upgraded.kind === 'special');
    assert.equal(upgraded.title, 'Ammu');
    assert.equal(upgraded.occasion, 'birthday');
    assert.equal(upgraded.startYear, 1972);
    assert.equal(upgraded.repeatYearly, true);
    assert.equal(upgraded.note, 'Bring flowers');
  });

  it('returns upcoming special days sorted soonest first', () => {
    const entries = [
      makeSpecial({ id: 'later', title: 'Wedding Anniversary', occasion: 'anniversary', month: 12, day: 31, startYear: 2020 }),
      makeSpecial({ id: 'today', title: 'Ammu', occasion: 'birthday', month: 12, day: 29, startYear: 1970 }),
      makeSpecial({ id: 'far', title: 'Far', occasion: 'holiday', month: 3, day: 1, startYear: null }),
    ];
    const upcoming = getUpcomingSpecialDays(entries, new Date(2026, 11, 29, 12, 0, 0), 14);
    assert.deepEqual(
      upcoming.map((u) => [u.entry.id, u.daysUntil, u.years]),
      [
        ['today', 0, 56],
        ['later', 2, 6],
      ],
    );
  });
});

describe('reminders', () => {
  it('evaluates one-time, daily, weekly, monthly (clamped), and yearly (clamped) rules', () => {
    assert.equal(reminderOccursOnDate(makeReminder({ dateKey: '2026-01-15', repeat: 'none' }), '2026-01-15'), true);
    assert.equal(reminderOccursOnDate(makeReminder({ dateKey: '2026-01-15', repeat: 'none' }), '2026-01-16'), false);

    assert.equal(reminderOccursOnDate(makeReminder({ dateKey: '2026-01-15', repeat: 'daily' }), '2026-01-14'), false);
    assert.equal(reminderOccursOnDate(makeReminder({ dateKey: '2026-01-15', repeat: 'daily' }), '2026-01-20'), true);

    assert.equal(reminderOccursOnDate(makeReminder({ dateKey: '2026-01-15', repeat: 'weekly' }), '2026-01-22'), true);
    assert.equal(reminderOccursOnDate(makeReminder({ dateKey: '2026-01-15', repeat: 'weekly' }), '2026-01-23'), false);

    const monthEnd = makeReminder({ dateKey: '2026-01-31', repeat: 'monthly' });
    assert.equal(reminderOccursOnDate(monthEnd, '2026-02-28'), true);
    assert.equal(reminderOccursOnDate(monthEnd, '2026-03-31'), true);
    assert.equal(reminderOccursOnDate(monthEnd, '2026-04-30'), true);
    assert.equal(reminderOccursOnDate(monthEnd, '2026-04-29'), false);

    const leapYearly = makeReminder({ dateKey: '2024-02-29', repeat: 'yearly' });
    assert.equal(reminderOccursOnDate(leapYearly, '2026-02-28'), true);
    assert.equal(reminderOccursOnDate(leapYearly, '2028-02-29'), true);
    assert.equal(reminderOccursOnDate(leapYearly, '2028-02-28'), false);
  });

  it('toggles completion independently per date for repeating reminders', () => {
    const once = makeReminder({ repeat: 'none', completed: false });
    const onceDone = toggleReminderCompletion(once, '2026-01-15');
    assert.equal(isReminderCompletedOn(onceDone, '2026-01-15'), true);
    assert.equal(isReminderCompletedOn(toggleReminderCompletion(onceDone, '2026-01-15'), '2026-01-15'), false);

    const daily = makeReminder({ repeat: 'daily', completed: false });
    const doneDay1 = toggleReminderCompletion(daily, '2026-01-15');
    assert.equal(isReminderCompletedOn(doneDay1, '2026-01-15'), true);
    assert.equal(isReminderCompletedOn(doneDay1, '2026-01-16'), false);
    const undoneDay1 = toggleReminderCompletion(doneDay1, '2026-01-15');
    assert.equal(isReminderCompletedOn(undoneDay1, '2026-01-15'), false);
  });
});

describe('month grid & day markers', () => {
  it('builds aligned 7-cell week rows respecting sunday vs monday first day of week', () => {
    const sunGrid = buildMonthGrid(2026, 1, 'sunday');
    assert.equal(sunGrid[0], 1);
    assert.equal(sunGrid.length, 28);

    const monWeeks = buildMonthWeeks(2026, 1, 'monday');
    assert.equal(monWeeks.length, 5);
    for (const week of monWeeks) {
      assert.equal(week.length, 7);
    }
    assert.deepEqual(monWeeks[0], [null, null, null, null, null, null, 1]);
  });

  it('combines entries, todos, bills, and debts with filtering and overdue flags', () => {
    const entries = [
      makeSpecial({ month: 1, day: 15 }),
      makeReminder({ dateKey: '2026-01-15', repeat: 'none' }),
      makeNote({ dateKey: '2026-01-15' }),
    ];
    const todos = [{ dueDate: '2026-01-15', completed: false }];
    const bills = [{ dueDate: '2026-01-15T12:00:00.000Z', derivedStatus: 'overdue' }];
    const debts = [{ dueDate: '2026-01-20T12:00:00.000Z', status: 'active' }];

    const all = getMonthDayMarkers({ year: 2026, month0: 0, entries, todos, bills, debts, filter: 'all' });
    const day15 = all.get(15);
    assert.ok(day15);
    assert.equal(day15.count, 5);
    assert.equal(day15.hasOverdue, true);
    assert.deepEqual(day15.categories, ['special', 'reminder', 'todo', 'note', 'bill']);
    assert.deepEqual(all.get(20)?.categories, ['debt']);

    const onlyBills = getMonthDayMarkers({ year: 2026, month0: 0, entries, todos, bills, debts, filter: 'bill' });
    assert.deepEqual(onlyBills.get(15)?.categories, ['bill']);
    assert.deepEqual(onlyBills.get(20)?.categories, ['debt']);

    const onlySpecials = getMonthDayMarkers({ year: 2026, month0: 0, entries, todos, bills, debts, filter: 'special' });
    assert.deepEqual(onlySpecials.get(15)?.categories, ['special']);
    assert.equal(onlySpecials.has(20), false);
  });
});

describe('calendar entry notifications plan', () => {
  it('plans reminder offsets, skips disabled/completed entries, and ignores past times', () => {
    const now = new Date(2026, 11, 29, 8, 30, 0, 0);
    const entries = [
      makeReminder({ id: 'past', dateKey: '2026-12-29', time: '08:00', notifyBefore: 'at-time' }),
      makeReminder({ id: 'at-time', dateKey: '2026-12-29', time: '10:00', title: 'Call bank', notifyBefore: 'at-time' }),
      makeReminder({ id: '15m', dateKey: '2026-12-29', time: '09:00', title: 'Standup', notifyBefore: '15m' }),
      makeReminder({ id: '1h', dateKey: '2026-12-29', time: '11:00', title: 'Doctor', notifyBefore: '1h' }),
      makeReminder({ id: '1d', dateKey: '2026-12-30', time: '09:30', title: 'Trip', notifyBefore: '1d' }),
      makeReminder({ id: 'off', dateKey: '2026-12-29', time: '15:00', notifyBefore: 'none' }),
      makeReminder({ id: 'done', dateKey: '2026-12-29', time: '16:00', completed: true, notifyBefore: 'at-time' }),
    ];

    const planned = planCalendarEntryNotifications(entries, now, { horizonDays: 7, limit: 10 });
    assert.deepEqual(
      planned.map((item) => item.entryId),
      ['15m', '1d', '1h', 'at-time'],
    );
    assert.equal(planned[0].date.getHours(), 8);
    assert.equal(planned[0].date.getMinutes(), 45);
    assert.equal(planned[1].date.getDate(), 29);
    assert.equal(planned[1].date.getHours(), 9);
    assert.equal(planned[1].date.getMinutes(), 30);
    assert.ok(planned[0].id.startsWith(CALENDAR_ENTRY_NOTIFICATION_PREFIX));
  });

  it('plans repeating reminders across multiple dates and respects limit', () => {
    const now = new Date(2026, 11, 29, 7, 0, 0, 0);
    const daily = makeReminder({
      id: 'daily-water',
      dateKey: '2026-12-29',
      time: '09:00',
      repeat: 'daily',
      completedDates: ['2026-12-30'],
    });
    const planned = planCalendarEntryNotifications([daily], now, { horizonDays: 10, limit: 3 });
    assert.equal(planned.length, 3);
    assert.deepEqual(
      planned.map((item) => toDateKey(item.date)),
      ['2026-12-29', '2026-12-31', '2027-01-01'],
    );
  });

  it('plans special day day-of (9 AM) and day-before (6 PM) alerts with milestone titles', () => {
    const now = new Date(2026, 11, 28, 12, 0, 0, 0);
    const entries = [
      makeSpecial({
        id: 'anniv',
        title: 'Wedding Anniversary',
        occasion: 'anniversary',
        month: 12,
        day: 31,
        startYear: 2021,
        notifyOnDay: true,
        notifyDayBefore: true,
        note: 'Book dinner',
      }),
      makeSpecial({
        id: 'day-only',
        title: 'New Year',
        occasion: 'holiday',
        month: 1,
        day: 1,
        startYear: null,
        notifyOnDay: true,
        notifyDayBefore: false,
      }),
    ];

    const planned = planCalendarEntryNotifications(entries, now, { horizonDays: 10, limit: 10 });
    assert.equal(planned.length, 3);
    assert.equal(planned[0].title, 'Tomorrow: Wedding Anniversary');
    assert.equal(planned[0].date.getDate(), 30);
    assert.equal(planned[0].date.getHours(), 18);
    assert.equal(planned[1].title, 'Wedding Anniversary (5th anniversary)');
    assert.equal(planned[1].date.getDate(), 31);
    assert.equal(planned[1].date.getHours(), 9);
    assert.equal(planned[2].title, 'New Year');
    assert.equal(planned[2].date.getMonth(), 0);
    assert.equal(planned[2].date.getDate(), 1);
  });

  it('respects horizonDays for trigger dates while still catching 1d-before alerts at the horizon edge', () => {
    const now = new Date(2026, 11, 29, 12, 0, 0, 0);
    const entries = [
      makeReminder({
        id: 'day3-1d',
        dateKey: '2027-01-01',
        time: '10:00',
        notifyBefore: '1d',
      }),
      makeReminder({
        id: 'day3-at-time',
        dateKey: '2027-01-01',
        time: '10:00',
        notifyBefore: 'at-time',
      }),
    ];
    const planned = planCalendarEntryNotifications(entries, now, { horizonDays: 2, limit: 10 });
    assert.deepEqual(planned.map((item) => item.entryId), ['day3-1d']);
  });
});

describe('normalizeCalendarEntry validation', () => {
  it('validates and sanitizes stored notes and reminders, dropping malformed rows', () => {
    assert.equal(normalizeCalendarEntry({ id: 'bad-note', kind: 'note' }), null);
    assert.equal(normalizeCalendarEntry({ id: 'bad-note-date', kind: 'note', dateKey: '2026-02-30', title: 'Hi' }), null);

    const validNote = normalizeCalendarEntry({
      id: 'n1',
      kind: 'note',
      dateKey: '2026-12-30',
      title: 'Note',
      color: 'invalid-color',
    });
    assert.ok(validNote && validNote.kind === 'note');
    assert.equal(validNote.color, 'default');
    assert.equal(validNote.content, '');

    assert.equal(normalizeCalendarEntry({ id: 'bad-rem', kind: 'reminder', dateKey: '2026-12-30', title: 'X' }), null);
    assert.equal(
      normalizeCalendarEntry({ id: 'bad-time', kind: 'reminder', dateKey: '2026-12-30', title: 'X', time: '25:00' }),
      null,
    );

    const validRem = normalizeCalendarEntry({
      id: 'r1',
      kind: 'reminder',
      dateKey: '2026-12-30',
      title: '  Pay bill  ',
      time: '09:30',
      repeat: 'weird',
      completedDates: ['2026-12-30', 'bad-date', '2026-12-30'],
    });
    assert.ok(validRem && validRem.kind === 'reminder');
    assert.equal(validRem.title, 'Pay bill');
    assert.equal(validRem.repeat, 'none');
    assert.equal(validRem.completed, false);
    assert.deepEqual(validRem.completedDates, ['2026-12-30']);
  });
});

describe('todo due date parsing', () => {
  it('interprets YYYY-MM-DD keys as local calendar dates without UTC shift', () => {
    const now = new Date(2026, 11, 29, 20, 0, 0, 0);
    assert.deepEqual(getTodoDueDateInfo('2026-12-29', now), {
      text: 'Due today',
      isOverdue: false,
      isToday: true,
    });
    assert.deepEqual(getTodoDueDateInfo('2026-12-30', now), {
      text: 'Due tomorrow',
      isOverdue: false,
      isToday: false,
    });
    assert.deepEqual(getTodoDueDateInfo('2026-12-28', now), {
      text: '1d overdue',
      isOverdue: true,
      isToday: false,
    });
    assert.equal(getTodoDueDateInfo('not-a-date', now), null);
  });
});
