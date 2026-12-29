import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  BACKUP_FORMAT,
  BACKUP_VERSION,
  BackupParseError,
  collectStoredImageUris,
  listAttachmentUris,
  parseBackup,
  remapAttachmentUris,
  serializeBackup,
  type BackupData,
  type BackupFile,
} from '../src/utils/backup.ts';
import type { UserPreferences } from '../src/types/preferences.ts';

const preferences = {
  profile: { name: 'Sam', age: null, gender: '' },
  countryCode: 'BD',
  customCategories: [],
  categoryOrder: [],
  categoryLimits: {},
  categoryIcons: {},
  notifiedThresholds: {},
  notifiedDebts: {},
  hasCompletedOnboarding: true,
  themeMode: 'system',
  temperatureUnit: 'F',
  firstDayOfWeek: 'monday',
} as UserPreferences;

function buildData(overrides: Partial<BackupData> = {}): BackupData {
  return {
    expenses: [
      {
        id: 'e1',
        amount: 12.5,
        category: 'Food',
        date: '2026-10-01T10:00:00.000Z',
        note: 'Lunch',
        receiptUri: 'file:///docs/receipts/receipt-1.jpg',
      },
    ],
    preferences,
    notes: [
      { id: 'n1', title: 'Note', content: 'Body', color: 'blue', updatedAt: '2026-10-01T10:00:00.000Z' },
    ],
    debts: [
      {
        id: 'd1',
        personName: 'Alex',
        amount: 20,
        type: 'lent',
        date: '2026-10-01T10:00:00.000Z',
        status: 'active',
        note: '',
        payments: [{ id: 'p1', debtId: 'd1', amount: 5, date: '2026-10-02T10:00:00.000Z', note: '' }],
      },
    ],
    income: [
      {
        id: 'i1',
        amount: 1000,
        date: '2026-10-01T10:00:00.000Z',
        note: 'Salary',
        isRecurring: true,
        recurringFrequency: 'monthly',
      },
    ],
    goals: [
      {
        id: 'g1',
        title: 'Emergency',
        targetAmount: 500,
        startDate: '2026-10-01T10:00:00.000Z',
        deadlineDate: null,
        frequency: 'monthly',
        status: 'active',
        potType: 'emergency',
        allocationType: 'manual',
        allocationPercent: null,
        icon: 'piggy-bank',
      },
    ],
    contributions: [
      {
        id: 'c1',
        goalId: 'g1',
        amount: 50,
        date: '2026-10-02T10:00:00.000Z',
        note: '',
      },
    ],
    reminders: [
      {
        id: 'r1',
        title: 'Rent',
        amount: 400,
        isVariableAmount: false,
        category: 'Rent',
        dueDate: '2026-10-05T10:00:00.000Z',
        repeatType: 'monthly',
        status: 'upcoming',
        notes: '',
        paidAmountCurrentCycle: 125.5,
        isAlarm: false,
        createdAt: '2026-10-01T10:00:00.000Z',
        updatedAt: '2026-10-01T10:00:00.000Z',
      },
    ],
    payments: [
      {
        id: 'rp1',
        reminderId: 'r1',
        amount: 400,
        paidDate: '2026-10-05T10:00:00.000Z',
        createdAt: '2026-10-05T10:00:00.000Z',
      },
    ],
    recurringSkips: { expense: { e1: ['2026-10'] }, income: {} },
    attachments: {},
    ...overrides,
  };
}

function buildFile(data = buildData()): BackupFile {
  return {
    format: BACKUP_FORMAT,
    version: BACKUP_VERSION,
    exportedAt: '2026-10-24T10:00:00.000Z',
    appVersion: '1.0.0',
    data,
  };
}

