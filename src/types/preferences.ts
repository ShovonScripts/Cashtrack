import type { CountryCode } from '@/constants/countries';
import { DEFAULT_QUICK_ACTION_IDS } from '../constants/quick-actions.ts';
import type { QuoteTopic } from '@/constants/quotes';

export type GenderOption = 'woman' | 'man' | 'other' | '';
export type ThemeMode = 'light' | 'dark' | 'system';
export type FirstDayOfWeek = 'monday' | 'sunday';

export type UserProfile = {
  name: string;
  age: number | null;
  gender: GenderOption;
  bio?: string;
  coverPhotoUri?: string;
  profilePhotoUri?: string;
};

export type UserPreferences = {
  profile: UserProfile;
  countryCode: CountryCode;
  customCategories: string[];
  /** Persisted display order for built-in and custom categories. */
  categoryOrder: string[];
  /** Monthly spending caps, keyed by category name. */
  categoryLimits: Record<string, number>;
  /** Custom icons for categories, keyed by category name. */
  categoryIcons: Record<string, string>;
  notifiedThresholds: Record<string, string>;
  notifiedDebts: Record<string, string>;
  hasCompletedOnboarding: boolean;
  themeMode: ThemeMode;
  temperatureUnit: 'F' | 'C';
  /** True once the person picks °C or °F. Until then the unit follows the country. */
  temperatureUnitChosen?: boolean;
  firstDayOfWeek?: FirstDayOfWeek;
  enableBillReminders?: boolean;
  enableBudgetAlerts?: boolean;
  enableDailyReminder?: boolean;
  enableDailyQuotes?: boolean;
  /** Gentle month-start/month-end and year milestone notifications. Off by default. */
  enableCalendarMoments?: boolean;
  appLockEnabled?: boolean;
  /** Shows optional extras (world clocks in the More tab). Off by default. */
  showExtras?: boolean;
  /** Shows a motivational quote screen each time the app is opened. On by default. */
  showLaunchQuote?: boolean;
  /** Gentle tactile feedback on taps and actions. Off by default. */
  enableHaptics?: boolean;
  /** Topics the daily quote is picked from. Empty means every topic. */
  quoteTopics?: QuoteTopic[];
  /** Ordered IDs of the quick action shortcuts shown on Home (up to 8). */
  quickActionIds?: string[];
};

export const DEFAULT_PREFERENCES: UserPreferences = {
  profile: { name: '', age: null, gender: '', bio: '' },
  countryCode: 'BD',
  customCategories: [],
  categoryOrder: [],
  categoryLimits: {},
  categoryIcons: {},
  notifiedThresholds: {},
  notifiedDebts: {},
  hasCompletedOnboarding: false,
  themeMode: 'system',
  temperatureUnit: 'C',
  temperatureUnitChosen: false,
  firstDayOfWeek: 'monday',
  enableBillReminders: true,
  enableBudgetAlerts: true,
  enableDailyReminder: false,
  enableDailyQuotes: false,
  enableCalendarMoments: false,
  appLockEnabled: false,
  showExtras: false,
  showLaunchQuote: true,
  enableHaptics: false,
  quoteTopics: [],
  quickActionIds: [...DEFAULT_QUICK_ACTION_IDS],
};

