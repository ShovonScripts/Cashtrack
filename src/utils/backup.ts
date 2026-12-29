import type { DebtPayment, DebtRecord, DebtStatus, DebtType } from '@/types/debt';
import type { Expense, RecurringFrequency } from '@/types/expense';
import type {
  AllocationType,
  GoalContribution,
  GoalFrequency,
  GoalStatus,
  MoneyGoal,
  PotType,
} from '@/types/goal';
import type { IncomeRecord } from '@/types/income';
import type { Note, NoteColor, NoteFolder } from '@/types/note';
import type {
  CalendarEntry,
  CalendarNotifyBefore,
  CalendarRepeat,
  CalendarSpecialOccasion,
} from '@/types/calendar';
import { isValidTime24, normalizeCalendarEntry, parseDateKey } from './calendar.ts';
import type { TodoCategory, TodoItem, TodoPriority } from '@/types/todo';
import type { SavedQuote } from '@/types/saved-quote';
import type { GiftCategory, ReceivedGift } from '@/types/gift';
import { isBuiltInGiftCategory } from '../constants/gift-categories.ts';
import type { UserPreferences } from '@/types/preferences';
import { sanitizePreferences } from './preferences.ts';
import type {
  FinancialReminder,
  ReminderCategory,
  ReminderPaymentRecord,
  ReminderRepeatType,
  ReminderStatus,
} from '@/types/reminder';

export const BACKUP_FORMAT = 'cashtrack-backup';
export const BACKUP_VERSION = 1;

/** Base64-character ceiling shared by export and import. */
export const MAX_EMBEDDED_ATTACHMENT_CHARS = 40 * 1024 * 1024;
export const MAX_BACKUP_ATTACHMENTS = 100;
/** Refuse oversized files before reading them fully into memory. */
export const MAX_BACKUP_FILE_BYTES = 64 * 1024 * 1024;

export type BackupAttachment = {
  mimeType: string;
  data: string;
};

export type BackupRecurringSkips = {
  expense: Record<string, string[]>;
  income: Record<string, string[]>;
};

export type BackupData = {
  expenses: Expense[];
  preferences: UserPreferences;
  notes: Note[];
  /** Absent in backups made before note folders existed. */
  noteFolders?: NoteFolder[];
  /** Absent in backups made before the unified Calendar existed. */
  calendarEntries?: CalendarEntry[];
  todos?: TodoItem[];
  /** Absent in backups made before saved quotes existed. */
  savedQuotes?: SavedQuote[];
  /** Absent in backups made before Gifts Received existed. */
  gifts?: ReceivedGift[];
  /** The person's own gift categories; built-in ones live in code. */
  giftCategories?: GiftCategory[];
  debts: DebtRecord[];
  income: IncomeRecord[];
  goals: MoneyGoal[];
  contributions: GoalContribution[];
  reminders: FinancialReminder[];
  payments: ReminderPaymentRecord[];
  recurringSkips: BackupRecurringSkips;
  attachments: Record<string, BackupAttachment>;
};

export type BackupFile = {
  format: typeof BACKUP_FORMAT;
  version: number;
  exportedAt: string;
  appVersion?: string;
  data: BackupData;
};

export class BackupParseError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'BackupParseError';
  }
}

const RECURRING_FREQUENCIES: readonly RecurringFrequency[] = ['weekly', 'monthly', 'yearly'];
const NOTE_COLORS: readonly NoteColor[] = ['default', 'red', 'blue', 'green', 'yellow', 'purple'];
const DEBT_TYPES: readonly DebtType[] = ['lent', 'borrowed'];
const DEBT_STATUSES: readonly DebtStatus[] = ['active', 'settled'];
const GOAL_FREQUENCIES: readonly GoalFrequency[] = [
  'daily',
  'weekly',
  'monthly',
  'quarterly',
  'half-yearly',
  'yearly',
];
const GOAL_STATUSES: readonly GoalStatus[] = ['active', 'completed'];
const POT_TYPES: readonly PotType[] = ['general', 'emergency', 'children', 'piggy_bank', 'dream'];
const ALLOCATION_TYPES: readonly AllocationType[] = ['manual', 'percentage', 'flexible'];
const REMINDER_CATEGORIES: readonly ReminderCategory[] = [
  'Bills',
  'EMI',
  'Loan',
  'Rent',
  'Credit Card',
  'Insurance',
  'Subscription',
  'Education',
  'Tax',
  'Utilities',
  'Other',
];
const REPEAT_TYPES: readonly ReminderRepeatType[] = ['one-time', 'weekly', 'monthly', 'yearly'];
const REMINDER_STATUSES: readonly ReminderStatus[] = [
  'upcoming',
  'due_today',
  'overdue',
  'paid',
  'skipped',
];

