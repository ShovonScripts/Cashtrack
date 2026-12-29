import { DarkTheme, DefaultTheme, Stack, ThemeProvider, router, type ErrorBoundaryProps } from 'expo-router';
import { preventAutoHideAsync } from 'expo-splash-screen';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View, useColorScheme, AppState, Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AnimatedSplashOverlay } from '@/components/animated-icon';
import { AppLockGate } from '@/components/app-lock/app-lock-gate';
import { LoadingScreen } from '@/components/loading-screen';
import { AppLockProvider } from '@/context/app-lock-context';
import { ThemedText } from '@/components/themed-text';
import { ExpenseProvider, useExpenses, usePreferences } from '@/context/expense-context';
import { DebtProvider, useDebts } from '@/context/debt-context';
import { SignupProvider } from '@/context/signup-context';
import { IncomeProvider, useIncome } from '@/context/income-context';
import { GoalProvider, useGoals } from '@/context/goal-context';
import { FinancialRemindersProvider, useFinancialReminders } from '@/context/financial-reminders-context';
import { useTheme, useIsDark } from '@/hooks/use-theme';
import { resetReceivedGiftsState } from '@/hooks/use-received-gifts';
import { resetSavedQuotesState } from '@/hooks/use-saved-quotes';
import {
  cancelCalendarMomentNotificationsAsync,
  scheduleUpcomingCalendarMomentsAsync,
} from '@/utils/calendar-moment-notifications';
import { syncCalendarEntryNotificationsAsync } from '@/utils/calendar-entry-notifications';
import { confirmDelete, notify } from '@/utils/confirm';
import { cancelQuoteNotificationsAsync, scheduleDailyQuoteNotificationsAsync } from '@/utils/quote-notifications';
import { recoverPendingRestore } from '@/storage/backup-service';
import {
  cancelSpendingReminderNotificationsAsync,
  scheduleDailySpendingReminderNotificationsAsync,
} from '@/utils/spending-reminder-notifications';
import { FloatingToolsButton } from '@/components/floating-tools/FloatingToolsButton';
import { LaunchQuoteLayer } from '@/components/launch-quote/use-launch-quote';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { StopwatchProvider } from '@/context/stopwatch-context';
import { ToastProvider } from '@/context/toast-context';
import { UndoDeleteProvider } from '@/context/undo-delete-context';
import { FeatureColors, Palette } from '@/constants/theme';

preventAutoHideAsync();

