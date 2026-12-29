import AsyncStorage from '@react-native-async-storage/async-storage';

import { mutateJsonArray, objectRows, readJsonArray } from '@/storage/json-collection';
import type { CalendarDateKey, CalendarEntry } from '@/types/calendar';
import { normalizeCalendarEntry, toggleReminderCompletion } from '@/utils/calendar';

export const CALENDAR_ENTRIES_STORAGE_KEY = '@cashtrack/calendar-entries';

const calendarRows = objectRows<unknown>('calendar entry');

function normalizeAll(rows: readonly unknown[]): CalendarEntry[] {
  const result: CalendarEntry[] = [];
  for (const row of rows) {
    const normalized = normalizeCalendarEntry(row);
    if (normalized) result.push(normalized);
  }
  return result;
}

/**
 * Read-only access for screens. A corrupt payload is reported as empty so the
 * UI can still render, while mutators below read strictly and abort instead of
 * overwriting stored entries.
 */
export async function getCalendarEntries(): Promise<CalendarEntry[]> {
  try {
    const raw = await readJsonArray(AsyncStorage, CALENDAR_ENTRIES_STORAGE_KEY, 'calendar entries', calendarRows);
    return normalizeAll(raw);
  } catch (error) {
    console.error('[cashtrack] Failed to read calendar entries', error);
    return [];
  }
}

/** Strict read: a corrupt payload throws instead of looking empty. */
export async function getCalendarEntriesStrict(): Promise<CalendarEntry[]> {
  const raw = await readJsonArray(AsyncStorage, CALENDAR_ENTRIES_STORAGE_KEY, 'calendar entries', calendarRows);
  return normalizeAll(raw);
}

export async function saveCalendarEntry(entry: CalendarEntry): Promise<CalendarEntry[]> {
  return mutateJsonArray(AsyncStorage, CALENDAR_ENTRIES_STORAGE_KEY, 'calendar entries', calendarRows, (rows) => {
    const existing = normalizeAll(rows);
    const index = existing.findIndex((item) => item.id === entry.id);
    if (index >= 0) {
      const updated = [...existing];
      updated[index] = entry;
      return updated;
    }
    return [entry, ...existing];
  }) as Promise<CalendarEntry[]>;
}

export async function deleteCalendarEntry(id: string): Promise<CalendarEntry[]> {
  return mutateJsonArray(AsyncStorage, CALENDAR_ENTRIES_STORAGE_KEY, 'calendar entries', calendarRows, (rows) =>
    normalizeAll(rows).filter((item) => item.id !== id),
  ) as Promise<CalendarEntry[]>;
}

export async function toggleCalendarReminderOnDate(
  id: string,
  dateKey: CalendarDateKey,
): Promise<CalendarEntry[]> {
  return mutateJsonArray(AsyncStorage, CALENDAR_ENTRIES_STORAGE_KEY, 'calendar entries', calendarRows, (rows) =>
    normalizeAll(rows).map((item) =>
      item.id === id && item.kind === 'reminder' ? toggleReminderCompletion(item, dateKey) : item,
    ),
  ) as Promise<CalendarEntry[]>;
}

/** Overwrites all calendar entries. Used by backup restore. */
export async function replaceCalendarEntries(entries: CalendarEntry[]): Promise<void> {
  await AsyncStorage.setItem(CALENDAR_ENTRIES_STORAGE_KEY, JSON.stringify(entries));
}
