/** Keys outside the `@cashtrack` namespace. They predate it, so renaming them would lose saved timers. */
export const STOPWATCH_STORAGE_KEY = 'cashtrack-stopwatch-v1';
export const QUICK_ALARMS_STORAGE_KEY = 'cashtrack-quick-alarms-v1';
export const QUICK_ALARM_CHANNEL_STORAGE_KEY = 'cashtrack-quick-alarm-channel-v3';
export const QUICK_ALARM_EXACT_ASKED_STORAGE_KEY = 'cashtrack-quick-alarm-exact-asked-v1';

const APP_STORAGE_PREFIXES = ['@cashtrack', '@spendly', 'cashtrack-stopwatch-', 'cashtrack-quick-alarm'];

/** True for keys this app owns, so "Erase all data" never touches keys owned by other libraries. */
export function isAppStorageKey(key: string): boolean {
  return APP_STORAGE_PREFIXES.some((prefix) => key.startsWith(prefix));
}
