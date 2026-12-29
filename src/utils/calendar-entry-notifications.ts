import { Platform } from 'react-native';
import '@/utils/notification-handler';

import { getCalendarEntries } from '@/storage/calendar-storage';
import type { CalendarEntry } from '@/types/calendar';
import {
  CALENDAR_ENTRY_NOTIFICATION_PREFIX,
  planCalendarEntryNotifications,
} from '@/utils/calendar-notifications-plan';
import { calendarEntrySlots } from '@/utils/notification-budget';
import { SerialQueue } from '@/utils/serial-queue';

const notificationSyncQueue = new SerialQueue();

let NotificationsModule: any = null;
if (Platform.OS !== 'web') {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    NotificationsModule = require('expo-notifications');
  } catch {
    // Expo Go fallback
  }
}

export async function requestCalendarEntryNotificationPermissionsAsync(): Promise<boolean> {
  if (Platform.OS === 'web' || !NotificationsModule) return false;
  try {
    const { status: existingStatus } = await NotificationsModule.getPermissionsAsync();
    let finalStatus = existingStatus;
    if (existingStatus !== 'granted') {
      const { status } = await NotificationsModule.requestPermissionsAsync();
      finalStatus = status;
    }
    return finalStatus === 'granted';
  } catch {
    return false;
  }
}

async function cancelScheduledCalendarEntryNotificationsRaw(): Promise<void> {
  if (Platform.OS === 'web' || !NotificationsModule) return;
  try {
    const scheduled = await NotificationsModule.getAllScheduledNotificationsAsync();
    for (const notification of scheduled) {
      const identifier = notification.identifier ?? '';
      if (identifier.startsWith(CALENDAR_ENTRY_NOTIFICATION_PREFIX)) {
        await NotificationsModule.cancelScheduledNotificationAsync(identifier);
      }
    }
  } catch {}
}

/** Cancels only notifications scheduled for calendar reminders and special days. */
export async function cancelCalendarEntryNotificationsAsync(): Promise<void> {
  return notificationSyncQueue.run(() => cancelScheduledCalendarEntryNotificationsRaw());
}

/**
 * Re-schedules the soonest calendar reminder and special-day alerts inside the
 * platform notification budget. Passive: never prompts for permission.
 */
export async function syncCalendarEntryNotificationsAsync(
  entries?: readonly CalendarEntry[],
  now: Date = new Date(),
): Promise<boolean> {
  return notificationSyncQueue.run(async () => {
    if (Platform.OS === 'web' || !NotificationsModule) return false;

    try {
      const { status } = await NotificationsModule.getPermissionsAsync();
      if (status !== 'granted') return false;

      const source = entries ?? (await getCalendarEntries());
      await cancelScheduledCalendarEntryNotificationsRaw();

      const items = planCalendarEntryNotifications(source, now, {
        horizonDays: 60,
        limit: calendarEntrySlots(Platform.OS),
      });

      for (const item of items) {
        try {
          await NotificationsModule.scheduleNotificationAsync({
            identifier: item.id,
            content: {
              title: item.title,
              body: item.body,
              sound: true,
            },
            trigger: {
              type: NotificationsModule.SchedulableTriggerInputTypes.DATE,
              date: item.date,
            },
          });
        } catch {}
      }

      return true;
    } catch {
      return false;
    }
  });
}