type RawRecord = Record<string, unknown>;

function isRecord(value: unknown): value is RawRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function fail(message: string): never {
  throw new BackupParseError(message);
}

function asRecord(value: unknown, label: string): RawRecord {
  if (!isRecord(value)) fail(`${label} is not an object.`);
  return value;
}

function asArray(value: unknown, label: string): unknown[] {
  if (!Array.isArray(value)) fail(`${label} is missing or not a list.`);
  return value;
}

function asString(value: unknown, label: string): string {
  if (typeof value !== 'string') fail(`${label} must be text.`);
  return value;
}

function asNumber(value: unknown, label: string): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) fail(`${label} must be a number.`);
  return value;
}

function asBoolean(value: unknown, label: string): boolean {
  if (typeof value !== 'boolean') fail(`${label} must be true or false.`);
  return value;
}

function asNonEmptyString(value: unknown, label: string): string {
  const text = asString(value, label);
  if (text.trim() === '') fail(`${label} cannot be empty.`);
  return text;
}

function asPositiveNumber(value: unknown, label: string): number {
  const amount = asNumber(value, label);
  if (amount <= 0) fail(`${label} must be greater than zero.`);
  return amount;
}

function asNonNegativeNumber(value: unknown, label: string): number {
  const amount = asNumber(value, label);
  if (amount < 0) fail(`${label} cannot be negative.`);
  return amount;
}

function asDateString(value: unknown, label: string): string {
  const date = asString(value, label);
  if (Number.isNaN(new Date(date).getTime())) fail(`${label} is not a valid date.`);
  return date;
}

function optionalDateStringOrNull(value: unknown, label: string): string | null | undefined {
  if (value === undefined || value === null) return value;
  return asDateString(value, label);
}

function assertUniqueIds(rows: readonly { id: string }[], label: string): void {
  const seen = new Set<string>();
  for (const row of rows) {
    if (seen.has(row.id)) fail(`${label} contains the duplicate id "${row.id}".`);
    seen.add(row.id);
  }
}

function asOneOf<T extends string>(value: unknown, allowed: readonly T[], label: string): T {
  if (typeof value !== 'string' || !allowed.includes(value as T)) {
    fail(`${label} has an unsupported value.`);
  }
  return value as T;
}

function optionalString(value: unknown, label: string): string | undefined {
  if (value === undefined) return undefined;
  return asString(value, label);
}

function optionalStringOrNull(value: unknown, label: string): string | null | undefined {
  if (value === undefined) return undefined;
  if (value === null) return null;
  return asString(value, label);
}

function optionalNumberOrNull(value: unknown, label: string): number | null | undefined {
  if (value === undefined) return undefined;
  if (value === null) return null;
  return asNumber(value, label);
}

function optionalBoolean(value: unknown, label: string): boolean | undefined {
  if (value === undefined) return undefined;
  return asBoolean(value, label);
}

function parseExpense(raw: unknown, index: number): Expense {
  const label = `Expense ${index + 1}`;
  const row = asRecord(raw, label);
  const expense: Expense = {
    id: asNonEmptyString(row.id, `${label} id`),
    amount: asPositiveNumber(row.amount, `${label} amount`),
    category: asNonEmptyString(row.category, `${label} category`),
    date: asDateString(row.date, `${label} date`),
    note: row.note === undefined ? '' : asString(row.note, `${label} note`),
  };
  const isRecurring = optionalBoolean(row.isRecurring, `${label} recurring flag`);
  if (isRecurring !== undefined) expense.isRecurring = isRecurring;
  if (row.recurringFrequency !== undefined) {
    expense.recurringFrequency = asOneOf(
      row.recurringFrequency,
      RECURRING_FREQUENCIES,
      `${label} recurring frequency`,
    );
  }
  const recurringEndDate = optionalDateStringOrNull(row.recurringEndDate, `${label} recurring end date`);
  if (recurringEndDate !== undefined) expense.recurringEndDate = recurringEndDate;
  const recurringParentId = optionalString(row.recurringParentId, `${label} recurring parent id`);
  if (recurringParentId !== undefined) expense.recurringParentId = recurringParentId;
  const receiptUri = optionalString(row.receiptUri, `${label} receipt`);
  if (receiptUri !== undefined) expense.receiptUri = receiptUri;
  return expense;
}

