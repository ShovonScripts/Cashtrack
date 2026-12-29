import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { Card } from '@/components/card';
import { NOTE_COLOR_OPTIONS, noteTint } from '@/components/notes/note-tint';
import { ThemedText } from '@/components/themed-text';
import { Button, Chip, FormField, Icon, SegmentedControl, Sheet, SwitchRow } from '@/components/ui';
import { MinTouchTarget, Radius, Spacing } from '@/constants/theme';
import { useIsDark, useTheme } from '@/hooks/use-theme';
import type {
  CalendarDateKey,
  CalendarEntry,
  CalendarNotifyBefore,
  CalendarRepeat,
  CalendarSpecialOccasion,
} from '@/types/calendar';
import type { NoteColor } from '@/types/note';
import type { TodoCategory, TodoItem, TodoPriority } from '@/types/todo';
import {
  createCalendarEntryId,
  formatSpecialDayMilestone,
  getSpecialDayYears,
  isValidTime24,
  parseDateKey,
} from '@/utils/calendar';
import { confirmDelete } from '@/utils/confirm';
import { triggerHaptic } from '@/utils/motion';

export type CalendarSheetMode = 'note' | 'reminder' | 'special' | 'todo';

type CalendarEntrySheetProps = {
  visible: boolean;
  onClose: () => void;
  dateKey: CalendarDateKey;
  initialMode: CalendarSheetMode;
  editingEntry?: CalendarEntry | null;
  onSaveEntry: (entry: CalendarEntry) => Promise<void>;
  onDeleteEntry?: (id: string) => Promise<void>;
  onSaveTodo: (todo: TodoItem) => Promise<void>;
};

const QUICK_TIMES = ['09:00', '13:00', '18:00', '21:00'] as const;

const REPEAT_OPTIONS: readonly { key: CalendarRepeat; label: string }[] = [
  { key: 'none', label: 'Once' },
  { key: 'daily', label: 'Daily' },
  { key: 'weekly', label: 'Weekly' },
  { key: 'monthly', label: 'Monthly' },
  { key: 'yearly', label: 'Yearly' },
];

const ALERT_OPTIONS: readonly { key: CalendarNotifyBefore; label: string }[] = [
  { key: 'at-time', label: 'At time' },
  { key: '15m', label: '15m before' },
  { key: '1h', label: '1h before' },
  { key: '1d', label: '1 day before' },
  { key: 'none', label: 'Off' },
];

const OCCASION_OPTIONS: readonly { key: CalendarSpecialOccasion; label: string; placeholder: string }[] = [
  { key: 'birthday', label: 'Birthday', placeholder: "e.g. Ammu's Birthday" },
  { key: 'anniversary', label: 'Anniversary', placeholder: 'e.g. Wedding Anniversary' },
  { key: 'milestone', label: 'Milestone', placeholder: 'e.g. Graduation Day' },
  { key: 'holiday', label: 'Holiday', placeholder: 'e.g. Eid-ul-Fitr' },
  { key: 'other', label: 'Other', placeholder: 'e.g. Family Reunion' },
];

const TODO_CATEGORIES: readonly { key: TodoCategory; label: string }[] = [
  { key: 'personal', label: 'Personal' },
  { key: 'financial', label: 'Financial' },
  { key: 'bills', label: 'Bills' },
  { key: 'general', label: 'General' },
];

