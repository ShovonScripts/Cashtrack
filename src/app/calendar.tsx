import { MaterialCommunityIcons } from '@expo/vector-icons';
import { router, Stack, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { scheduleOnRN } from 'react-native-worklets';

import {
  CalendarEntrySheet,
  type CalendarSheetMode,
} from '@/components/calendar/calendar-entry-sheet';
import { Card } from '@/components/card';
import { EmptyState } from '@/components/empty-state';
import { noteTint } from '@/components/notes/note-tint';
import { ThemedText } from '@/components/themed-text';
import { Badge, Chip, IconButton, Screen, SkeletonList } from '@/components/ui';
import type { GlyphName } from '@/constants/icons';
import { FeatureColors, MinTouchTarget, PressFeedback, Radius, Spacing, withAlpha } from '@/constants/theme';
import { useDebts } from '@/context/debt-context';
import { usePreferences } from '@/context/expense-context';
import { useFinancialReminders, type ReminderWithDerivedStatus } from '@/context/financial-reminders-context';
import { useNow } from '@/hooks/use-now';
import { useIsDark, useTheme } from '@/hooks/use-theme';
import {
  deleteCalendarEntry,
  getCalendarEntries,
  saveCalendarEntry,
  toggleCalendarReminderOnDate,
} from '@/storage/calendar-storage';
import { getTodos, saveTodo, toggleTodo } from '@/storage/todo-storage';
import type {
  CalendarCategory,
  CalendarDateKey,
  CalendarEntry,
  CalendarFilter,
  CalendarNoteEntry,
  CalendarReminderEntry,
  CalendarSpecialDayEntry,
  CalendarSpecialOccasion,
} from '@/types/calendar';
import type { DebtRecord } from '@/types/debt';
import type { TodoItem } from '@/types/todo';
import {
  buildMonthWeeks,
  filterAllowsCategory,
  formatSpecialDayMilestone,
  formatTime12,
  getMonthDayMarkers,
  getSpecialDayYears,
  getUpcomingSpecialDays,
  getWeekdayLabels,
  isReminderCompletedOn,
  normalizeToDateKey,
  parseDateKey,
  reminderOccursOnDate,
  specialDayOccursOnDate,
  toDateKey,
} from '@/utils/calendar';
import {
  requestCalendarEntryNotificationPermissionsAsync,
  syncCalendarEntryNotificationsAsync,
} from '@/utils/calendar-entry-notifications';
import { triggerHaptic } from '@/utils/motion';
import { getReminderRemainingAmount } from '@/utils/reminder-payment';

const MONTH_FORMAT = new Intl.DateTimeFormat('en', { month: 'long', year: 'numeric' });
const SELECTED_DATE_FORMAT = new Intl.DateTimeFormat('en', {
  weekday: 'short',
  month: 'short',
  day: 'numeric',
  year: 'numeric',
});
const SHORT_DATE_FORMAT = new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric' });

const FILTERS: readonly { key: CalendarFilter; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'special', label: 'Special Days' },
  { key: 'reminder', label: 'Reminders' },
  { key: 'note', label: 'Notes' },
  { key: 'todo', label: 'Tasks' },
  { key: 'bill', label: 'Bills' },
];

const REPEAT_LABELS: Record<CalendarReminderEntry['repeat'], string> = {
  none: 'Once',
  daily: 'Daily',
  weekly: 'Weekly',
  monthly: 'Monthly',
  yearly: 'Yearly',
};

const OCCASION_LABELS: Record<CalendarSpecialOccasion, string> = {
  birthday: 'Birthday',
  anniversary: 'Anniversary',
  milestone: 'Milestone',
  holiday: 'Holiday',
  other: 'Special Day',
};

function occasionIcon(occasion: CalendarSpecialOccasion): GlyphName {
  switch (occasion) {
    case 'birthday':
      return 'cake-variant';
    case 'anniversary':
      return 'heart-multiple';
    case 'milestone':
      return 'trophy-outline';
    case 'holiday':
    case 'other':
      return 'star-four-points';
  }
}

function categoryHue(cat: CalendarCategory, theme: ReturnType<typeof useTheme>, hasOverdue: boolean): string {
  if (hasOverdue && cat === 'bill') return theme.danger;
  switch (cat) {
    case 'special':
      return FeatureColors.rose;
    case 'reminder':
      return FeatureColors.amber;
    case 'todo':
      return FeatureColors.violet;
    case 'note':
      return FeatureColors.teal;
    case 'bill':
      return theme.accent;
    case 'debt':
      return FeatureColors.crimson;
  }
}