function parseNote(raw: unknown, index: number): Note {
  const label = `Note ${index + 1}`;
  const row = asRecord(raw, label);
  const note: Note = {
    id: asNonEmptyString(row.id, `${label} id`),
    title: asString(row.title, `${label} title`),
    content: asString(row.content, `${label} content`),
    color: asOneOf(row.color, NOTE_COLORS, `${label} color`),
    updatedAt: asDateString(row.updatedAt, `${label} updated date`),
  };
  const folderId = optionalStringOrNull(row.folderId, `${label} folder`);
  if (folderId !== undefined) note.folderId = folderId;
  if (row.quote !== undefined) {
    const quote = asRecord(row.quote, `${label} quote`);
    note.quote = {
      id: asNonEmptyString(quote.id, `${label} quote id`),
      quote: asNonEmptyString(quote.quote, `${label} quote text`),
      author: asNonEmptyString(quote.author, `${label} quote author`),
    };
  }
  return note;
}

function parseNoteFolder(raw: unknown, index: number): NoteFolder {
  const label = `Note folder ${index + 1}`;
  const row = asRecord(raw, label);
  return {
    id: asNonEmptyString(row.id, `${label} id`),
    name: asNonEmptyString(row.name, `${label} name`),
    icon: asNonEmptyString(row.icon, `${label} icon`),
    hue: asNonEmptyString(row.hue, `${label} colour`),
  };
}

const CALENDAR_REPEATS: readonly CalendarRepeat[] = ['none', 'daily', 'weekly', 'monthly', 'yearly'];
const CALENDAR_NOTIFY_BEFORE: readonly CalendarNotifyBefore[] = ['none', 'at-time', '15m', '1h', '1d'];
const CALENDAR_OCCASIONS: readonly CalendarSpecialOccasion[] = ['birthday', 'anniversary', 'milestone', 'holiday', 'other'];

function asCalendarDateKey(value: unknown, label: string): string {
  const key = asNonEmptyString(value, label);
  if (!parseDateKey(key)) fail(`${label} is invalid.`);
  return key;
}

function parseCalendarEntry(raw: unknown, index: number): CalendarEntry {
  const label = `Calendar entry ${index + 1}`;
  const row = asRecord(raw, label);

  if (row.kind === 'birthday') {
    const upgraded = normalizeCalendarEntry(row);
    if (!upgraded || upgraded.kind !== 'special') {
      fail(`${label} is invalid.`);
    }
    return upgraded;
  }

  const id = asNonEmptyString(row.id, `${label} id`);
  const createdAt = asDateString(row.createdAt, `${label} created date`);
  const updatedAt = asDateString(row.updatedAt, `${label} updated date`);

  if (row.kind === 'note') {
    return {
      id,
      kind: 'note',
      dateKey: asCalendarDateKey(row.dateKey, `${label} date`),
      title: asString(row.title, `${label} title`),
      content: asString(row.content, `${label} content`),
      color: asOneOf(row.color, NOTE_COLORS, `${label} color`),
      createdAt,
      updatedAt,
    };
  }

  if (row.kind === 'reminder') {
    const time = asNonEmptyString(row.time, `${label} time`);
    if (!isValidTime24(time)) fail(`${label} time is invalid.`);
    const entry: CalendarEntry = {
      id,
      kind: 'reminder',
      dateKey: asCalendarDateKey(row.dateKey, `${label} date`),
      title: asNonEmptyString(row.title, `${label} title`),
      notes: row.notes === undefined ? '' : asString(row.notes, `${label} notes`),
      time,
      repeat: asOneOf(row.repeat, CALENDAR_REPEATS, `${label} repeat`),
      completed: asBoolean(row.completed, `${label} completed flag`),
      createdAt,
      updatedAt,
    };
    if (row.notifyBefore !== undefined) {
      entry.notifyBefore = asOneOf(row.notifyBefore, CALENDAR_NOTIFY_BEFORE, `${label} alert timing`);
    }
    if (row.completedDates !== undefined) {
      entry.completedDates = asArray(row.completedDates, `${label} completed dates`).map((item, i) =>
        asCalendarDateKey(item, `${label} completed date ${i + 1}`),
      );
    }
    return entry;
  }

  if (row.kind === 'special') {
    const month = asNumber(row.month, `${label} month`);
    const day = asNumber(row.day, `${label} day`);
    if (!Number.isInteger(month) || month < 1 || month > 12) fail(`${label} month is invalid.`);
    if (!Number.isInteger(day) || day < 1 || day > 31) fail(`${label} day is invalid.`);
    const entry: CalendarEntry = {
      id,
      kind: 'special',
      title: asNonEmptyString(row.title, `${label} title`),
      occasion: asOneOf(row.occasion, CALENDAR_OCCASIONS, `${label} occasion`),
      month,
      day,
      repeatYearly: asBoolean(row.repeatYearly, `${label} repeat flag`),
      note: row.note === undefined ? '' : asString(row.note, `${label} note`),
      createdAt,
      updatedAt,
    };
    if (row.year !== undefined && row.year !== null) {
      const year = asNumber(row.year, `${label} year`);
      if (!Number.isInteger(year) || year < 1900 || year > 9999) fail(`${label} year is invalid.`);
      entry.year = year;
    } else if (row.year === null) {
      entry.year = null;
    }
    if (row.startYear !== undefined && row.startYear !== null) {
      const startYear = asNumber(row.startYear, `${label} start year`);
      if (!Number.isInteger(startYear) || startYear < 1900 || startYear > 9999) fail(`${label} start year is invalid.`);
      entry.startYear = startYear;
    } else if (row.startYear === null) {
      entry.startYear = null;
    }
    const notifyOnDay = optionalBoolean(row.notifyOnDay, `${label} day-of notification`);
    if (notifyOnDay !== undefined) entry.notifyOnDay = notifyOnDay;
    const notifyDayBefore = optionalBoolean(row.notifyDayBefore, `${label} day-before notification`);
    if (notifyDayBefore !== undefined) entry.notifyDayBefore = notifyDayBefore;
    return entry;
  }

  fail(`${label} has an unknown kind.`);
}