const MONTH_DAY_FORMAT = new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric' });
const FULL_DATE_FORMAT = new Intl.DateTimeFormat('en', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
const SWATCH_SIZE = 32;

/**
 * Bottom sheet for adding or editing a Calendar Note, Personal Reminder,
 * Special Day, or To-Do Task pinned to a date. Give it a new `key` on each open
 * so its form state starts fresh.
 */
export function CalendarEntrySheet({
  visible,
  onClose,
  dateKey,
  initialMode,
  editingEntry,
  onSaveEntry,
  onDeleteEntry,
  onSaveTodo,
}: CalendarEntrySheetProps) {
  const theme = useTheme();
  const isDark = useIsDark();

  const parsedDate = parseDateKey(dateKey) ?? new Date();
  const dateLabel = FULL_DATE_FORMAT.format(parsedDate);
  const monthDayLabel = MONTH_DAY_FORMAT.format(parsedDate);
  const targetYear = parsedDate.getFullYear();

  const [mode, setMode] = useState<CalendarSheetMode>(() => editingEntry?.kind ?? initialMode);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  // Note fields
  const [noteTitle, setNoteTitle] = useState(() => (editingEntry?.kind === 'note' ? editingEntry.title : ''));
  const [noteContent, setNoteContent] = useState(() => (editingEntry?.kind === 'note' ? editingEntry.content : ''));
  const [noteColor, setNoteColor] = useState<NoteColor>(() => (editingEntry?.kind === 'note' ? editingEntry.color : 'default'));

  // Reminder fields
  const [remTitle, setRemTitle] = useState(() => (editingEntry?.kind === 'reminder' ? editingEntry.title : ''));
  const [remTime, setRemTime] = useState(() => (editingEntry?.kind === 'reminder' ? editingEntry.time : '09:00'));
  const [remRepeat, setRemRepeat] = useState<CalendarRepeat>(() => (editingEntry?.kind === 'reminder' ? editingEntry.repeat : 'none'));
  const [remNotifyBefore, setRemNotifyBefore] = useState<CalendarNotifyBefore>(() =>
    editingEntry?.kind === 'reminder' ? (editingEntry.notifyBefore ?? 'at-time') : 'at-time',
  );
  const [remNotes, setRemNotes] = useState(() => (editingEntry?.kind === 'reminder' ? editingEntry.notes : ''));

  // Special Day fields
  const [specialTitle, setSpecialTitle] = useState(() => (editingEntry?.kind === 'special' ? editingEntry.title : ''));
  const [occasion, setOccasion] = useState<CalendarSpecialOccasion>(() =>
    editingEntry?.kind === 'special' ? editingEntry.occasion : 'birthday',
  );
  const [repeatYearly, setRepeatYearly] = useState<boolean>(() =>
    editingEntry?.kind === 'special' ? editingEntry.repeatYearly : true,
  );
  const [notifyOnDay, setNotifyOnDay] = useState<boolean>(() =>
    editingEntry?.kind === 'special' ? (editingEntry.notifyOnDay ?? true) : true,
  );
  const [notifyDayBefore, setNotifyDayBefore] = useState<boolean>(() =>
    editingEntry?.kind === 'special' ? (editingEntry.notifyDayBefore ?? true) : true,
  );
  const [startYearText, setStartYearText] = useState(() =>
    editingEntry?.kind === 'special' && editingEntry.startYear ? String(editingEntry.startYear) : '',
  );
  const [specialNote, setSpecialNote] = useState(() => (editingEntry?.kind === 'special' ? editingEntry.note : ''));

  // Task (To-Do) fields
  const [todoTitle, setTodoTitle] = useState('');
  const [todoPriority, setTodoPriority] = useState<TodoPriority>('medium');
  const [todoCategory, setTodoCategory] = useState<TodoCategory>('personal');

  const sheetTitle = editingEntry
    ? editingEntry.kind === 'note'
      ? 'Edit calendar note'
      : editingEntry.kind === 'reminder'
        ? 'Edit reminder'
        : 'Edit special day'
    : `Add to ${monthDayLabel}`;

  const parsedStartYear = startYearText.trim() === '' ? null : Number(startYearText.trim());
  const validStartYear =
    parsedStartYear === null
    || (Number.isInteger(parsedStartYear) && parsedStartYear >= 1900 && parsedStartYear <= targetYear);
  const milestonePreview =
    parsedStartYear !== null && validStartYear
      ? formatSpecialDayMilestone(
          occasion,
          getSpecialDayYears(
            {
              id: 'preview',
              kind: 'special',
              title: '',
              occasion,
              month: parsedDate.getMonth() + 1,
              day: parsedDate.getDate(),
              startYear: parsedStartYear,
              repeatYearly,
              note: '',
              createdAt: '',
              updatedAt: '',
            },
            targetYear,
          ),
        )
      : null;

  const occasionOption = OCCASION_OPTIONS.find((opt) => opt.key === occasion) ?? OCCASION_OPTIONS[0];

  const handleSave = async () => {
    if (busy) return;
    setError('');
    const nowIso = new Date().toISOString();

    if (mode === 'note') {
      if (!noteTitle.trim() && !noteContent.trim()) {
        setError('Write a title or a short note.');
        return;
      }
      setBusy(true);
      try {
        await onSaveEntry({
          id: editingEntry?.id ?? createCalendarEntryId('note'),
          kind: 'note',
          dateKey: editingEntry?.kind === 'note' ? editingEntry.dateKey : dateKey,
          title: noteTitle.trim(),
          content: noteContent.trim(),
          color: noteColor,
          createdAt: editingEntry?.createdAt ?? nowIso,
          updatedAt: nowIso,
        });
        triggerHaptic();
        onClose();
      } catch {
        setError('Could not save this note. Please try again.');
      } finally {
        setBusy(false);
      }
      return;
    }

    if (mode === 'reminder') {
      if (!remTitle.trim()) {
        setError('Give the reminder a title.');
        return;
      }
      if (!isValidTime24(remTime)) {
        setError('Enter time in 24-hour HH:MM format (e.g. 09:00 or 18:30).');
        return;
      }
      setBusy(true);
      try {
        const previous = editingEntry?.kind === 'reminder' ? editingEntry : null;
        await onSaveEntry({
          id: previous?.id ?? createCalendarEntryId('reminder'),
          kind: 'reminder',
          dateKey: previous?.dateKey ?? dateKey,
          title: remTitle.trim(),
          notes: remNotes.trim(),
          time: remTime.trim(),
          repeat: remRepeat,
          notifyBefore: remNotifyBefore,
          completed: previous?.completed ?? false,
          ...(previous?.completedDates ? { completedDates: previous.completedDates } : {}),
          createdAt: previous?.createdAt ?? nowIso,
          updatedAt: nowIso,
        });
        triggerHaptic();
        onClose();
      } catch {
        setError('Could not save this reminder. Please try again.');
      } finally {
        setBusy(false);
      }
      return;
    }

    if (mode === 'special') {
      if (!specialTitle.trim()) {
        setError('Give this special day a title.');
        return;
      }
      if (!validStartYear) {
        setError(`Enter a valid year between 1900 and ${targetYear}, or leave it blank.`);
        return;
      }
      setBusy(true);
      try {
        const previous = editingEntry?.kind === 'special' ? editingEntry : null;
        const targetMonth = previous?.month ?? parsedDate.getMonth() + 1;
        const targetDay = previous?.day ?? parsedDate.getDate();
        await onSaveEntry({
          id: previous?.id ?? createCalendarEntryId('special'),
          kind: 'special',
          title: specialTitle.trim(),
          occasion,
          month: targetMonth,
          day: targetDay,
          year: repeatYearly ? null : (previous?.year ?? targetYear),
          startYear: repeatYearly ? parsedStartYear : null,
          repeatYearly,
          notifyOnDay,
          notifyDayBefore,
          note: specialNote.trim(),
          createdAt: previous?.createdAt ?? nowIso,
          updatedAt: nowIso,
        });
        triggerHaptic();
        onClose();
      } catch {
        setError('Could not save this special day. Please try again.');
      } finally {
        setBusy(false);
      }
      return;
    }

    // mode === 'todo'
    if (!todoTitle.trim()) {
      setError('Enter a task title.');
      return;
    }
    setBusy(true);
    try {
      await onSaveTodo({
        id: `todo-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        title: todoTitle.trim(),
        completed: false,
        priority: todoPriority,
        category: todoCategory,
        dueDate: dateKey,
        createdAt: nowIso,
      });
      triggerHaptic();
      onClose();
    } catch {
      setError('Could not save this task. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = () => {
    if (!editingEntry || !onDeleteEntry) return;
    const label = editingEntry.title || 'this note';
    confirmDelete(`Delete "${label}"?`, 'This will remove it from your calendar.', async () => {
      setBusy(true);
      try {
        await onDeleteEntry(editingEntry.id);
        onClose();
      } catch {
        setError('Could not delete this item. Please try again.');
      } finally {
        setBusy(false);
      }
    });
  };

  const switchMode = (next: CalendarSheetMode) => {
    triggerHaptic();
    setMode(next);
    setError('');
  };

  return (
    <Sheet visible={visible} onClose={onClose} title={sheetTitle}>
      <ThemedText type="caption" themeColor="textSecondary">
        {mode === 'special' && repeatYearly ? `Repeats every year on ${monthDayLabel}` : dateLabel}
      </ThemedText>

      {!editingEntry ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
          <Chip label="Note" selected={mode === 'note'} onPress={() => switchMode('note')} />
          <Chip label="Reminder" selected={mode === 'reminder'} onPress={() => switchMode('reminder')} />
          <Chip label="Special Day" selected={mode === 'special'} onPress={() => switchMode('special')} />
          <Chip label="Task" selected={mode === 'todo'} onPress={() => switchMode('todo')} />
        </ScrollView>
      ) : null}

      {mode === 'note' ? (
        <View style={styles.section}>
          <FormField
            label="Title"
            value={noteTitle}
            onChangeText={(value) => {
              setNoteTitle(value);
              setError('');
            }}
            placeholder="Optional heading"
            maxLength={80}
          />
          <FormField
            label="Note"
            value={noteContent}
            onChangeText={(value) => {
              setNoteContent(value);
              setError('');
            }}
            placeholder="Write anything about this day…"
            helper="Silent note — no alarm or notification."
            multiline
          />
          <View style={styles.field}>
            <ThemedText type="smallBold">Colour</ThemedText>
            <View accessibilityRole="radiogroup" accessibilityLabel="Note colour" style={styles.wrapRow}>
              {NOTE_COLOR_OPTIONS.map((option) => {
                const selected = noteColor === option.key;
                const tint = noteTint(option.key, theme, isDark, 'card');
                return (
                  <Pressable
                    key={option.key}
                    onPress={() => {
                      triggerHaptic();
                      setNoteColor(option.key);
                    }}
                    accessibilityRole="radio"
                    accessibilityLabel={option.label}
                    accessibilityState={{ checked: selected }}
                    style={styles.swatchTarget}>
                    <View
                      style={[
                        styles.swatch,
                        {
                          backgroundColor: tint.fill,
                          borderColor: selected ? theme.accent : tint.edge,
                          borderWidth: selected ? 2 : 1,
                        },
                      ]}>
                      {selected ? <Icon name="check" size="sm" color={theme.accent} /> : null}
                    </View>
                  </Pressable>
                );
              })}
            </View>
          </View>
        </View>
      ) : null}

      {mode === 'reminder' ? (
        <View style={styles.section}>
          <FormField
            label="Reminder"
            value={remTitle}
            onChangeText={(value) => {
              setRemTitle(value);
              setError('');
            }}
            placeholder="e.g. Call doctor, Pay tuition"
            maxLength={100}
          />
          <FormField
            label="Time (24-hour HH:MM)"
            value={remTime}
            onChangeText={(value) => {
              setRemTime(value);
              setError('');
            }}
            placeholder="09:00"
            maxLength={5}
            keyboardType="numbers-and-punctuation"
          />
          <View style={styles.wrapRow}>
            {QUICK_TIMES.map((time) => (
              <Chip
                key={time}
                label={time}
                selected={remTime === time}
                onPress={() => {
                  triggerHaptic();
                  setRemTime(time);
                  setError('');
                }}
              />
            ))}
          </View>
          <View style={styles.field}>
            <ThemedText type="smallBold">Repeat</ThemedText>
            <View style={styles.wrapRow}>
              {REPEAT_OPTIONS.map((option) => (
                <Chip
                  key={option.key}
                  label={option.label}
                  selected={remRepeat === option.key}
                  onPress={() => {
                    triggerHaptic();
                    setRemRepeat(option.key);
                  }}
                />
              ))}
            </View>
          </View>
          <View style={styles.field}>
            <ThemedText type="smallBold">Alert</ThemedText>
            <View style={styles.wrapRow}>
              {ALERT_OPTIONS.map((option) => (
                <Chip
                  key={option.key}
                  label={option.label}
                  selected={remNotifyBefore === option.key}
                  onPress={() => {
                    triggerHaptic();
                    setRemNotifyBefore(option.key);
                  }}
                />
              ))}
            </View>
          </View>
          <FormField
            label="Details"
            value={remNotes}
            onChangeText={setRemNotes}
            placeholder="Optional extra details"
            multiline
          />
        </View>
      ) : null}

      {mode === 'special' ? (
        <View style={styles.section}>
          <View style={styles.field}>
            <ThemedText type="smallBold">Occasion</ThemedText>
            <View style={styles.wrapRow}>
              {OCCASION_OPTIONS.map((option) => (
                <Chip
                  key={option.key}
                  label={option.label}
                  selected={occasion === option.key}
                  onPress={() => {
                    triggerHaptic();
                    setOccasion(option.key);
                  }}
                />
              ))}
            </View>
          </View>
          <FormField
            label="Title"
            value={specialTitle}
            onChangeText={(value) => {
              setSpecialTitle(value);
              setError('');
            }}
            placeholder={occasionOption.placeholder}
            autoCapitalize="words"
            maxLength={60}
          />
          <Card padded={false}>
            <SwitchRow
              label="Repeat every year"
              value={repeatYearly}
              onValueChange={(value) => {
                triggerHaptic();
                setRepeatYearly(value);
              }}
            />
            <SwitchRow
              label="Notify on the day (9:00 AM)"
              value={notifyOnDay}
              onValueChange={(value) => {
                triggerHaptic();
                setNotifyOnDay(value);
              }}
            />
            <SwitchRow
              label="Heads-up day before (6:00 PM)"
              value={notifyDayBefore}
              onValueChange={(value) => {
                triggerHaptic();
                setNotifyDayBefore(value);
              }}
            />
          </Card>
          {repeatYearly ? (
            <FormField
              label={occasion === 'birthday' ? 'Birth year (optional)' : 'Start year (optional)'}
              value={startYearText}
              onChangeText={(value) => {
                setStartYearText(value.replace(/[^0-9]/g, '').slice(0, 4));
                setError('');
              }}
              placeholder="e.g. 1998"
              keyboardType="number-pad"
              maxLength={4}
              helper={
                milestonePreview
                  ? `${milestonePreview} in ${targetYear}`
                  : 'Add a year to track age or years automatically.'
              }
            />
          ) : null}
          <FormField
            label="Plans, gift ideas or note"
            value={specialNote}
            onChangeText={setSpecialNote}
            placeholder="e.g. Dinner plan, gift idea, message"
            helper="Optional"
            multiline
          />
        </View>
      ) : null}

      {mode === 'todo' ? (
        <View style={styles.section}>
          <FormField
            label="Task"
            value={todoTitle}
            onChangeText={(value) => {
              setTodoTitle(value);
              setError('');
            }}
            placeholder="e.g. Review monthly budget"
            maxLength={120}
          />
          <SegmentedControl
            label="Priority"
            value={todoPriority}
            onChange={setTodoPriority}
            options={[
              { value: 'low', label: 'Low' },
              { value: 'medium', label: 'Medium' },
              { value: 'high', label: 'High' },
            ]}
          />
          <View style={styles.field}>
            <ThemedText type="smallBold">Category</ThemedText>
            <View style={styles.wrapRow}>
              {TODO_CATEGORIES.map((option) => (
                <Chip
                  key={option.key}
                  label={option.label}
                  selected={todoCategory === option.key}
                  onPress={() => {
                    triggerHaptic();
                    setTodoCategory(option.key);
                  }}
                />
              ))}
            </View>
          </View>
        </View>
      ) : null}

      {error ? (
        <ThemedText type="caption" themeColor="danger" accessibilityLiveRegion="polite">
          {error}
        </ThemedText>
      ) : null}

      <Button
        label={
          editingEntry
            ? 'Save changes'
            : mode === 'note'
              ? 'Save note'
              : mode === 'reminder'
                ? 'Save reminder'
                : mode === 'special'
                  ? 'Save special day'
                  : 'Add task'
        }
        onPress={() => void handleSave()}
        loading={busy}
      />

      {editingEntry && onDeleteEntry ? (
        <Button label="Delete" variant="danger" onPress={handleDelete} disabled={busy} />
      ) : null}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  section: { gap: Spacing.three },
  field: { gap: Spacing.one },
  chipRow: { gap: Spacing.two, paddingVertical: Spacing.half },
  wrapRow: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  swatchTarget: {
    width: MinTouchTarget,
    height: MinTouchTarget,
    alignItems: 'center',
    justifyContent: 'center',
  },
  swatch: {
    width: SWATCH_SIZE,
    height: SWATCH_SIZE,
    borderRadius: Radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
