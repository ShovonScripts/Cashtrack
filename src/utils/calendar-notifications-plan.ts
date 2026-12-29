/**
 * Pure notification planner for personal calendar reminders and special days.
 * Free of React Native and `@/` imports so it runs under the Node test runner.
 */
import type { CalendarEntry, CalendarNotifyBefore } from '../types/calendar.ts';
import {
  formatSpecialDayMilestone,
  formatTime12,
  getSpecialDayYears,
  isReminderCompletedOn,
  isValidTime24,
  reminderOccursOnDate,
  specialDayOccursOnDate,
  toDateKey,
} from './calendar.ts';

export const CALENDAR_ENTRY_NOTIFICATION_PREFIX = 'cal-entry-';

export type ScheduledCalendarNotification = {
  id: string;
  entryId: string;
  title: string;
  body: string;
  date: Date;
};

export function notifyBeforeMinutes(value?: CalendarNotifyBefore): number | null {
  switch (value) {
    case 'none':
      return null;
    case '15m':
      return 15;
    case '1h':
      return 60;
    case '1d':
      return 1440;
    case 'at-time':
    case undefined:
      return 0;
  }
}

/**
 * Plans the soonest local notifications for calendar reminders and special days
 * within `horizonDays`, capped at `limit` to stay within platform budgets.
 */
export function planCalendarEntryNotifications(
  entries: readonly CalendarEntry[],
  now: Date = new Date(),
  options?: { horizonDays?: number; limit?: number },
): ScheduledCalendarNotification[] {
  const horizonDays = options?.horizonDays ?? 60;
  const limit = options?.limit ?? 24;
  if (limit <= 0 || entries.length === 0) return [];

  const planned: ScheduledCalendarNotification[] = [];
  const baseDay = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 12, 0, 0, 0);
  const nowMs = now.getTime();
  const horizonEndMs = nowMs + horizonDays * 86_400_000;

  for (let offset = 0; offset <= horizonDays + 1; offset += 1) {
    const target = new Date(baseDay);
    target.setDate(baseDay.getDate() + offset);
    const year = target.getFullYear();
    const month0 = target.getMonth();
    const month1 = month0 + 1;
    const day = target.getDate();
    const dateKey = toDateKey(target);

    for (const entry of entries) {
      if (entry.kind === 'reminder') {
        const minutesBefore = notifyBeforeMinutes(entry.notifyBefore);
        if (minutesBefore === null) continue;
        if (!isValidTime24(entry.time)) continue;
        if (!reminderOccursOnDate(entry, dateKey)) continue;
        if (isReminderCompletedOn(entry, dateKey)) continue;

        const [hourStr, minStr] = entry.time.split(':');
        const eventDate = new Date(year, month0, day, Number(hourStr), Number(minStr), 0, 0);
        const fireDate = new Date(eventDate.getTime() - minutesBefore * 60_000);
        const fireMs = fireDate.getTime();
        if (fireMs <= nowMs || fireMs > horizonEndMs) continue;

        const timeLabel = formatTime12(entry.time);
        const noteSuffix = entry.notes ? ` · ${entry.notes}` : '';
        let body: string;
        if (minutesBefore === 0) {
          body = entry.notes || `Reminder · ${timeLabel}`;
        } else if (minutesBefore === 15) {
          body = `In 15 min (${timeLabel})${noteSuffix}`;
        } else if (minutesBefore === 60) {
          body = `In 1 hour (${timeLabel})${noteSuffix}`;
        } else {
          body = `Tomorrow at ${timeLabel}${noteSuffix}`;
        }

        planned.push({
          id: `${CALENDAR_ENTRY_NOTIFICATION_PREFIX}rem-${entry.id}-${dateKey}`,
          entryId: entry.id,
          title: entry.title,
          body,
          date: fireDate,
        });
      } else if (entry.kind === 'special') {
        if (!specialDayOccursOnDate(entry, year, month1, day)) continue;
        const milestone = formatSpecialDayMilestone(entry.occasion, getSpecialDayYears(entry, year));

        if (entry.notifyOnDay !== false) {
          const dayDate = new Date(year, month0, day, 9, 0, 0, 0);
          const dayMs = dayDate.getTime();
          if (dayMs > nowMs && dayMs <= horizonEndMs) {
            planned.push({
              id: `${CALENDAR_ENTRY_NOTIFICATION_PREFIX}spec-${entry.id}-${dateKey}-day`,
              entryId: entry.id,
              title: milestone ? `${entry.title} (${milestone})` : entry.title,
              body: entry.note || 'Today is a special day!',
              date: dayDate,
            });
          }
        }

        if (entry.notifyDayBefore !== false) {
          const eveDate = new Date(year, month0, day - 1, 18, 0, 0, 0);
          const eveMs = eveDate.getTime();
          if (eveMs > nowMs && eveMs <= horizonEndMs) {
            planned.push({
              id: `${CALENDAR_ENTRY_NOTIFICATION_PREFIX}spec-${entry.id}-${dateKey}-eve`,
              entryId: entry.id,
              title: `Tomorrow: ${entry.title}`,
              body: [milestone, entry.note].filter(Boolean).join(' · ') || 'Heads up for tomorrow’s special day.',
              date: eveDate,
            });
          }
        }
      }
    }
  }

  return planned
    .sort((a, b) => a.date.getTime() - b.date.getTime() || a.id.localeCompare(b.id))
    .slice(0, limit);
}