describe('backup round trip', () => {
  it('serializes and parses every collection without loss', () => {
    const file = buildFile();
    const parsed = parseBackup(serializeBackup(file));

    assert.equal(parsed.format, BACKUP_FORMAT);
    assert.equal(parsed.version, BACKUP_VERSION);
    assert.equal(parsed.appVersion, '1.0.0');
    assert.equal(parsed.data.expenses.length, 1);
    assert.equal(parsed.data.expenses[0].receiptUri, 'file:///docs/receipts/receipt-1.jpg');
    assert.equal(parsed.data.notes[0].color, 'blue');
    assert.equal(parsed.data.debts[0].payments?.[0].amount, 5);
    assert.equal(parsed.data.income[0].recurringFrequency, 'monthly');
    assert.equal(parsed.data.goals[0].potType, 'emergency');
    assert.equal(parsed.data.contributions[0].goalId, 'g1');
    assert.equal(parsed.data.reminders[0].category, 'Rent');
    assert.equal(parsed.data.reminders[0].paidAmountCurrentCycle, 125.5);
    assert.equal(parsed.data.payments[0].reminderId, 'r1');
    assert.deepEqual(parsed.data.recurringSkips, { expense: { e1: ['2026-10'] }, income: {} });
  });

  it('keeps to-dos and saved quotes through a round trip', () => {
    const todo = {
      id: 't1',
      title: 'Pay rent',
      completed: false,
      priority: 'high' as const,
      category: 'bills' as const,
      createdAt: '2026-10-01T09:00:00.000Z',
    };
    const savedQuote = {
      id: 'franklin-penny-saved',
      quote: 'A penny saved is a penny earned.',
      author: 'Benjamin Franklin',
      savedAt: '2026-11-16T08:00:00.000Z',
    };
    const parsed = parseBackup(
      serializeBackup(buildFile({ ...buildData(), todos: [todo], savedQuotes: [savedQuote] })),
    );

    assert.deepEqual(parsed.data.todos, [todo]);
    assert.deepEqual(parsed.data.savedQuotes, [savedQuote]);
  });

  it('keeps calendar notes, reminders, and special days through a round trip', () => {
    const calendarEntries = [
      {
        id: 'cal-note-1',
        kind: 'note' as const,
        dateKey: '2026-12-29',
        title: 'Reflection',
        content: 'Great year',
        color: 'green' as const,
        createdAt: '2026-12-29T08:00:00.000Z',
        updatedAt: '2026-12-29T08:00:00.000Z',
      },
      {
        id: 'cal-rem-1',
        kind: 'reminder' as const,
        dateKey: '2026-12-30',
        title: 'Doctor',
        notes: 'Bring lab reports',
        time: '14:30',
        repeat: 'monthly' as const,
        notifyBefore: '1h' as const,
        completed: false,
        completedDates: ['2026-12-30'],
        createdAt: '2026-12-29T08:00:00.000Z',
        updatedAt: '2026-12-29T08:00:00.000Z',
      },
      {
        id: 'cal-spec-1',
        kind: 'special' as const,
        title: 'Ammu Birthday',
        occasion: 'birthday' as const,
        month: 5,
        day: 14,
        year: null,
        startYear: 1972,
        repeatYearly: true,
        notifyOnDay: true,
        notifyDayBefore: false,
        note: 'Order cake',
        createdAt: '2026-12-29T08:00:00.000Z',
        updatedAt: '2026-12-29T08:00:00.000Z',
      },
    ];
    const parsed = parseBackup(serializeBackup(buildFile({ ...buildData(), calendarEntries })));
    assert.deepEqual(parsed.data.calendarEntries, calendarEntries);

    const legacy = buildData();
    delete legacy.calendarEntries;
    assert.deepEqual(parseBackup(serializeBackup(buildFile(legacy))).data.calendarEntries, []);
  });

  it('rejects malformed or duplicate calendar entries', () => {
    assert.throws(
      () =>
        parseBackup(
          serializeBackup(
            buildFile({
              ...buildData(),
              calendarEntries: [
                {
                  id: 'bad-time',
                  kind: 'reminder',
                  dateKey: '2026-12-29',
                  title: 'Test',
                  notes: '',
                  time: '25:99',
                  repeat: 'none',
                  completed: false,
                  createdAt: '2026-12-29T08:00:00.000Z',
                  updatedAt: '2026-12-29T08:00:00.000Z',
                },
              ],
            }),
          ),
        ),
      BackupParseError,
    );

    const dup = {
      id: 'dup-id',
      kind: 'note' as const,
      dateKey: '2026-12-29',
      title: 'A',
      content: 'B',
      color: 'default' as const,
      createdAt: '2026-12-29T08:00:00.000Z',
      updatedAt: '2026-12-29T08:00:00.000Z',
    };
    assert.throws(
      () => parseBackup(serializeBackup(buildFile({ ...buildData(), calendarEntries: [dup, dup] }))),
      BackupParseError,
    );
  });

  it('keeps gifts and custom gift categories through a round trip', () => {
    const gift = {
      id: 'gift-1',
      amount: 25000,
      isEstimate: true,
      categoryId: 'gift-cat-1',
      giver: 'Abbu',
      date: '2015-01-01T12:00:00.000Z',
      endDate: '2020-12-31T12:00:00.000Z',
      note: 'School fees until SSC',
      thanked: true,
      gratitudeNote: 'He never once complained.',
      createdAt: '2026-11-18T08:00:00.000Z',
      updatedAt: '2026-11-18T08:00:00.000Z',
    };
    const category = { id: 'gift-cat-1', name: 'Eid Salami', icon: 'tag-heart-outline', hue: 'slate' };
    const parsed = parseBackup(
      serializeBackup(buildFile({ ...buildData(), gifts: [gift], giftCategories: [category] })),
    );

    assert.deepEqual(parsed.data.gifts, [gift]);
    assert.deepEqual(parsed.data.giftCategories, [category]);
  });

  it('reads older backups without gifts as empty lists', () => {
    const data = { ...buildData() };
    delete data.gifts;
    delete data.giftCategories;
    const parsed = parseBackup(JSON.stringify(buildFile(data)));

    assert.deepEqual(parsed.data.gifts, []);
    assert.deepEqual(parsed.data.giftCategories, []);
  });

  it('rejects a gift with no value, a duplicate gift, or a category that shadows a built-in', () => {
    const good = {
      id: 'gift-1',
      amount: 10,
      categoryId: 'gift',
      date: '2026-11-18T08:00:00.000Z',
      createdAt: '2026-11-18T08:00:00.000Z',
    };
    assert.throws(() => parseBackup(JSON.stringify(buildFile({ ...buildData(), gifts: [{ ...good, amount: 0 }] as never }))), BackupParseError);
    assert.throws(() => parseBackup(JSON.stringify(buildFile({ ...buildData(), gifts: [good, good] as never }))), BackupParseError);
    assert.throws(
      () => parseBackup(JSON.stringify(buildFile({
        ...buildData(),
        giftCategories: [{ id: 'education', name: 'Mine', icon: 'tag-heart-outline', hue: 'slate' }],
      }))),
      /reserved id/,
    );
    // Optional fields from a minimal gift fill in with safe defaults.
    const parsed = parseBackup(JSON.stringify(buildFile({ ...buildData(), gifts: [good] as never })));
    assert.deepEqual(parsed.data.gifts?.[0], {
      ...good,
      isEstimate: false,
      giver: '',
      endDate: null,
      note: '',
      thanked: false,
      gratitudeNote: '',
      updatedAt: good.createdAt,
    });
  });

  it('reads older backups without saved quotes as an empty list', () => {
    const data = { ...buildData() };
    delete data.savedQuotes;
    delete data.todos;
    const parsed = parseBackup(JSON.stringify(buildFile(data)));

    assert.deepEqual(parsed.data.savedQuotes, []);
    assert.deepEqual(parsed.data.todos, []);
  });

  it('rejects a saved quote without text or with a duplicate id', () => {
    const good = { id: 'q1', quote: 'Q', author: 'A', savedAt: '2026-11-16T08:00:00.000Z' };
    assert.throws(
      () => parseBackup(JSON.stringify(buildFile({ ...buildData(), savedQuotes: [{ ...good, quote: ' ' }] }))),
      /cannot be empty/i,
    );
    assert.throws(
      () => parseBackup(JSON.stringify(buildFile({ ...buildData(), savedQuotes: [good, good] }))),
      BackupParseError,
    );
  });

  it('defaults the current-cycle payment for older reminders', () => {
    const reminder = { ...buildData().reminders[0] };
    delete reminder.paidAmountCurrentCycle;
    const parsed = parseBackup(JSON.stringify(buildFile({ ...buildData(), reminders: [reminder] })));

    assert.equal(parsed.data.reminders[0].paidAmountCurrentCycle, 0);
  });

  it("keeps note folders, and each note's folder and quote", () => {
    const data = buildData();
    data.notes = [{ ...data.notes[0], folderId: 'f1', quote: { id: 'q1', quote: 'Win the day.', author: 'CashTrack' } }];
    data.noteFolders = [{ id: 'f1', name: 'Work', icon: 'briefcase-outline', hue: 'slate' }];
    const parsed = parseBackup(JSON.stringify(buildFile(data)));

    assert.deepEqual(parsed.data.notes, data.notes);
    assert.deepEqual(parsed.data.noteFolders, data.noteFolders);
    // Backups made before folders existed still restore.
    assert.deepEqual(parseBackup(JSON.stringify(buildFile())).data.noteFolders, []);
  });

  it('defaults optional collections and fields', () => {
    const parsed = parseBackup(
      JSON.stringify({
        format: BACKUP_FORMAT,
        version: BACKUP_VERSION,
        exportedAt: '2026-10-24T10:00:00.000Z',
        data: {
          expenses: [{ id: 'e1', amount: 1, category: 'Food', date: '2026-10-01' }],
          preferences,
          notes: [],
          debts: [],
          income: [],
          goals: [],
          contributions: [],
          reminders: [],
          payments: [],
        },
      }),
    );

    assert.equal(parsed.data.expenses[0].note, '');
    assert.deepEqual(parsed.data.recurringSkips, { expense: {}, income: {} });
    assert.deepEqual(parsed.data.attachments, {});
  });
});