export default function CalendarScreen() {
  const theme = useTheme();
  const isDark = useIsDark();
  const { date: dateParam } = useLocalSearchParams<{ date?: string }>();
  const { formatAmount, firstDayOfWeek } = usePreferences();
  const { reminders: bills } = useFinancialReminders();
  const { debts } = useDebts();
  const now = useNow(60_000);
  const todayKey = toDateKey(now);

  const validParamDate = typeof dateParam === 'string' ? parseDateKey(dateParam) : null;
  const paramKey = validParamDate ? toDateKey(validParamDate) : undefined;
  const [calendarSelection, setCalendarSelection] = useState<{
    paramKey: string | undefined;
    viewMonth: { year: number; month0: number };
    selectedDateKey: CalendarDateKey;
  }>(() => {
    const base = validParamDate ?? now;
    return {
      paramKey,
      viewMonth: { year: base.getFullYear(), month0: base.getMonth() },
      selectedDateKey: toDateKey(base),
    };
  });

  const paramChanged = paramKey !== undefined && calendarSelection.paramKey !== paramKey;
  const viewMonth =
    paramChanged && validParamDate
      ? { year: validParamDate.getFullYear(), month0: validParamDate.getMonth() }
      : calendarSelection.viewMonth;
  const selectedDateKey = paramChanged && paramKey ? paramKey : calendarSelection.selectedDateKey;
  const [filter, setFilter] = useState<CalendarFilter>('all');
  const [entries, setEntries] = useState<CalendarEntry[] | null>(null);
  const [todos, setTodos] = useState<TodoItem[]>([]);
  const [sheet, setSheet] = useState<{
    visible: boolean;
    key: number;
    mode: CalendarSheetMode;
    editing: CalendarEntry | null;
  }>({ visible: false, key: 0, mode: 'note', editing: null });

  const loadData = useCallback(async () => {
    const [nextEntries, nextTodos] = await Promise.all([getCalendarEntries(), getTodos()]);
    setEntries(nextEntries);
    setTodos(nextTodos);
  }, []);

  useFocusEffect(
    useCallback(() => {
      void loadData();
    }, [loadData]),
  );

  const shiftMonth = useCallback(
    (offset: number) => {
      triggerHaptic();
      setCalendarSelection((current) => {
        const currentChanged = paramKey !== undefined && current.paramKey !== paramKey;
        const currentMonth =
          currentChanged && validParamDate
            ? { year: validParamDate.getFullYear(), month0: validParamDate.getMonth() }
            : current.viewMonth;
        const currentSelected = currentChanged && paramKey ? paramKey : current.selectedDateKey;
        const next = new Date(currentMonth.year, currentMonth.month0 + offset, 1, 12, 0, 0);
        return {
          paramKey,
          viewMonth: { year: next.getFullYear(), month0: next.getMonth() },
          selectedDateKey: currentSelected,
        };
      });
    },
    [paramKey, validParamDate],
  );

  const jumpToDate = (dateKey: CalendarDateKey) => {
    const parsed = parseDateKey(dateKey);
    if (!parsed) return;
    triggerHaptic();
    setCalendarSelection({
      paramKey,
      viewMonth: { year: parsed.getFullYear(), month0: parsed.getMonth() },
      selectedDateKey: dateKey,
    });
  };

  const monthSwipe = Gesture.Pan()
    .activeOffsetX([-24, 24])
    .failOffsetY([-16, 16])
    .onEnd((event, success) => {
      if (!success) return;
      if (event.translationX < -48 || event.velocityX < -450) {
        scheduleOnRN(shiftMonth, 1);
      } else if (event.translationX > 48 || event.velocityX > 450) {
        scheduleOnRN(shiftMonth, -1);
      }
    });

  const allEntries = useMemo(() => entries ?? [], [entries]);
  const weekdays = getWeekdayLabels(firstDayOfWeek);
  const weeks = useMemo(
    () => buildMonthWeeks(viewMonth.year, viewMonth.month0, firstDayOfWeek),
    [viewMonth.year, viewMonth.month0, firstDayOfWeek],
  );
  const monthMarkers = useMemo(
    () =>
      getMonthDayMarkers({
        year: viewMonth.year,
        month0: viewMonth.month0,
        entries: allEntries,
        todos,
        bills,
        debts,
        filter,
      }),
    [viewMonth.year, viewMonth.month0, allEntries, todos, bills, debts, filter],
  );

  const monthItemCount = useMemo(() => {
    let total = 0;
    for (const marker of monthMarkers.values()) total += marker.count;
    return total;
  }, [monthMarkers]);

  const isViewingCurrentMonth =
    viewMonth.year === now.getFullYear() && viewMonth.month0 === now.getMonth();
  const monthLabel = MONTH_FORMAT.format(new Date(viewMonth.year, viewMonth.month0, 1, 12, 0, 0));

  const selectedDate = parseDateKey(selectedDateKey) ?? now;
  const selectedYear = selectedDate.getFullYear();
  const selectedMonth1 = selectedDate.getMonth() + 1;
  const selectedDay = selectedDate.getDate();

  const daySpecials = useMemo(
    () =>
      filterAllowsCategory(filter, 'special')
        ? allEntries.filter(
            (e): e is CalendarSpecialDayEntry =>
              e.kind === 'special' && specialDayOccursOnDate(e, selectedYear, selectedMonth1, selectedDay),
          )
        : [],
    [allEntries, filter, selectedYear, selectedMonth1, selectedDay],
  );

  const dayReminders = useMemo(
    () =>
      filterAllowsCategory(filter, 'reminder')
        ? allEntries
            .filter(
              (e): e is CalendarReminderEntry =>
                e.kind === 'reminder' && reminderOccursOnDate(e, selectedDateKey),
            )
            .sort((a, b) => a.time.localeCompare(b.time))
        : [],
    [allEntries, filter, selectedDateKey],
  );

  const dayNotes = useMemo(
    () =>
      filterAllowsCategory(filter, 'note')
        ? allEntries.filter((e): e is CalendarNoteEntry => e.kind === 'note' && e.dateKey === selectedDateKey)
        : [],
    [allEntries, filter, selectedDateKey],
  );

  const dayTodos = useMemo(
    () =>
      filterAllowsCategory(filter, 'todo')
        ? todos.filter((todo) => normalizeToDateKey(todo.dueDate) === selectedDateKey)
        : [],
    [todos, filter, selectedDateKey],
  );

  const dayBills = useMemo(
    () =>
      filterAllowsCategory(filter, 'bill')
        ? bills.filter((bill) => normalizeToDateKey(bill.dueDate) === selectedDateKey)
        : [],
    [bills, filter, selectedDateKey],
  );

  const dayDebts = useMemo(
    () =>
      filterAllowsCategory(filter, 'debt')
        ? debts.filter((debt) => debt.status === 'active' && normalizeToDateKey(debt.dueDate) === selectedDateKey)
        : [],
    [debts, filter, selectedDateKey],
  );

  const totalOnSelectedDay =
    daySpecials.length + dayReminders.length + dayNotes.length + dayTodos.length + dayBills.length + dayDebts.length;

  const upcomingSpecials = useMemo(() => getUpcomingSpecialDays(allEntries, now, 14), [allEntries, now]);

  const openCreateSheet = (mode: CalendarSheetMode) => {
    triggerHaptic();
    setSheet((current) => ({ visible: true, key: current.key + 1, mode, editing: null }));
  };

  const openEditSheet = (entry: CalendarEntry) => {
    triggerHaptic();
    setSheet((current) => ({ visible: true, key: current.key + 1, mode: entry.kind, editing: entry }));
  };

  const handleSaveEntry = async (entry: CalendarEntry) => {
    const next = await saveCalendarEntry(entry);
    setEntries(next);
    const wantsAlert =
      (entry.kind === 'reminder' && entry.notifyBefore !== 'none')
      || (entry.kind === 'special' && (entry.notifyOnDay !== false || entry.notifyDayBefore !== false));
    if (wantsAlert) {
      void requestCalendarEntryNotificationPermissionsAsync()
        .then((granted) => {
          if (granted) return syncCalendarEntryNotificationsAsync(next);
          return false;
        })
        .catch(() => {});
    } else {
      void syncCalendarEntryNotificationsAsync(next).catch(() => {});
    }
  };

  const handleDeleteEntry = async (id: string) => {
    const next = await deleteCalendarEntry(id);
    setEntries(next);
    void syncCalendarEntryNotificationsAsync(next).catch(() => {});
  };

  const handleSaveTodo = async (todo: TodoItem) => {
    await saveTodo(todo);
    setTodos(await getTodos());
  };

  const handleToggleReminder = async (id: string) => {
    triggerHaptic();
    const next = await toggleCalendarReminderOnDate(id, selectedDateKey);
    setEntries(next);
    void syncCalendarEntryNotificationsAsync(next).catch(() => {});
  };

  const handleToggleTodo = async (id: string) => {
    triggerHaptic();
    await toggleTodo(id);
    setTodos(await getTodos());
  };

  if (entries === null) {
    return (
      <Screen topInset={false}>
        <Stack.Screen options={{ title: 'Calendar' }} />
        <SkeletonList rows={4} label="Loading calendar" />
      </Screen>
    );
  }

  return (
    <Screen topInset={false}>
      <Stack.Screen
        options={{
          title: 'Calendar',
          headerRight: () => (
            <IconButton
              icon="add"
              label="Add to selected day"
              onPress={() => openCreateSheet('note')}
            />
          ),
        }}
      />

      {/* Month navigation bar */}
      <Card style={styles.monthBar}>
        <IconButton icon="chevron-left" label="Previous month" onPress={() => shiftMonth(-1)} />
        <View style={styles.monthTitleWrap}>
          <ThemedText type="defaultBold" accessibilityRole="header">
            {monthLabel}
          </ThemedText>
          <ThemedText type="caption" themeColor="textSecondary">
            {monthItemCount === 0
              ? 'No items scheduled'
              : `${monthItemCount} ${monthItemCount === 1 ? 'item' : 'items'} this month`}
          </ThemedText>
        </View>
        <IconButton icon="next" label="Next month" onPress={() => shiftMonth(1)} />
      </Card>

      {!isViewingCurrentMonth || selectedDateKey !== todayKey ? (
        <View style={styles.todayRow}>
          <Chip
            label={`Jump to Today (${SHORT_DATE_FORMAT.format(now)})`}
            onPress={() => jumpToDate(todayKey)}
          />
        </View>
      ) : null}

      {/* Swipeable color-coded month grid with dead-center circular date badges */}
      <GestureDetector gesture={monthSwipe}>
        <View>
          <Card style={styles.gridCard}>
            <View style={styles.weekRow}>
              {weekdays.map((dayName) => (
                <View key={dayName} style={styles.weekdayCell}>
                  <ThemedText type="micro" themeColor="textSecondary" style={styles.weekdayText}>
                    {dayName}
                  </ThemedText>
                </View>
              ))}
            </View>

            <View style={styles.weeksContainer}>
              {weeks.map((week, weekIndex) => (
                <View key={`week-${weekIndex}`} style={styles.weekRow}>
                  {week.map((dayNum, dayIndex) => {
                    if (dayNum === null) {
                      return <View key={`empty-${weekIndex}-${dayIndex}`} style={styles.emptyCell} />;
                    }

                    const cellDateKey = toDateKey(new Date(viewMonth.year, viewMonth.month0, dayNum, 12, 0, 0));
                    const isToday = cellDateKey === todayKey;
                    const isSelected = cellDateKey === selectedDateKey;
                    const marker = monthMarkers.get(dayNum);
                    const hasItems = Boolean(marker && marker.count > 0);
                    const primaryHue = marker
                      ? marker.hasOverdue
                        ? theme.danger
                        : categoryHue(marker.categories[0], theme, marker.hasOverdue)
                      : undefined;

                    const badgeBackground = isSelected
                      ? theme.accentFill
                      : primaryHue
                        ? withAlpha(primaryHue, isDark ? 0.24 : 0.15)
                        : 'transparent';

                    const badgeBorderColor = isSelected
                      ? theme.accentFill
                      : isToday
                        ? theme.accent
                        : primaryHue
                          ? withAlpha(primaryHue, isDark ? 0.5 : 0.35)
                          : 'transparent';

                    return (
                      <Pressable
                        key={cellDateKey}
                        onPress={() => {
                          triggerHaptic();
                          setCalendarSelection({
                            paramKey,
                            viewMonth,
                            selectedDateKey: cellDateKey,
                          });
                        }}
                        accessibilityRole="button"
                        accessibilityLabel={`${monthLabel.split(' ')[0]} ${dayNum}${isToday ? ', today' : ''}${hasItems ? `, ${marker?.count} ${marker?.count === 1 ? 'item' : 'items'}` : ''}`}
                        accessibilityState={{ selected: isSelected }}
                        style={({ pressed }) => [styles.dayCell, pressed && PressFeedback]}>
                        <View
                          style={[
                            styles.dayBadge,
                            {
                              backgroundColor: badgeBackground,
                              borderColor: badgeBorderColor,
                              borderWidth: isToday && !isSelected ? 1.5 : hasItems && !isSelected ? 1 : 0,
                            },
                          ]}>
                          <ThemedText
                            type="smallBold"
                            maxFontSizeMultiplier={1.15}
                            style={[
                              styles.dayNumber,
                              {
                                color: isSelected
                                  ? theme.onBrand
                                  : isToday
                                    ? theme.accent
                                    : theme.text,
                              },
                            ]}>
                            {dayNum}
                          </ThemedText>
                        </View>
                        <View style={styles.dotRow}>
                          {hasItems && marker
                            ? marker.categories.slice(0, 3).map((cat) => (
                                <View
                                  key={cat}
                                  style={[
                                    styles.dot,
                                    { backgroundColor: categoryHue(cat, theme, marker.hasOverdue) },
                                  ]}
                                />
                              ))
                            : null}
                        </View>
                      </Pressable>
                    );
                  })}
                </View>
              ))}
            </View>

            {/* Color legend */}
            <View style={[styles.legendRow, { borderTopColor: theme.border }]}>
              <LegendDot color={FeatureColors.rose} label="Special Day" />
              <LegendDot color={FeatureColors.amber} label="Reminder" />
              <LegendDot color={FeatureColors.teal} label="Note" />
              <LegendDot color={FeatureColors.violet} label="Task" />
              <LegendDot color={theme.accent} label="Bill" />
            </View>
          </Card>
        </View>
      </GestureDetector>

      {/* Filter strip */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipStrip}>
        {FILTERS.map((option) => (
          <Chip
            key={option.key}
            label={option.label}
            selected={filter === option.key}
            onPress={() => {
              triggerHaptic();
              setFilter(option.key);
            }}
          />
        ))}
      </ScrollView>

      {/* Upcoming special days */}
      {filterAllowsCategory(filter, 'special') && upcomingSpecials.length > 0 ? (
        <Card
          style={[
            styles.upcomingCard,
            {
              backgroundColor: withAlpha(FeatureColors.rose, isDark ? 0.14 : 0.08),
              borderColor: withAlpha(FeatureColors.rose, isDark ? 0.35 : 0.25),
            },
          ]}>
          <View style={styles.upcomingHeader}>
            <MaterialCommunityIcons name="star-four-points" size={18} color={FeatureColors.rose} />
            <ThemedText type="smallBold" style={{ color: FeatureColors.rose }}>
              Upcoming special days
            </ThemedText>
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipStrip}>
            {upcomingSpecials.map((item) => {
              const when =
                item.daysUntil === 0
                  ? 'Today'
                  : item.daysUntil === 1
                    ? 'Tomorrow'
                    : `In ${item.daysUntil}d`;
              const milestone = formatSpecialDayMilestone(item.entry.occasion, item.years);
              return (
                <Chip
                  key={`${item.entry.id}-${item.dateKey}`}
                  label={`${item.entry.title} · ${when}${milestone ? ` · ${milestone}` : ''}`}
                  selected={item.dateKey === selectedDateKey}
                  onPress={() => jumpToDate(item.dateKey)}
                />
              );
            })}
          </ScrollView>
        </Card>
      ) : null}

      {/* Selected date header & quick-add */}
      <View style={styles.agendaHeader}>
        <View style={styles.agendaHeaderCopy}>
          <ThemedText type="defaultBold" accessibilityRole="header">
            {SELECTED_DATE_FORMAT.format(selectedDate)}
          </ThemedText>
          <ThemedText type="caption" themeColor="textSecondary">
            {selectedDateKey === todayKey ? 'Today · ' : ''}
            {totalOnSelectedDay === 0
              ? 'Clear day'
              : `${totalOnSelectedDay} ${totalOnSelectedDay === 1 ? 'item' : 'items'}`}
          </ThemedText>
        </View>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipStrip}>
        <Chip label="+ Note" onPress={() => openCreateSheet('note')} />
        <Chip label="+ Reminder" onPress={() => openCreateSheet('reminder')} />
        <Chip label="+ Special Day" onPress={() => openCreateSheet('special')} />
        <Chip label="+ Task" onPress={() => openCreateSheet('todo')} />
      </ScrollView>

      {/* Agenda items */}
      {totalOnSelectedDay === 0 ? (
        <Card>
          <EmptyState
            title="Nothing on this day yet"
            message="Pin a quiet note, set a timed reminder, save a special day, or add a task for this date."
            icon="calendar-blank-outline"
            actionLabel="Add note or reminder"
            onAction={() => openCreateSheet('note')}
          />
        </Card>
      ) : (
        <View style={styles.agendaList}>
          {daySpecials.map((special) => {
            const milestone = formatSpecialDayMilestone(
              special.occasion,
              getSpecialDayYears(special, selectedYear),
            );
            return (
              <Pressable
                key={special.id}
                onPress={() => openEditSheet(special)}
                accessibilityRole="button"
                accessibilityLabel={`Edit special day ${special.title}`}
                style={({ pressed }) => [pressed && PressFeedback]}>
                <Card
                  style={[
                    styles.itemCard,
                    styles.categoryAccent,
                    {
                      borderStartColor: FeatureColors.rose,
                      borderColor: withAlpha(FeatureColors.rose, isDark ? 0.4 : 0.28),
                      backgroundColor: withAlpha(FeatureColors.rose, isDark ? 0.14 : 0.08),
                    },
                  ]}>
                  <View style={[styles.iconBadge, { backgroundColor: withAlpha(FeatureColors.rose, isDark ? 0.24 : 0.16) }]}>
                    <MaterialCommunityIcons name={occasionIcon(special.occasion)} size={20} color={FeatureColors.rose} />
                  </View>
                  <View style={styles.itemCopy}>
                    <View style={styles.titleRow}>
                      <ThemedText type="defaultBold" numberOfLines={1} style={styles.flexShrink}>
                        {special.title}
                      </ThemedText>
                      <Badge label={OCCASION_LABELS[special.occasion]} />
                    </View>
                    <ThemedText type="caption" themeColor="textSecondary">
                      {milestone ? `${milestone} · ` : ''}
                      {special.repeatYearly ? 'Repeats yearly' : 'One-time event'}
                    </ThemedText>
                    {special.note ? (
                      <ThemedText type="small" themeColor="textSecondary" numberOfLines={2}>
                        {special.note}
                      </ThemedText>
                    ) : null}
                  </View>
                </Card>
              </Pressable>
            );
          })}

          {dayReminders.map((reminder) => {
            const done = isReminderCompletedOn(reminder, selectedDateKey);
            return (
              <Card
                key={reminder.id}
                style={[styles.itemCard, styles.categoryAccent, { borderStartColor: FeatureColors.amber }]}>
                <Pressable
                  onPress={() => void handleToggleReminder(reminder.id)}
                  accessibilityRole="checkbox"
                  accessibilityLabel={`Mark reminder ${reminder.title} ${done ? 'not done' : 'done'}`}
                  accessibilityState={{ checked: done }}
                  style={styles.checkTarget}>
                  <MaterialCommunityIcons
                    name={done ? 'check-circle' : 'bell-ring-outline'}
                    size={22}
                    color={done ? theme.success : FeatureColors.amber}
                  />
                </Pressable>
                <Pressable
                  onPress={() => openEditSheet(reminder)}
                  accessibilityRole="button"
                  accessibilityLabel={`Edit reminder ${reminder.title}`}
                  style={({ pressed }) => [styles.itemCopyTap, pressed && PressFeedback]}>
                  <View style={styles.titleRow}>
                    <ThemedText
                      type="defaultBold"
                      numberOfLines={1}
                      style={[styles.flexShrink, done && styles.doneText]}>
                      {reminder.title}
                    </ThemedText>
                    {reminder.repeat !== 'none' ? <Badge label={REPEAT_LABELS[reminder.repeat]} /> : null}
                  </View>
                  <ThemedText type="caption" themeColor="textSecondary">
                    Reminder · {formatTime12(reminder.time)}
                    {reminder.notifyBefore === 'none' ? ' · No alert' : ''}
                  </ThemedText>
                  {reminder.notes ? (
                    <ThemedText type="small" themeColor="textSecondary" numberOfLines={2}>
                      {reminder.notes}
                    </ThemedText>
                  ) : null}
                </Pressable>
              </Card>
            );
          })}

          {dayNotes.map((note) => {
            const tint = noteTint(note.color, theme, isDark, 'card');
            return (
              <Pressable
                key={note.id}
                onPress={() => openEditSheet(note)}
                accessibilityRole="button"
                accessibilityLabel={`Edit calendar note ${note.title || note.content}`}
                style={({ pressed }) => [pressed && PressFeedback]}>
                <Card
                  style={[
                    styles.itemCard,
                    styles.categoryAccent,
                    {
                      backgroundColor: tint.fill,
                      borderColor: tint.edge,
                      borderStartColor: note.color === 'default' ? FeatureColors.teal : tint.edge,
                    },
                  ]}>
                  <View style={[styles.iconBadge, { backgroundColor: withAlpha(FeatureColors.teal, isDark ? 0.2 : 0.12) }]}>
                    <MaterialCommunityIcons name="note-text-outline" size={20} color={FeatureColors.teal} />
                  </View>
                  <View style={styles.itemCopy}>
                    <ThemedText type="defaultBold" numberOfLines={1}>
                      {note.title || 'Calendar note'}
                    </ThemedText>
                    {note.content ? (
                      <ThemedText type="small" themeColor="textSecondary" numberOfLines={4}>
                        {note.content}
                      </ThemedText>
                    ) : null}
                  </View>
                </Card>
              </Pressable>
            );
          })}

          {dayTodos.map((todo) => (
            <Card
              key={todo.id}
              style={[styles.itemCard, styles.categoryAccent, { borderStartColor: FeatureColors.violet }]}>
              <Pressable
                onPress={() => void handleToggleTodo(todo.id)}
                accessibilityRole="checkbox"
                accessibilityLabel={`Mark task ${todo.title} ${todo.completed ? 'incomplete' : 'complete'}`}
                accessibilityState={{ checked: todo.completed }}
                style={styles.checkTarget}>
                <MaterialCommunityIcons
                  name={todo.completed ? 'checkbox-marked-circle' : 'checkbox-blank-circle-outline'}
                  size={22}
                  color={todo.completed ? theme.success : FeatureColors.violet}
                />
              </Pressable>
              <Pressable
                onPress={() => {
                  triggerHaptic();
                  router.push('/todo');
                }}
                accessibilityRole="button"
                accessibilityLabel={`Open to-do list for ${todo.title}`}
                style={({ pressed }) => [styles.itemCopyTap, pressed && PressFeedback]}>
                <ThemedText
                  type="defaultBold"
                  numberOfLines={1}
                  style={todo.completed ? styles.doneText : undefined}>
                  {todo.title}
                </ThemedText>
                <ThemedText type="caption" themeColor="textSecondary">
                  Task · {todo.priority} priority · {todo.category}
                </ThemedText>
              </Pressable>
            </Card>
          ))}

          {dayBills.map((bill) => (
            <BillRow key={bill.id} bill={bill} formatAmount={formatAmount} />
          ))}

          {dayDebts.map((debt) => (
            <DebtRow key={debt.id} debt={debt} formatAmount={formatAmount} />
          ))}
        </View>
      )}

      <CalendarEntrySheet
        key={sheet.key}
        visible={sheet.visible}
        onClose={() => setSheet((current) => ({ ...current, visible: false }))}
        dateKey={selectedDateKey}
        initialMode={sheet.mode}
        editingEntry={sheet.editing}
        onSaveEntry={handleSaveEntry}
        onDeleteEntry={handleDeleteEntry}
        onSaveTodo={handleSaveTodo}
      />
    </Screen>
  );
}

