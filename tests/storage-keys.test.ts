import assert from 'node:assert/strict';
import test from 'node:test';

import {
  isAppStorageKey,
  QUICK_ALARM_CHANNEL_STORAGE_KEY,
  QUICK_ALARM_EXACT_ASKED_STORAGE_KEY,
  QUICK_ALARMS_STORAGE_KEY,
  STOPWATCH_STORAGE_KEY,
} from '../src/storage/storage-keys.ts';

test('erasing all data covers the stopwatch and timer keys', () => {
  for (const key of [
    STOPWATCH_STORAGE_KEY,
    QUICK_ALARMS_STORAGE_KEY,
    QUICK_ALARM_CHANNEL_STORAGE_KEY,
    QUICK_ALARM_EXACT_ASKED_STORAGE_KEY,
    '@cashtrack/expenses',
    '@spendly_calc_history',
  ]) {
    assert.equal(isAppStorageKey(key), true, key);
  }
});

test('erasing all data leaves keys owned by other libraries alone', () => {
  for (const key of ['EXPO_CONSTANTS_INSTALLATION_ID', 'other-cashtrack-stopwatch-v1', '']) {
    assert.equal(isAppStorageKey(key), false, key);
  }
});
