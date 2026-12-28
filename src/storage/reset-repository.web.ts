import AsyncStorage from '@react-native-async-storage/async-storage';

import { isAppStorageKey } from './storage-keys.ts';

export async function clearAuxiliaryData(): Promise<void> {
  const keys = await AsyncStorage.getAllKeys();
  const removable = keys.filter(isAppStorageKey);
  if (removable.length > 0) {
    await AsyncStorage.multiRemove(removable);
  }
}

export async function clearRelationalData(): Promise<void> {
  await AsyncStorage.multiRemove([
    '@cashtrack/income',
    '@cashtrack/goals',
    '@cashtrack/goal-contributions',
    '@cashtrack/financial-reminders',
    '@cashtrack/reminder-payments',
  ]);
}