const TODO_PRIORITIES: readonly TodoPriority[] = ['low', 'medium', 'high'];
const TODO_CATEGORIES: readonly TodoCategory[] = ['financial', 'bills', 'personal', 'general'];

function parseTodo(raw: unknown, index: number): TodoItem {
  const label = `Todo ${index + 1}`;
  const row = asRecord(raw, label);
  const todo: TodoItem = {
    id: asNonEmptyString(row.id, `${label} id`),
    title: asNonEmptyString(row.title, `${label} title`),
    completed: asBoolean(row.completed, `${label} completed flag`),
    priority: asOneOf(row.priority, TODO_PRIORITIES, `${label} priority`),
    category: asOneOf(row.category, TODO_CATEGORIES, `${label} category`),
    createdAt: asDateString(row.createdAt, `${label} created date`),
  };
  const dueDate = optionalDateStringOrNull(row.dueDate, `${label} due date`);
  if (dueDate !== undefined && dueDate !== null) todo.dueDate = dueDate;
  const completedAt = optionalDateStringOrNull(row.completedAt, `${label} completed date`);
  if (completedAt !== undefined && completedAt !== null) todo.completedAt = completedAt;
  return todo;
}

function parseSavedQuote(raw: unknown, index: number): SavedQuote {
  const label = `Saved quote ${index + 1}`;
  const row = asRecord(raw, label);
  return {
    id: asNonEmptyString(row.id, `${label} id`),
    quote: asNonEmptyString(row.quote, `${label} text`),
    author: asNonEmptyString(row.author, `${label} author`),
    savedAt: asDateString(row.savedAt, `${label} saved date`),
  };
}

function parseGift(raw: unknown, index: number): ReceivedGift {
  const label = `Gift ${index + 1}`;
  const row = asRecord(raw, label);
  const createdAt = asDateString(row.createdAt, `${label} created date`);
  return {
    id: asNonEmptyString(row.id, `${label} id`),
    amount: asPositiveNumber(row.amount, `${label} value`),
    isEstimate: optionalBoolean(row.isEstimate, `${label} estimate flag`) ?? false,
    categoryId: asNonEmptyString(row.categoryId, `${label} category`),
    giver: optionalString(row.giver, `${label} giver`) ?? '',
    date: asDateString(row.date, `${label} date`),
    endDate: optionalDateStringOrNull(row.endDate, `${label} end date`) ?? null,
    note: optionalString(row.note, `${label} note`) ?? '',
    thanked: optionalBoolean(row.thanked, `${label} thanked flag`) ?? false,
    gratitudeNote: optionalString(row.gratitudeNote, `${label} gratitude note`) ?? '',
    createdAt,
    updatedAt: row.updatedAt === undefined ? createdAt : asDateString(row.updatedAt, `${label} updated date`),
  };
}

function parseGiftCategory(raw: unknown, index: number): GiftCategory {
  const label = `Gift category ${index + 1}`;
  const row = asRecord(raw, label);
  const id = asNonEmptyString(row.id, `${label} id`);
  // A custom category may never shadow a built-in one.
  if (isBuiltInGiftCategory(id)) fail(`${label} uses a reserved id.`);
  return {
    id,
    name: asNonEmptyString(row.name, `${label} name`),
    icon: asNonEmptyString(row.icon, `${label} icon`),
    hue: asNonEmptyString(row.hue, `${label} colour`),
  };
}

function parseDebtPayment(raw: unknown, debtLabel: string, index: number): DebtPayment {
  const label = `${debtLabel} payment ${index + 1}`;
  const row = asRecord(raw, label);
  return {
    id: asNonEmptyString(row.id, `${label} id`),
    debtId: asNonEmptyString(row.debtId, `${label} debt id`),
    amount: asPositiveNumber(row.amount, `${label} amount`),
    date: asDateString(row.date, `${label} date`),
    note: row.note === undefined ? '' : asString(row.note, `${label} note`),
  };
}