describe('backup validation', () => {
  it('rejects files that are not CashTrack backups', () => {
    assert.throws(() => parseBackup('not json'), BackupParseError);
    assert.throws(() => parseBackup('[]'), /not an object/i);
    assert.throws(() => parseBackup('{"format":"other"}'), /not a CashTrack backup/i);
  });

  it('rejects newer or invalid versions', () => {
    const file = buildFile();
    assert.throws(
      () => parseBackup(JSON.stringify({ ...file, version: BACKUP_VERSION + 1 })),
      /newer version/i,
    );
    assert.throws(() => parseBackup(JSON.stringify({ ...file, version: 0 })), /invalid version/i);
    assert.throws(() => parseBackup(JSON.stringify({ ...file, version: '1' })), /must be a number/i);
  });

  it('rejects missing collections and malformed records', () => {
    const file = buildFile();
    assert.throws(
      () => parseBackup(JSON.stringify({ ...file, data: { ...file.data, expenses: undefined } })),
      /Expenses is missing/i,
    );

    const badExpense = buildFile({
      ...buildData(),
      expenses: [{ id: 'e1' } as never],
    });
    assert.throws(() => parseBackup(JSON.stringify(badExpense)), /amount must be a number/i);

    const badDebt = buildFile({
      ...buildData(),
      debts: [{ ...buildData().debts[0], type: 'gift' } as never],
    });
    assert.throws(() => parseBackup(JSON.stringify(badDebt)), /unsupported value/i);

    const badPreferences = buildFile({
      ...buildData(),
      preferences: {} as UserPreferences,
    });
    assert.throws(() => parseBackup(JSON.stringify(badPreferences)), /profile is missing/i);
  });

  it('sanitizes invalid preference fields instead of trusting the backup', () => {
    const file = buildFile({
      ...buildData(),
      preferences: {
        ...preferences,
        countryCode: 'ZZ',
        themeMode: 'neon',
        categoryLimits: { Food: -5, Rent: 100 },
        notifiedThresholds: JSON.parse('{"__proto__":"x","Food":"2026-10-01"}'),
      } as never,
    });
    const parsed = parseBackup(JSON.stringify(file));
    assert.equal(parsed.data.preferences.countryCode, 'BD');
    assert.equal(parsed.data.preferences.themeMode, 'system');
    assert.deepEqual(parsed.data.preferences.categoryLimits, { Rent: 100 });
    assert.deepEqual(parsed.data.preferences.notifiedThresholds, { Food: '2026-10-01' });
    assert.equal(Object.getPrototypeOf(parsed.data.preferences.notifiedThresholds), Object.prototype);
  });

  it('rejects non-string attachment data', () => {
    const file = buildFile({
      ...buildData(),
      attachments: { 'file:///x.jpg': { mimeType: 'image/jpeg', data: 42 as never } },
    });
    assert.throws(() => parseBackup(JSON.stringify(file)), /data must be text/i);
  });

  it('rejects backups with too many attachments', () => {
    const attachments: BackupData['attachments'] = {};
    for (let index = 0; index < 101; index += 1) {
      attachments[`file:///receipts/${index}.jpg`] = { mimeType: 'image/jpeg', data: 'AA==' };
    }
    const file = buildFile({ ...buildData(), attachments });
    assert.throws(() => parseBackup(JSON.stringify(file)), /at most 100 attachments/i);
  });

  it('rejects oversized attachment payloads', () => {
    const file = buildFile({
      ...buildData(),
      attachments: {
        'file:///receipts/huge.jpg': {
          mimeType: 'image/jpeg',
          data: 'a'.repeat(40 * 1024 * 1024 + 1),
        },
      },
    });
    assert.throws(() => parseBackup(JSON.stringify(file)), /attachments are too large/i);
  });

  it('rejects rows the storage layer would drop', () => {
    const zeroAmount = buildFile({
      ...buildData(),
      expenses: [{ ...buildData().expenses[0], amount: 0 }],
    });
    assert.throws(() => parseBackup(JSON.stringify(zeroAmount)), /greater than zero/i);

    const badDate = buildFile({
      ...buildData(),
      income: [{ ...buildData().income[0], date: 'not-a-date' }],
    });
    assert.throws(() => parseBackup(JSON.stringify(badDate)), /not a valid date/i);

    const blankId = buildFile({
      ...buildData(),
      notes: [{ ...buildData().notes[0], id: '  ' }],
    });
    assert.throws(() => parseBackup(JSON.stringify(blankId)), /cannot be empty/i);

    const negativeGoal = buildFile({
      ...buildData(),
      goals: [{ ...buildData().goals[0], targetAmount: -5 }],
    });
    assert.throws(() => parseBackup(JSON.stringify(negativeGoal)), /cannot be negative/i);

    const badPercent = buildFile({
      ...buildData(),
      goals: [{ ...buildData().goals[0], allocationPercent: 140 }],
    });
    assert.throws(() => parseBackup(JSON.stringify(badPercent)), /between 0 and 100/i);

    const zeroReminder = buildFile({
      ...buildData(),
      reminders: [{ ...buildData().reminders[0], amount: 0 }],
    });
    assert.throws(() => parseBackup(JSON.stringify(zeroReminder)), /greater than zero/i);

    const negativeCyclePayment = buildFile({
      ...buildData(),
      reminders: [{ ...buildData().reminders[0], paidAmountCurrentCycle: -1 }],
    });
    assert.throws(() => parseBackup(JSON.stringify(negativeCyclePayment)), /cannot be negative/i);
  });

  it('ignores prototype-polluting map keys', () => {
    const file = buildFile({
      ...buildData(),
      recurringSkips: {
        expense: JSON.parse('{"__proto__":["2026-10"]}') as Record<string, string[]>,
        income: {},
      },
      attachments: JSON.parse('{"__proto__":{"mimeType":"image/jpeg","data":"AA=="}}') as Record<
        string,
        { mimeType: string; data: string }
      >,
    });

    const parsed = parseBackup(JSON.stringify(file));
    assert.equal(
      Object.prototype.hasOwnProperty.call(parsed.data.recurringSkips.expense, '__proto__'),
      false,
    );
    assert.equal(Object.prototype.hasOwnProperty.call(parsed.data.attachments, '__proto__'), false);
  });

  it('rejects duplicate ids before anything is restored', () => {
    const duplicateExpenses = buildFile({
      ...buildData(),
      expenses: [buildData().expenses[0], { ...buildData().expenses[0] }],
    });
    assert.throws(() => parseBackup(JSON.stringify(duplicateExpenses)), /duplicate id/i);

    const duplicatePayments = buildFile({
      ...buildData(),
      payments: [buildData().payments[0], { ...buildData().payments[0] }],
    });
    assert.throws(() => parseBackup(JSON.stringify(duplicatePayments)), /duplicate id/i);
  });
});

