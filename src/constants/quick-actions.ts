/**
 * Catalog of all real tools and quick actions that can be placed on the Home
 * Quick Actions grid. Kept free of React Native and `@/` imports so it runs
 * under the Node test runner as well as the app.
 */

export type QuickActionColorKey =
  | 'violet'
  | 'red'
  | 'sky'
  | 'skyLight'
  | 'teal'
  | 'rose'
  | 'emerald'
  | 'bronze'
  | 'crimson'
  | 'leaf'
  | 'indigo'
  | 'orchid'
  | 'gold'
  | 'blue'
  | 'lime';

export type QuickActionGroup = 'tool' | 'money' | 'insight';

export type QuickActionDefinition = {
  id: string;
  label: string;
  hint: string;
  /** MaterialCommunityIcons glyph name. */
  icon: string;
  route: string;
  colorKey: QuickActionColorKey;
  group: QuickActionGroup;
};

export const MAX_QUICK_ACTIONS = 8;

export const DEFAULT_QUICK_ACTION_IDS: readonly string[] = [
  'notes',
  'todo',
  'calculator',
  'calendar',
  'income',
  'bill',
  'debt',
];

export const LEGACY_DEFAULT_QUICK_ACTION_IDS: readonly string[] = [
  'stopwatch',
  'todo',
  'calculator',
  'notes',
  'gift',
  'income',
  'bill',
  'debt',
];

export const QUICK_ACTION_CATALOG: readonly QuickActionDefinition[] = [
  // Everyday tools
  { id: 'stopwatch', label: 'Stopwatch', hint: 'Open Stopwatch & Timer', icon: 'timer-outline', route: '/stopwatch', colorKey: 'violet', group: 'tool' },
  { id: 'todo', label: 'To-Do', hint: 'Open To-Do List', icon: 'checkbox-marked-circle-outline', route: '/todo', colorKey: 'red', group: 'tool' },
  { id: 'calculator', label: 'Calculator', hint: 'Open Calculator', icon: 'calculator-variant-outline', route: '/calculator', colorKey: 'sky', group: 'tool' },
  { id: 'notes', label: 'Notes', hint: 'Open Notes', icon: 'note-text-outline', route: '/notes', colorKey: 'teal', group: 'tool' },
  { id: 'currency', label: 'Currency', hint: 'Open Currency Converter', icon: 'swap-horizontal-circle-outline', route: '/currency', colorKey: 'emerald', group: 'tool' },
  { id: 'quotes', label: 'Quotes', hint: 'Open Daily Quotes', icon: 'format-quote-close-outline', route: '/quotes', colorKey: 'lime', group: 'tool' },
  { id: 'world-clock', label: 'Clocks', hint: 'Open World Clocks', icon: 'earth', route: '/world-clock', colorKey: 'sky', group: 'tool' },
  { id: 'weather', label: 'Weather', hint: 'Open Weather forecast', icon: 'weather-partly-cloudy', route: '/weather', colorKey: 'skyLight', group: 'tool' },

  // Money & records
  { id: 'expense', label: 'Expense', hint: 'Add a new expense', icon: 'cash-minus', route: '/add-expense', colorKey: 'red', group: 'money' },
  { id: 'income', label: 'Income', hint: 'Record income', icon: 'wallet-plus-outline', route: '/income', colorKey: 'emerald', group: 'money' },
  { id: 'bill', label: 'Bill', hint: 'Add a bill reminder', icon: 'calendar-plus-outline', route: '/bills/add', colorKey: 'bronze', group: 'money' },
  { id: 'debt', label: 'Debt', hint: 'Track money lent or borrowed', icon: 'account-cash-outline', route: '/debts/add', colorKey: 'crimson', group: 'money' },
  { id: 'gift', label: 'Gift', hint: 'Add a gift you received', icon: 'gift-outline', route: '/gifts/add', colorKey: 'rose', group: 'money' },
  { id: 'pot', label: 'Save', hint: 'Add a savings pot', icon: 'piggy-bank-outline', route: '/goals/add', colorKey: 'leaf', group: 'money' },
  { id: 'goals', label: 'Pots', hint: 'Open Money Plan & Pots', icon: 'piggy-bank', route: '/goals', colorKey: 'leaf', group: 'money' },
  { id: 'calendar', label: 'Calendar', hint: 'Open Calendar & Planner', icon: 'calendar-month-outline', route: '/calendar', colorKey: 'indigo', group: 'tool' },

  // Insights & limits
  { id: 'budgets', label: 'Budgets', hint: 'Open Category Limits', icon: 'chart-arc', route: '/budgets', colorKey: 'orchid', group: 'insight' },
  { id: 'advisor', label: 'Advisor', hint: 'Open Spending Advisor', icon: 'lightbulb-on-outline', route: '/advisor', colorKey: 'gold', group: 'insight' },
  { id: 'reports', label: 'Insights', hint: 'Open Insights & Reports', icon: 'chart-box-outline', route: '/(tabs)/reports', colorKey: 'blue', group: 'insight' },
];

const BY_ID = new Map<string, QuickActionDefinition>(QUICK_ACTION_CATALOG.map((item) => [item.id, item]));

export function isQuickActionId(value: unknown): value is string {
  return typeof value === 'string' && BY_ID.has(value);
}

export function getQuickActionById(id: string): QuickActionDefinition | undefined {
  return BY_ID.get(id);
}

export function sanitizeQuickActionIds(ids?: readonly unknown[] | null): string[] {
  if (!Array.isArray(ids)) return [...DEFAULT_QUICK_ACTION_IDS];
  const unique: string[] = [];
  const seen = new Set<string>();
  for (const id of ids) {
    if (isQuickActionId(id) && !seen.has(id)) {
      seen.add(id);
      unique.push(id);
      if (unique.length >= MAX_QUICK_ACTIONS) break;
    }
  }
  const isLegacyDefault =
    unique.length === LEGACY_DEFAULT_QUICK_ACTION_IDS.length
    && unique.every((id, index) => id === LEGACY_DEFAULT_QUICK_ACTION_IDS[index]);
  return isLegacyDefault ? [...DEFAULT_QUICK_ACTION_IDS] : unique;
}