function parseDebt(raw: unknown, index: number): DebtRecord {
  const label = `Debt ${index + 1}`;
  const row = asRecord(raw, label);
  const debt: DebtRecord = {
    id: asNonEmptyString(row.id, `${label} id`),
    personName: asNonEmptyString(row.personName, `${label} person name`),
    amount: asPositiveNumber(row.amount, `${label} amount`),
    type: asOneOf(row.type, DEBT_TYPES, `${label} type`),
    date: asDateString(row.date, `${label} date`),
    status: asOneOf(row.status, DEBT_STATUSES, `${label} status`),
    note: row.note === undefined ? '' : asString(row.note, `${label} note`),
  };
  const dueDate = optionalDateStringOrNull(row.dueDate, `${label} due date`);
  if (dueDate !== undefined) debt.dueDate = dueDate;
  const settledDate = optionalDateStringOrNull(row.settledDate, `${label} settled date`);
  if (settledDate !== undefined) debt.settledDate = settledDate;
  if (row.payments !== undefined) {
    const payments = asArray(row.payments, `${label} payments`).map((payment, paymentIndex) =>
      parseDebtPayment(payment, label, paymentIndex),
    );
    assertUniqueIds(payments, `${label} payments`);
    debt.payments = payments;
  }
  return debt;
}

function parseIncome(raw: unknown, index: number): IncomeRecord {
  const label = `Income ${index + 1}`;
  const row = asRecord(raw, label);
  const income: IncomeRecord = {
    id: asNonEmptyString(row.id, `${label} id`),
    amount: asPositiveNumber(row.amount, `${label} amount`),
    date: asDateString(row.date, `${label} date`),
    note: row.note === undefined ? '' : asString(row.note, `${label} note`),
  };
  const isRecurring = optionalBoolean(row.isRecurring, `${label} recurring flag`);
  if (isRecurring !== undefined) income.isRecurring = isRecurring;
  if (row.recurringFrequency !== undefined) {
    income.recurringFrequency = asOneOf(
      row.recurringFrequency,
      RECURRING_FREQUENCIES,
      `${label} recurring frequency`,
    );
  }
  const recurringEndDate = optionalDateStringOrNull(row.recurringEndDate, `${label} recurring end date`);
  if (recurringEndDate !== undefined) income.recurringEndDate = recurringEndDate;
  const recurringParentId = optionalString(row.recurringParentId, `${label} recurring parent id`);
  if (recurringParentId !== undefined) income.recurringParentId = recurringParentId;
  return income;
}

function parseGoal(raw: unknown, index: number): MoneyGoal {
  const label = `Goal ${index + 1}`;
  const row = asRecord(raw, label);
  const goal: MoneyGoal = {
    id: asNonEmptyString(row.id, `${label} id`),
    title: asNonEmptyString(row.title, `${label} title`),
    targetAmount: asNonNegativeNumber(row.targetAmount, `${label} target amount`),
    startDate: asDateString(row.startDate, `${label} start date`),
    frequency: asOneOf(row.frequency, GOAL_FREQUENCIES, `${label} frequency`),
    status: asOneOf(row.status, GOAL_STATUSES, `${label} status`),
    potType: asOneOf(row.potType ?? 'general', POT_TYPES, `${label} pot type`),
    allocationType: asOneOf(
      row.allocationType ?? 'manual',
      ALLOCATION_TYPES,
      `${label} allocation type`,
    ),
    allocationPercent: optionalNumberOrNull(row.allocationPercent, `${label} allocation percent`) ?? null,
    icon: row.icon === undefined ? 'piggy-bank' : asString(row.icon, `${label} icon`),
  };
  const allocationPercent = goal.allocationPercent;
  if (allocationPercent !== null && (allocationPercent < 0 || allocationPercent > 100)) {
    fail(`${label} allocation percent must be between 0 and 100.`);
  }
  const deadlineDate = optionalDateStringOrNull(row.deadlineDate, `${label} deadline`);
  if (deadlineDate !== undefined) goal.deadlineDate = deadlineDate;
  return goal;
}

function parseContribution(raw: unknown, index: number): GoalContribution {
  const label = `Contribution ${index + 1}`;
  const row = asRecord(raw, label);
  const contribution: GoalContribution = {
    id: asNonEmptyString(row.id, `${label} id`),
    goalId: asNonEmptyString(row.goalId, `${label} goal id`),
    amount: asPositiveNumber(row.amount, `${label} amount`),
    date: asDateString(row.date, `${label} date`),
    note: row.note === undefined ? '' : asString(row.note, `${label} note`),
  };
  const sourceIncomeId = optionalStringOrNull(row.sourceIncomeId, `${label} source income`);
  if (sourceIncomeId !== undefined) contribution.sourceIncomeId = sourceIncomeId;
  return contribution;
}