describe('attachment helpers', () => {
  it('lists expense receipts and profile images once each', () => {
    const data = buildData();
    data.preferences = {
      ...preferences,
      profile: {
        ...preferences.profile,
        coverPhotoUri: 'file:///docs/cover.jpg',
        profilePhotoUri: 'file:///docs/receipts/receipt-1.jpg',
      },
    };

    assert.deepEqual(listAttachmentUris(data).sort(), [
      'file:///docs/cover.jpg',
      'file:///docs/receipts/receipt-1.jpg',
    ]);
  });

  it('ignores remote preset banners and non-file URIs', () => {
    const data = buildData();
    data.preferences = {
      ...preferences,
      profile: {
        ...preferences.profile,
        coverPhotoUri: 'https://images.unsplash.com/photo-1508739773434-c26b3d09e071',
        profilePhotoUri: 'default-cover',
      },
    };
    data.expenses[0].receiptUri = 'https://example.com/receipt.jpg';

    assert.deepEqual(listAttachmentUris(data), []);
  });

  it('remaps recreated attachment files', () => {
    const data = buildData();
    data.preferences = {
      ...preferences,
      profile: {
        ...preferences.profile,
        coverPhotoUri: 'file:///docs/cover.jpg',
        profilePhotoUri: 'file:///docs/avatar.jpg',
      },
    };

    const remapped = remapAttachmentUris(data, {
      'file:///docs/receipts/receipt-1.jpg': 'file:///docs/receipts/restored-1.jpg',
      'file:///docs/cover.jpg': 'file:///docs/restored-cover.jpg',
    });

    assert.equal(remapped.expenses[0].receiptUri, 'file:///docs/receipts/restored-1.jpg');
    assert.equal(remapped.preferences.profile.coverPhotoUri, 'file:///docs/restored-cover.jpg');
    assert.equal(remapped.preferences.profile.profilePhotoUri, undefined);
  });

  it('drops unregistered local paths but keeps remote references', () => {
    const data = buildData();
    data.expenses[0].receiptUri = 'file:///data/user/0/com.shovon.cashtrack/files/cashtrack.db';
    data.preferences = {
      ...preferences,
      profile: {
        ...preferences.profile,
        coverPhotoUri: 'https://example.com/cover.jpg',
        profilePhotoUri: 'file:///data/user/0/com.shovon.cashtrack/files/secrets.txt',
      },
    };

    const remapped = remapAttachmentUris(data, {});

    assert.equal(remapped.expenses[0].receiptUri, undefined);
    assert.equal(remapped.preferences.profile.coverPhotoUri, 'https://example.com/cover.jpg');
    assert.equal(remapped.preferences.profile.profilePhotoUri, undefined);
  });
});