/** Holds the navigator back until the saved expenses have been read. */
function Navigation() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const {
    isLoading,
    dataLoadError,
    dataRecovered,
    resetAllData,
    saveError,
    retrySave,
    reloadAllData,
    registerResetHandler,
  } = useExpenses();
  const { enableDailyReminder, enableDailyQuotes, enableCalendarMoments, quoteTopics } = usePreferences();

  // "Erase all data" clears storage; drop the in-memory saved quotes and gifts with it.
  useEffect(
    () =>
      registerResetHandler(async () => {
        resetSavedQuotesState();
        resetReceivedGiftsState();
      }),
    [registerResetHandler],
  );
  const {
    isLoading: debtLoading,
    debtLoadError,
    debtRecovered,
    saveError: debtSaveError,
    retrySave: retryDebtSave,
    reloadDebts,
  } = useDebts();
  const { isLoading: incomeLoading, incomeLoadError, reloadIncome } = useIncome();
  const { isLoading: goalsLoading, goalLoadError, reloadGoals } = useGoals();
  const {
    isLoading: remindersLoading,
    remindersLoadError,
    reloadReminders,
  } = useFinancialReminders();

  const reminderQueueRef = useRef<Promise<void>>(Promise.resolve());

  useEffect(() => {
    if (!enableDailyQuotes) {
      void cancelQuoteNotificationsAsync();
      return;
    }
    // Re-runs when the topics change, so the scheduled mornings match the new topics.
    void scheduleDailyQuoteNotificationsAsync(quoteTopics).catch((error) => {
      console.error('[cashtrack] Failed to schedule daily quote notifications', error);
    });
  }, [enableDailyQuotes, quoteTopics]);

  useEffect(() => {
    reminderQueueRef.current = reminderQueueRef.current
      .catch(() => {})
      .then(async () => {
        if (enableDailyReminder) {
          await scheduleDailySpendingReminderNotificationsAsync();
        } else {
          await cancelSpendingReminderNotificationsAsync();
        }
      })
      .catch((error) => {
        console.error('[cashtrack] Failed to update daily reminder notifications', error);
      });
  }, [enableDailyReminder]);

  useEffect(() => {
    reminderQueueRef.current = reminderQueueRef.current
      .catch(() => {})
      .then(async () => {
        if (enableCalendarMoments) {
          await scheduleUpcomingCalendarMomentsAsync();
        } else {
          await cancelCalendarMomentNotificationsAsync();
        }
      })
      .catch((error) => {
        console.error('[cashtrack] Failed to update calendar moment notifications', error);
      });
  }, [enableCalendarMoments]);

  useEffect(() => {
    void syncCalendarEntryNotificationsAsync().catch(() => {});
  }, []);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active') {
        void syncCalendarEntryNotificationsAsync().catch(() => {});
        if (enableDailyQuotes) {
          void scheduleDailyQuoteNotificationsAsync(quoteTopics).catch(() => {});
        }
        if (enableDailyReminder) {
          reminderQueueRef.current = reminderQueueRef.current
            .catch(() => {})
            .then(async () => {
              await scheduleDailySpendingReminderNotificationsAsync();
            })
            .catch(() => {});
        }
        if (enableCalendarMoments) {
          reminderQueueRef.current = reminderQueueRef.current
            .catch(() => {})
            .then(async () => {
              await scheduleUpcomingCalendarMomentsAsync();
            })
            .catch(() => {});
        }
      }
    });
    return () => subscription.remove();
  }, [enableDailyQuotes, enableDailyReminder, enableCalendarMoments, quoteTopics]);

  // Hold the navigator until every store has hydrated, so the dashboard never
  // flashes zero balances before income/goals/bills arrive.
  if (isLoading || debtLoading || incomeLoading || goalsLoading || remindersLoading) {
    return <LoadingScreen />;
  }

  const unrecoveredLoadError =
    dataLoadError || debtLoadError || incomeLoadError || goalLoadError || remindersLoadError;
  const recoveredData = !unrecoveredLoadError && (dataRecovered || debtRecovered);
  const showLoadErrorBanner = unrecoveredLoadError || recoveredData;

  const handleRetryLoad = () => {
    reloadAllData();
    reloadDebts();
    reloadIncome();
    reloadGoals();
    reloadReminders();
  };

  const handleStartFresh = async () => {
    try {
      await resetAllData();
    } catch {
      notify('Reset Failed', 'Could not reset all data. Please try again.');
    }
  };



  const renderAddDebtButton = () => (
    <Pressable
      onPress={() => router.push('/debts/add')}
      accessibilityRole="button"
      accessibilityLabel="Add a debt record"
      hitSlop={8}
      style={({ pressed }) => [
        styles.addButton,
        { backgroundColor: theme.accentFill },
        pressed && styles.addButtonPressed,
      ]}>
      <View style={styles.addIcon}>
        <ThemedText type="defaultBold" style={styles.addIconText}>＋</ThemedText>
      </View>
      <ThemedText type="smallBold" style={styles.addButtonText}>Add</ThemedText>
    </Pressable>
  );

  const renderAddBillButton = () => (
    <Pressable
      onPress={() => router.push('/bills/add')}
      accessibilityRole="button"
      accessibilityLabel="Add a bill or reminder"
      hitSlop={8}
      style={({ pressed }) => [
        styles.addButton,
        { backgroundColor: theme.accentFill },
        pressed && styles.addButtonPressed,
      ]}>
      <View style={styles.addIcon}>
        <ThemedText type="defaultBold" style={styles.addIconText}>＋</ThemedText>
      </View>
      <ThemedText type="smallBold" style={styles.addButtonText}>Add</ThemedText>
    </Pressable>
  );

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <View style={{ flex: 1, backgroundColor: theme.background }}>
      {showLoadErrorBanner && (
        <View style={{ backgroundColor: recoveredData ? theme.accentFill : theme.dangerFill, paddingTop: insets.top + 8, paddingBottom: 12, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', zIndex: 999 }}>
          <ThemedText style={{ color: Palette.white, flex: 1, fontSize: 14, fontWeight: '600' }}>
            {recoveredData
              ? 'Some saved data was unreadable. The original was backed up and new changes will save.'
              : 'Some saved data could not be read. Retry, or start fresh if it keeps happening.'}
          </ThemedText>
          {!recoveredData && (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Retry loading saved data"
                onPress={handleRetryLoad}
                style={{ backgroundColor: Palette.white, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 6, minHeight: 44, justifyContent: 'center' }}>
                <ThemedText style={{ color: theme.danger, fontSize: 12, fontWeight: '700' }}>Retry</ThemedText>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Start fresh and reset data"
                onPress={() => confirmDelete('Start Fresh', 'This will reset your data and clear the error. Proceed?', () => void handleStartFresh())}
                style={{ backgroundColor: Palette.white, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 6, minHeight: 44, justifyContent: 'center' }}>
                <ThemedText style={{ color: theme.danger, fontSize: 12, fontWeight: '700' }}>Start fresh</ThemedText>
              </Pressable>
            </View>
          )}
        </View>
      )}
      {!showLoadErrorBanner && (saveError || debtSaveError) && (
        <View
          style={{
            backgroundColor: theme.dangerFill,
            paddingTop: insets.top + 8,
            paddingBottom: 12,
            paddingHorizontal: 16,
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
            zIndex: 999,
          }}>
          <ThemedText style={{ color: Palette.white, flex: 1, fontSize: 14, fontWeight: '600' }}>
            Changes could not be saved to this device. Keep the app open and retry.
          </ThemedText>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Retry saving changes"
            onPress={() => {
              retrySave();
              retryDebtSave();
            }}
            style={{ backgroundColor: Palette.white, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 6, minHeight: 44, justifyContent: 'center' }}>
            <ThemedText style={{ color: theme.danger, fontSize: 12, fontWeight: '700' }}>Retry</ThemedText>
          </Pressable>
        </View>
      )}
      <LaunchQuoteLayer floating={<FloatingToolsButton />}>
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: theme.background },
          headerTintColor: theme.text,
          headerTitleStyle: { fontSize: 18, fontWeight: '700' },
          headerShadowVisible: false,
          contentStyle: { backgroundColor: theme.background },
        }}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="index" options={{ headerShown: false }} />
        <Stack.Screen name="income" options={{ title: 'Money In' }} />
        <Stack.Screen name="goals" options={{ title: 'Money Plan & Pots' }} />
        <Stack.Screen name="goals/add" options={{ title: 'New Pot', presentation: 'modal' }} />
        <Stack.Screen name="goals/[id]" options={{ title: 'Pot Details' }} />
        <Stack.Screen name="goals/[id]/edit" options={{ title: 'Edit Pot' }} />
        <Stack.Screen name="debts" options={{ title: 'Lend & Borrow', headerRight: renderAddDebtButton }} />
        <Stack.Screen name="debts/add" options={{ title: 'Add Debt', presentation: 'modal' }} />
        <Stack.Screen name="debts/[id]" options={{ title: 'Debt Details' }} />
        <Stack.Screen name="debts/[id]/edit" options={{ title: 'Edit Debt' }} />
        <Stack.Screen name="gifts" options={{ title: 'Gifts Received' }} />
        <Stack.Screen name="gifts/add" options={{ title: 'Add Gift', presentation: 'modal' }} />
        <Stack.Screen name="gifts/[id]" options={{ title: 'Edit Gift' }} />
        <Stack.Screen name="bills" options={{ title: 'Bills & Reminders', headerRight: renderAddBillButton }} />
        <Stack.Screen name="bills/add" options={{ title: 'Add Bill / Reminder', presentation: 'modal' }} />
        <Stack.Screen name="bills/pay/[id]" options={{ title: 'Mark as Paid', presentation: 'modal' }} />
        <Stack.Screen name="bills/edit/[id]" options={{ title: 'Edit Bill', presentation: 'modal' }} />
        <Stack.Screen name="bills/history" options={{ title: 'Bill Payment History' }} />
        <Stack.Screen name="bills/calendar" options={{ title: 'Bills Calendar' }} />
        <Stack.Screen name="subscriptions" options={{ title: 'Subscriptions' }} />
        <Stack.Screen name="daily-report" options={{ title: 'Daily Report' }} />
        <Stack.Screen name="profile" options={{ title: 'Profile & Settings' }} />
        <Stack.Screen name="app-lock" options={{ title: 'App Lock' }} />
        <Stack.Screen name="country" options={{ title: 'Country & Currency' }} />
        <Stack.Screen name="categories" options={{ title: 'Manage Categories' }} />
        <Stack.Screen name="budgets" options={{ title: 'Category Limits' }} />
        <Stack.Screen name="advisor" options={{ title: 'Spending Advisor' }} />
        <Stack.Screen name="weather" options={{ title: 'Weather' }} />
        <Stack.Screen name="world-clock" options={{ title: 'World Clocks' }} />
        <Stack.Screen name="calculator" options={{ title: 'Calculator' }} />
        <Stack.Screen name="stopwatch" options={{ title: 'Stopwatch & Timer' }} />
        <Stack.Screen name="currency" options={{ title: 'Currency Converter' }} />
        <Stack.Screen name="notes" options={{ title: 'Notes' }} />
        <Stack.Screen name="calendar" options={{ title: 'Calendar' }} />
        <Stack.Screen name="todo" options={{ title: 'To-Do List' }} />
        <Stack.Screen name="quotes" options={{ title: 'Quotes' }} />
        <Stack.Screen name="notes-add" options={{ title: 'New Note', presentation: 'modal' }} />
        <Stack.Screen name="notes-edit" options={{ title: 'Edit Note', presentation: 'modal' }} />
        <Stack.Screen name="user-manual" options={{ title: 'User Manual' }} />
        <Stack.Screen name="about" options={{ title: 'About CashTrack' }} />
        <Stack.Screen name="privacy" options={{ title: 'Privacy Policy' }} />
        <Stack.Screen name="add-expense" options={{ title: 'Add Expense', presentation: 'modal' }} />
        <Stack.Screen name="period-report" options={{ title: 'Spending Report' }} />
        <Stack.Screen name="expense/[id]" options={{ title: 'Expense' }} />
        <Stack.Screen name="expense/[id]/edit" options={{ title: 'Edit Expense' }} />
      </Stack>
      </LaunchQuoteLayer>
    </View>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  addButton: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingStart: 8,
    paddingEnd: 14,
    borderRadius: 999,
  },
  addIcon: {
    width: 24,
    height: 24,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.2)',
  },
  addIconText: {
    color: Palette.white,
    fontSize: 18,
    lineHeight: 22,
  },
  addButtonText: {
    color: Palette.white,
    lineHeight: 20,
  },
  addButtonPressed: {
    opacity: 0.78,
    transform: [{ scale: 0.97 }],
  },
  errorScreen: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  errorCard: {
    width: '100%',
    maxWidth: 420,
    alignItems: 'center',
    gap: 12,
    padding: 24,
    borderRadius: 20,
    borderWidth: StyleSheet.hairlineWidth,
  },
  errorBadge: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  errorBadgeText: {
    fontSize: 22,
    fontWeight: '800',
  },
  errorTitle: {
    fontSize: 18,
    fontWeight: '700',
    textAlign: 'center',
  },
  errorBody: {
    fontSize: 14,
    lineHeight: 19,
    textAlign: 'center',
  },
  errorDetails: {
    width: '100%',
    fontSize: 11,
    lineHeight: 16,
    padding: 10,
    borderRadius: 10,
    borderWidth: StyleSheet.hairlineWidth,
  },
  errorButton: {
    minHeight: 46,
    alignSelf: 'stretch',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 999,
    marginTop: 4,
  },
  errorButtonPressed: {
    opacity: 0.8,
  },
  errorButtonText: {
    color: Palette.white,
    fontSize: 16,
    fontWeight: '700',
  },
});

