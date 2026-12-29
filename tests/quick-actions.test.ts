import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  DEFAULT_QUICK_ACTION_IDS,
  LEGACY_DEFAULT_QUICK_ACTION_IDS,
  MAX_QUICK_ACTIONS,
  QUICK_ACTION_CATALOG,
  sanitizeQuickActionIds,
} from '../src/constants/quick-actions.ts';

describe('quick actions defaults & sanitization', () => {
  it('defaults to 7 valid unique shortcuts so the 8th slot shows Add', () => {
    assert.equal(DEFAULT_QUICK_ACTION_IDS.length, 7);
    assert.ok(DEFAULT_QUICK_ACTION_IDS.length < MAX_QUICK_ACTIONS);
    assert.equal(new Set(DEFAULT_QUICK_ACTION_IDS).size, DEFAULT_QUICK_ACTION_IDS.length);

    const catalogIds = new Set(QUICK_ACTION_CATALOG.map((item) => item.id));
    for (const id of DEFAULT_QUICK_ACTION_IDS) {
      assert.ok(catalogIds.has(id), `unknown default id: ${id}`);
    }
  });

  it('returns defaults for missing or invalid input', () => {
    assert.deepEqual(sanitizeQuickActionIds(undefined), [...DEFAULT_QUICK_ACTION_IDS]);
    assert.deepEqual(sanitizeQuickActionIds(null), [...DEFAULT_QUICK_ACTION_IDS]);
  });

  it('upgrades untouched legacy 8-item defaults to the new 7 + Add layout', () => {
    assert.deepEqual(sanitizeQuickActionIds(LEGACY_DEFAULT_QUICK_ACTION_IDS), [...DEFAULT_QUICK_ACTION_IDS]);
  });

  it('preserves customized layouts, deduplicates, drops unknown ids, and caps at max', () => {
    const custom8 = ['quotes', 'notes', 'todo', 'calculator', 'calendar', 'income', 'bill', 'debt'];
    assert.deepEqual(sanitizeQuickActionIds(custom8), custom8);

    const messy = ['notes', 'notes', 'nonexistent', 'todo', 'bill', 'debt', 'income', 'gift', 'pot', 'goals', 'weather'];
    assert.deepEqual(sanitizeQuickActionIds(messy), [
      'notes',
      'todo',
      'bill',
      'debt',
      'income',
      'gift',
      'pot',
      'goals',
    ]);
  });
});