describe('collectStoredImageUris', () => {
  it('collects local receipts and profile images from stored JSON', () => {
    const expenses = JSON.stringify([
      { id: '1', receiptUri: 'file:///docs/receipts/receipt-1.jpg' },
      { id: '2', receiptUri: 'https://example.com/receipt.jpg' },
      { id: '3' },
      null,
      'not-an-object',
    ]);
    const storedPreferences = JSON.stringify({
      profile: {
        coverPhotoUri: 'file:///docs/cover-1.jpg',
        profilePhotoUri: 'file:///docs/avatar-2.png',
      },
    });

    assert.deepEqual([...collectStoredImageUris(expenses, storedPreferences)].sort(), [
      'file:///docs/avatar-2.png',
      'file:///docs/cover-1.jpg',
      'file:///docs/receipts/receipt-1.jpg',
    ]);
  });

  it('ignores missing and non-file values', () => {
    assert.deepEqual(
      [...collectStoredImageUris(null, JSON.stringify({ profile: { coverPhotoUri: 'default-cover' } }))],
      [],
    );
    assert.deepEqual([...collectStoredImageUris('[]', undefined)], []);
  });

  it('never throws on corrupt stored data', () => {
    assert.deepEqual([...collectStoredImageUris('{oops', '[1,2]')], []);
    assert.deepEqual(
      [...collectStoredImageUris('[]', JSON.stringify({ profile: 'unexpected' }))],
      [],
    );
  });
});