function AppLockHost({ children }: { children: ReactNode }) {
  const { isLoading } = useExpenses();

  if (isLoading) {
    return <>{children}</>;
  }

  return (
    <AppLockProvider>
      <AppLockGate>{children}</AppLockGate>
    </AppLockProvider>
  );
}

function AppThemeProvider({ children }: { children: React.ReactNode }) {
  const isDark = useIsDark();

  return (
    <ThemeProvider value={isDark ? DarkTheme : DefaultTheme}>
      {children}
    </ThemeProvider>
  );
}

/** Catches render errors so a broken screen never leaves the app on a blank page. */
export function ErrorBoundary({ error, retry }: ErrorBoundaryProps) {
  return <RootErrorScreen error={error} retry={retry} />;
}

function RootErrorScreen({ error, retry }: ErrorBoundaryProps) {
  const isDark = useColorScheme() === 'dark';
  const palette = isDark
    ? { background: '#0C0F12', card: '#151A1F', border: '#283038', text: '#F4F7FA', muted: '#9BA6B2', accent: FeatureColors.teal }
    : { background: '#F5F6F3', card: Palette.white, border: '#E2E5E0', text: '#11181C', muted: '#5F6B75', accent: '#0E7C70' };

  useEffect(() => {
    console.error('[cashtrack] Unhandled render error', error);
  }, [error]);

  return (
    <View style={[styles.errorScreen, { backgroundColor: palette.background }]}>
      <View style={[styles.errorCard, { backgroundColor: palette.card, borderColor: palette.border }]}>
        <View style={[styles.errorBadge, { backgroundColor: `${palette.accent}1E` }]}>
          <Text style={[styles.errorBadgeText, { color: palette.accent }]}>!</Text>
        </View>
        <Text style={[styles.errorTitle, { color: palette.text }]}>Something went wrong</Text>
        <Text style={[styles.errorBody, { color: palette.muted }]}>
          This screen hit an unexpected error. Your saved data is safe. Try again, and if it keeps happening, restart the app.
        </Text>
        {__DEV__ && (
          <Text style={[styles.errorDetails, { color: palette.muted, borderColor: palette.border }]}>
            {error.message}
          </Text>
        )}
        <Pressable
          onPress={() => void retry()}
          accessibilityRole="button"
          accessibilityLabel="Try again"
          style={({ pressed }) => [
            styles.errorButton,
            { backgroundColor: palette.accent },
            pressed && styles.errorButtonPressed,
          ]}>
          <Text style={styles.errorButtonText}>Try Again</Text>
        </Pressable>
      </View>
    </View>
  );
}