function parseReminder(raw: unknown, index: number): FinancialReminder {
  const label = `Reminder ${index + 1}`;
  const row = asRecord(raw, label);
  const reminder: FinancialReminder = {
    id: asNonEmptyString(row.id, `${label} id`),
    title: asNonEmptyString(row.title, `${label} title`),
    amount: optionalNumberOrNull(row.amount, `${label} amount`) ?? null,
    isVariableAmount: row.isVariableAmount === undefined ? false : asBoolean(row.isVariableAmount, `${label} variable amount`),
    category: asOneOf(row.category, REMINDER_CATEGORIES, `${label} category`),
    dueDate: asDateString(row.dueDate, `${label} due date`),
    repeatType: asOneOf(row.repeatType, REPEAT_TYPES, `${label} repeat type`),
    status: asOneOf(row.status, REMINDER_STATUSES, `${label} status`),
    notes: row.notes === undefined ? '' : asString(row.notes, `${label} notes`),
    paidAmountCurrentCycle: 0,
    isAlarm: row.isAlarm === undefined ? false : asBoolean(row.isAlarm, `${label} alarm flag`),
    createdAt: asDateString(row.createdAt, `${label} created date`),
    updatedAt: asDateString(row.updatedAt, `${label} updated date`),
  };
  if (reminder.amount !== null && reminder.amount <= 0) {
    fail(`${label} amount must be greater than zero.`);
  }
  const originalDueDate = optionalDateStringOrNull(row.originalDueDate, `${label} original due date`);
  if (originalDueDate !== undefined) reminder.originalDueDate = originalDueDate;
  const totalAmount = optionalNumberOrNull(row.totalAmount, `${label} total amount`);
  if (totalAmount !== undefined) {
    if (totalAmount !== null && totalAmount < 0) fail(`${label} total amount cannot be negative.`);
    reminder.totalAmount = totalAmount;
  }
  const installmentAmount = optionalNumberOrNull(row.installmentAmount, `${label} installment amount`);
  if (installmentAmount !== undefined) {
    if (installmentAmount !== null && installmentAmount <= 0) {
      fail(`${label} installment amount must be greater than zero.`);
    }
    reminder.installmentAmount = installmentAmount;
  }
  const totalInstallments = optionalNumberOrNull(row.totalInstallments, `${label} total installments`);
  if (totalInstallments !== undefined) {
    if (totalInstallments !== null && (!Number.isInteger(totalInstallments) || totalInstallments < 0)) {
      fail(`${label} total installments must be a whole number of at least 0.`);
    }
    reminder.totalInstallments = totalInstallments;
  }
  const paidInstallments = optionalNumberOrNull(row.paidInstallments, `${label} paid installments`);
  if (paidInstallments !== undefined) {
    if (paidInstallments !== null && (!Number.isInteger(paidInstallments) || paidInstallments < 0)) {
      fail(`${label} paid installments must be a whole number of at least 0.`);
    }
    reminder.paidInstallments = paidInstallments ?? 0;
  }
  const paidAmountCurrentCycle = optionalNumberOrNull(row.paidAmountCurrentCycle, `${label} paid amount this cycle`);
  if (paidAmountCurrentCycle !== undefined) {
    if (paidAmountCurrentCycle !== null && paidAmountCurrentCycle < 0) {
      fail(`${label} paid amount this cycle cannot be negative.`);
    }
    reminder.paidAmountCurrentCycle = paidAmountCurrentCycle ?? 0;
  }
  const alarmTime = optionalStringOrNull(row.alarmTime, `${label} alarm time`);
  if (alarmTime !== undefined) reminder.alarmTime = alarmTime;
  return reminder;
}

function parsePayment(raw: unknown, index: number): ReminderPaymentRecord {
  const label = `Reminder payment ${index + 1}`;
  const row = asRecord(raw, label);
  const payment: ReminderPaymentRecord = {
    id: asNonEmptyString(row.id, `${label} id`),
    reminderId: asNonEmptyString(row.reminderId, `${label} reminder id`),
    amount: asPositiveNumber(row.amount, `${label} amount`),
    paidDate: asDateString(row.paidDate, `${label} paid date`),
    createdAt: asDateString(row.createdAt, `${label} created date`),
  };
  const expenseId = optionalStringOrNull(row.expenseId, `${label} expense id`);
  if (expenseId !== undefined) payment.expenseId = expenseId;
  const notes = optionalString(row.notes, `${label} notes`);
  if (notes !== undefined) payment.notes = notes;
  return payment;
}