function LegendDot({ color, label }: { color: string; label: string }) {
  return (
    <View style={styles.legendItem}>
      <View style={[styles.legendDot, { backgroundColor: color }]} />
      <ThemedText type="micro" themeColor="textSecondary">
        {label}
      </ThemedText>
    </View>
  );
}

function BillRow({
  bill,
  formatAmount,
}: {
  bill: ReminderWithDerivedStatus;
  formatAmount: (amount: number) => string;
}) {
  const theme = useTheme();
  const isDark = useIsDark();
  const isPaid = bill.derivedStatus === 'paid';
  const isOverdue = bill.derivedStatus === 'overdue';
  const badgeColor = isPaid ? theme.success : isOverdue ? theme.danger : theme.accent;
  const remaining = getReminderRemainingAmount(bill);

  return (
    <Pressable
      onPress={() => {
        triggerHaptic();
        router.push({ pathname: '/bills/pay/[id]', params: { id: bill.id } });
      }}
      accessibilityRole="button"
      accessibilityLabel={`Open bill ${bill.title}`}
      style={({ pressed }) => [pressed && PressFeedback]}>
      <Card style={[styles.itemCard, styles.categoryAccent, { borderStartColor: badgeColor }]}>
        <View style={[styles.iconBadge, { backgroundColor: withAlpha(badgeColor, isDark ? 0.2 : 0.12) }]}>
          <MaterialCommunityIcons
            name={bill.category === 'Subscription' ? 'repeat' : 'calendar-clock'}
            size={20}
            color={badgeColor}
          />
        </View>
        <View style={styles.itemCopy}>
          <ThemedText type="defaultBold" numberOfLines={1}>
            {bill.title}
          </ThemedText>
          <ThemedText type="caption" themeColor="textSecondary">
            Bill · {bill.category} · {isPaid ? 'Paid' : isOverdue ? 'Overdue' : 'Due'}
          </ThemedText>
        </View>
        <ThemedText type="smallBold" style={{ color: badgeColor }}>
          {isPaid
            ? bill.amount !== null
              ? formatAmount(bill.amount)
              : 'Paid'
            : remaining !== null
              ? formatAmount(remaining)
              : 'Variable'}
        </ThemedText>
      </Card>
    </Pressable>
  );
}