/**
 * Finishes a restore that was interrupted by a crash/force-quit before the
 * providers read any data. Runs before the app tree mounts, so the first read
 * sees either the old data or the fully restored data, never a mix.
 */
function RestoreRecoveryGate({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(Platform.OS === 'web');

  useEffect(() => {
    if (Platform.OS === 'web') return;
    let cancelled = false;
    recoverPendingRestore()
      .catch((error) => {
        console.error('[cashtrack] Failed to finish a pending backup restore', error);
      })
      .finally(() => {
        if (!cancelled) setReady(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  if (!ready) return null;
  return <>{children}</>;
}

export default function RootLayout() {
  return (
    <RestoreRecoveryGate>
      <ExpenseProvider>
        <AppThemeProvider>
          <DebtProvider>
            <IncomeProvider>
              <GoalProvider>
                <FinancialRemindersProvider>
                  <StopwatchProvider>
                    <SignupProvider>
                      <AnimatedSplashOverlay />
                      <AppLockHost>
                        <ToastProvider>
                          <UndoDeleteProvider>
                            <Navigation />
                          </UndoDeleteProvider>
                        </ToastProvider>
                      </AppLockHost>
                    </SignupProvider>
                  </StopwatchProvider>
                </FinancialRemindersProvider>
              </GoalProvider>
            </IncomeProvider>
          </DebtProvider>
        </AppThemeProvider>
      </ExpenseProvider>
    </RestoreRecoveryGate>
  );
}