function parsePreferences(raw: unknown): UserPreferences {
  const row = asRecord(raw, 'Preferences');
  if (!isRecord(row.profile)) fail('Preferences profile is missing or invalid.');
  try {
    return sanitizePreferences(row);
  } catch (error) {
    fail(`Preferences are invalid: ${error instanceof Error ? error.message : String(error)}`);
  }
}

function isUnsafeKey(key: string): boolean {
  return key === '__proto__' || key === 'constructor' || key === 'prototype';
}

function parseSkipGroup(raw: unknown, label: string): Record<string, string[]> {
  if (raw === undefined) return {};
  const row = asRecord(raw, label);
  const result: Record<string, string[]> = {};
  for (const [key, periods] of Object.entries(row)) {
    if (isUnsafeKey(key)) continue;
    result[key] = asArray(periods, `${label} periods`).map((period, index) =>
      asString(period, `${label} period ${index + 1}`),
    );
  }
  return result;
}

function parseRecurringSkips(raw: unknown): BackupRecurringSkips {
  if (raw === undefined) return { expense: {}, income: {} };
  const row = asRecord(raw, 'Recurring skips');
  return {
    expense: parseSkipGroup(row.expense, 'Expense recurring skips'),
    income: parseSkipGroup(row.income, 'Income recurring skips'),
  };
}

function parseAttachments(raw: unknown): Record<string, BackupAttachment> {
  if (raw === undefined) return {};
  const row = asRecord(raw, 'Attachments');
  const result: Record<string, BackupAttachment> = {};
  let embeddedChars = 0;
  let count = 0;
  for (const [uri, value] of Object.entries(row)) {
    if (isUnsafeKey(uri)) continue;
    count += 1;
    if (count > MAX_BACKUP_ATTACHMENTS) {
      fail(`Backups can include at most ${MAX_BACKUP_ATTACHMENTS} attachments.`);
    }
    const attachment = asRecord(value, `Attachment ${uri}`);
    const data = asString(attachment.data, `Attachment ${uri} data`);
    embeddedChars += data.length;
    if (embeddedChars > MAX_EMBEDDED_ATTACHMENT_CHARS) {
      fail('Backup attachments are too large to restore.');
    }
    result[uri] = {
      mimeType: attachment.mimeType === undefined
        ? 'application/octet-stream'
        : asString(attachment.mimeType, `Attachment ${uri} type`),
      data,
    };
  }
  return result;
}

export function serializeBackup(file: BackupFile): string {
  return JSON.stringify(file, null, 2);
}

/**
 * Validates a backup file before any existing data is touched. Throws
 * `BackupParseError` with a user-safe message for anything unexpected, so a
 * malformed file can never partially overwrite the user's data.
 */
export function parseBackup(raw: string): BackupFile {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    fail('This file is not valid JSON.');
  }

  const root = asRecord(parsed, 'Backup file');
  if (root.format !== BACKUP_FORMAT) {
    fail('This is not a CashTrack backup file.');
  }

  const version = asNumber(root.version, 'Backup version');
  if (!Number.isInteger(version) || version < 1) {
    fail('This backup reports an invalid version.');
  }
  if (version > BACKUP_VERSION) {
    fail('This backup was created by a newer version of CashTrack. Update the app first.');
  }

  const data = asRecord(root.data, 'Backup data');
  const expenses = asArray(data.expenses, 'Expenses').map(parseExpense);
  const notes = asArray(data.notes, 'Notes').map(parseNote);
  const noteFolders = data.noteFolders === undefined
    ? []
    : asArray(data.noteFolders, 'Note folders').map(parseNoteFolder);
  const calendarEntries = data.calendarEntries === undefined
    ? []
    : asArray(data.calendarEntries, 'Calendar entries').map(parseCalendarEntry);
  const todos = data.todos === undefined ? [] : asArray(data.todos, 'Todos').map(parseTodo);
  const savedQuotes = data.savedQuotes === undefined
    ? []
    : asArray(data.savedQuotes, 'Saved quotes').map(parseSavedQuote);
  const gifts = data.gifts === undefined ? [] : asArray(data.gifts, 'Gifts').map(parseGift);
  const giftCategories = data.giftCategories === undefined
    ? []
    : asArray(data.giftCategories, 'Gift categories').map(parseGiftCategory);
  const debts = asArray(data.debts, 'Debts').map(parseDebt);
  const income = asArray(data.income, 'Income').map(parseIncome);
  const goals = asArray(data.goals, 'Goals').map(parseGoal);
  const contributions = asArray(data.contributions, 'Goal contributions').map(parseContribution);
  const reminders = asArray(data.reminders, 'Reminders').map(parseReminder);
  const payments = asArray(data.payments, 'Reminder payments').map(parsePayment);

  assertUniqueIds(expenses, 'Expenses');
  assertUniqueIds(todos, 'Todos');
  assertUniqueIds(savedQuotes, 'Saved quotes');
  assertUniqueIds(gifts, 'Gifts');
  assertUniqueIds(giftCategories, 'Gift categories');
  assertUniqueIds(notes, 'Notes');
  assertUniqueIds(noteFolders, 'Note folders');
  assertUniqueIds(calendarEntries, 'Calendar entries');
  assertUniqueIds(debts, 'Debts');
  assertUniqueIds(income, 'Income');
  assertUniqueIds(goals, 'Goals');
  assertUniqueIds(contributions, 'Goal contributions');
  assertUniqueIds(reminders, 'Reminders');
  assertUniqueIds(payments, 'Reminder payments');

  const exportedAt = typeof root.exportedAt === 'string' && !Number.isNaN(new Date(root.exportedAt).getTime())
    ? root.exportedAt
    : new Date().toISOString();

  return {
    format: BACKUP_FORMAT,
    version,
    exportedAt,
    appVersion: typeof root.appVersion === 'string' ? root.appVersion : undefined,
    data: {
      expenses,
      preferences: parsePreferences(data.preferences),
      notes,
      noteFolders,
      calendarEntries,
      todos,
      savedQuotes,
      gifts,
      giftCategories,
      debts,
      income,
      goals,
      contributions,
      reminders,
      payments,
      recurringSkips: parseRecurringSkips(data.recurringSkips),
      attachments: parseAttachments(data.attachments),
    },
  };
}