function DebtRow({
  debt,
  formatAmount,
}: {
  debt: DebtRecord;
  formatAmount: (amount: number) => string;
}) {
  const isDark = useIsDark();
  const isLent = debt.type === 'lent';

  return (
    <Pressable
      onPress={() => {
        triggerHaptic();
        router.push({ pathname: '/debts/[id]', params: { id: debt.id } });
      }}
      accessibilityRole="button"
      accessibilityLabel={`Open debt with ${debt.personName}`}
      style={({ pressed }) => [pressed && PressFeedback]}>
      <Card style={[styles.itemCard, styles.categoryAccent, { borderStartColor: FeatureColors.crimson }]}>
        <View style={[styles.iconBadge, { backgroundColor: withAlpha(FeatureColors.crimson, isDark ? 0.2 : 0.12) }]}>
          <MaterialCommunityIcons name="account-cash-outline" size={20} color={FeatureColors.crimson} />
        </View>
        <View style={styles.itemCopy}>
          <ThemedText type="defaultBold" numberOfLines={1}>
            {isLent ? `${debt.personName} owes you` : `You owe ${debt.personName}`}
          </ThemedText>
          <ThemedText type="caption" themeColor="textSecondary">
            Debt due
          </ThemedText>
        </View>
        <ThemedText type="smallBold" style={{ color: FeatureColors.crimson }}>
          {formatAmount(debt.amount)}
        </ThemedText>
      </Card>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  monthBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: Spacing.two,
    paddingHorizontal: Spacing.two,
  },
  monthTitleWrap: {
    flex: 1,
    alignItems: 'center',
    gap: Spacing.half,
  },
  todayRow: {
    alignItems: 'flex-start',
  },
  gridCard: {
    gap: Spacing.two,
  },
  weekRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  weeksContainer: {
    gap: Spacing.one,
  },
  weekdayCell: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: Spacing.one,
  },
  weekdayText: {
    fontWeight: '700',
    textAlign: 'center',
  },
  emptyCell: {
    flex: 1,
    minHeight: 48,
  },
  dayCell: {
    flex: 1,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 2,
  },
  dayBadge: {
    width: 34,
    height: 34,
    borderRadius: Radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayNumber: {
    textAlign: 'center',
    includeFontPadding: false,
    lineHeight: 18,
  },
  dotRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    height: 6,
    marginTop: 3,
  },
  dot: {
    width: 5,
    height: 5,
    borderRadius: Radius.pill,
  },
  legendRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: Spacing.three,
    paddingTop: Spacing.two,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  legendDot: {
    width: 7,
    height: 7,
    borderRadius: Radius.pill,
  },
  chipStrip: {
    gap: Spacing.two,
    paddingVertical: Spacing.half,
  },
  upcomingCard: {
    gap: Spacing.two,
  },
  upcomingHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  agendaHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  agendaHeaderCopy: {
    gap: Spacing.half,
  },
  agendaList: {
    gap: Spacing.two,
  },
  itemCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  categoryAccent: {
    borderStartWidth: 3,
  },
  iconBadge: {
    width: 40,
    height: 40,
    borderRadius: Radius.medium,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkTarget: {
    minWidth: MinTouchTarget,
    minHeight: MinTouchTarget,
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemCopy: {
    flex: 1,
    gap: Spacing.half,
  },
  itemCopyTap: {
    flex: 1,
    minHeight: MinTouchTarget,
    justifyContent: 'center',
    gap: Spacing.half,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  flexShrink: {
    flexShrink: 1,
  },
  doneText: {
    textDecorationLine: 'line-through',
    opacity: 0.6,
  },
});