function collectAttachmentUris(data: BackupData): string[] {
  const uris = new Set<string>();
  // Remote preset banners and picker cache URIs are not portable files, so only
  // local `file://` images are embedded in a backup.
  const add = (uri: string | undefined) => {
    if (uri && uri.startsWith('file://')) uris.add(uri);
  };
  for (const expense of data.expenses) {
    add(expense.receiptUri);
  }
  add(data.preferences.profile.coverPhotoUri);
  add(data.preferences.profile.profilePhotoUri);
  return [...uris];
}

/** Lists every local image URI that should be embedded in the backup file. */
export function listAttachmentUris(data: BackupData): string[] {
  return collectAttachmentUris(data);
}

/**
 * Local image URIs referenced by the stored expenses and preferences that a
 * restore is about to replace. Unreadable raw values are ignored so a partial
 * parse can never cause a still-referenced file to be deleted.
 */
export function collectStoredImageUris(
  rawExpenses: string | null | undefined,
  rawPreferences: string | null | undefined,
): Set<string> {
  const uris = new Set<string>();
  const add = (value: unknown) => {
    if (typeof value === 'string' && value.startsWith('file://')) uris.add(value);
  };

  try {
    const expenses: unknown = rawExpenses ? JSON.parse(rawExpenses) : null;
    if (Array.isArray(expenses)) {
      for (const row of expenses) {
        if (row && typeof row === 'object') {
          add((row as { receiptUri?: unknown }).receiptUri);
        }
      }
    }
  } catch {
    // Ignore corrupt expense data: erring towards keeping files is safer.
  }

  try {
    const preferences: unknown = rawPreferences ? JSON.parse(rawPreferences) : null;
    if (preferences && typeof preferences === 'object') {
      const profile = (preferences as { profile?: unknown }).profile;
      if (profile && typeof profile === 'object') {
        add((profile as { coverPhotoUri?: unknown }).coverPhotoUri);
        add((profile as { profilePhotoUri?: unknown }).profilePhotoUri);
      }
    }
  } catch {
    // Ignore corrupt preference data: erring towards keeping files is safer.
  }

  return uris;
}

/** Rewrites image URIs after their files have been recreated during a restore. */
export function remapAttachmentUris(data: BackupData, mapping: Record<string, string>): BackupData {
  const replace = (uri: unknown): string | undefined => {
    if (typeof uri !== 'string' || uri.length === 0) return undefined;
    // A local path that the restore did not recreate cannot be trusted: it may
    // point at any file in the app sandbox and would be deleted later by
    // deleteLocalFile/deleteLocalReceipt. Remote or bundled references are safe.
    if (uri.startsWith('file://')) return mapping[uri];
    return uri;
  };

  const profile = data.preferences.profile;
  const preferences: UserPreferences = {
    ...data.preferences,
    profile: {
      ...profile,
      coverPhotoUri: replace(profile.coverPhotoUri),
      profilePhotoUri: replace(profile.profilePhotoUri),
    },
  };

  return {
    ...data,
    preferences,
    expenses: data.expenses.map((expense) => ({
      ...expense,
      receiptUri: replace(expense.receiptUri),
    })),
  };
}
