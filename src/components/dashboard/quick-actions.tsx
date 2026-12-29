import { MaterialCommunityIcons } from '@expo/vector-icons';
import { ImpactFeedbackStyle } from 'expo-haptics';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ActionTile, Chip, Icon, Sheet } from '@/components/ui';
import type { GlyphName } from '@/constants/icons';
import {
  DEFAULT_QUICK_ACTION_IDS,
  MAX_QUICK_ACTIONS,
  QUICK_ACTION_CATALOG,
  getQuickActionById,
  type QuickActionDefinition,
  type QuickActionGroup,
} from '@/constants/quick-actions';
import { FeatureColors, PressFeedback, Radius, Spacing } from '@/constants/theme';
import { usePreferences } from '@/context/expense-context';
import { useIsDark, useTheme } from '@/hooks/use-theme';
import { withAlpha } from '@/utils/color';
import { triggerHaptic } from '@/utils/motion';

const PER_ROW = 4;

const GROUP_LABELS: Record<QuickActionGroup, string> = {
  tool: 'Tools',
  money: 'Money & Records',
  insight: 'Insights & Budgets',
};

const GROUPS: readonly QuickActionGroup[] = ['tool', 'money', 'insight'];

type PickerMode = { type: 'add' } | { type: 'replace'; index: number } | null;

/**
 * Customizable grid of up to 8 one-tap shortcuts on Home.
 * Long-press any tile to enter edit mode: swap two tiles, switch a tile for
 * another tool/action, delete a tile, or add a new one from the catalog.
 */
export function QuickActions() {
  const theme = useTheme();
  const isDark = useIsDark();
  const { quickActionIds, setQuickActionIds } = usePreferences();

  const [editing, setEditing] = useState(false);
  const [swapSourceIndex, setSwapSourceIndex] = useState<number | null>(null);
  const [pickerMode, setPickerMode] = useState<PickerMode>(null);

  const actions: QuickActionDefinition[] = quickActionIds
    .map((id) => getQuickActionById(id))
    .filter((item): item is QuickActionDefinition => Boolean(item));

  const enterEditMode = (initialIndex?: number) => {
    triggerHaptic(ImpactFeedbackStyle.Medium);
    setEditing(true);
    setSwapSourceIndex(typeof initialIndex === 'number' ? initialIndex : null);
  };

  const exitEditMode = () => {
    triggerHaptic();
    setEditing(false);
    setSwapSourceIndex(null);
    setPickerMode(null);
  };

  const handleTilePress = (index: number, action: QuickActionDefinition) => {
    if (!editing) {
      triggerHaptic();
      router.push(action.route as never);
      return;
    }

    triggerHaptic();
    if (swapSourceIndex === null) {
      setSwapSourceIndex(index);
      return;
    }
    if (swapSourceIndex === index) {
      setSwapSourceIndex(null);
      return;
    }
    const next = [...quickActionIds];
    const temp = next[swapSourceIndex];
    next[swapSourceIndex] = next[index];
    next[index] = temp;
    setQuickActionIds(next);
    setSwapSourceIndex(null);
  };

  const handleDelete = (index: number) => {
    triggerHaptic(ImpactFeedbackStyle.Medium);
    const next = quickActionIds.filter((_, idx) => idx !== index);
    setQuickActionIds(next);
    setSwapSourceIndex(null);
  };

  const handlePickItem = (pickedId: string) => {
    if (!pickerMode) return;
    triggerHaptic();
    if (pickerMode.type === 'add') {
      if (quickActionIds.length < MAX_QUICK_ACTIONS && !quickActionIds.includes(pickedId)) {
        setQuickActionIds([...quickActionIds, pickedId]);
      }
    } else {
      const next = [...quickActionIds];
      next[pickerMode.index] = pickedId;
      setQuickActionIds(next);
    }
    setPickerMode(null);
    setSwapSourceIndex(null);
  };

  const handleReset = () => {
    triggerHaptic();
    setQuickActionIds([...DEFAULT_QUICK_ACTION_IDS]);
    setSwapSourceIndex(null);
  };

  type GridSlot =
    | { kind: 'action'; action: QuickActionDefinition; index: number }
    | { kind: 'add'; key: string }
    | { kind: 'spacer'; key: string };

  const slots: GridSlot[] = actions.map((action, index) => ({ kind: 'action', action, index }));
  if (actions.length < MAX_QUICK_ACTIONS) {
    slots.push({ kind: 'add', key: 'add-slot' });
  }
  while (slots.length % PER_ROW !== 0) {
    slots.push({ kind: 'spacer', key: `spacer-${slots.length}` });
  }

  const rows: GridSlot[][] = [];
  for (let i = 0; i < slots.length; i += PER_ROW) {
    rows.push(slots.slice(i, i + PER_ROW));
  }

  const activeSet = new Set(quickActionIds);
  const replacingId = pickerMode?.type === 'replace' ? quickActionIds[pickerMode.index] : undefined;
  const isDefaultLayout =
    quickActionIds.length === DEFAULT_QUICK_ACTION_IDS.length
    && quickActionIds.every((id, idx) => id === DEFAULT_QUICK_ACTION_IDS[idx]);
  const isFull = quickActionIds.length >= MAX_QUICK_ACTIONS;

  return (
    <View style={styles.wrapper}>
      {editing && (
        <View style={[styles.editBar, { backgroundColor: theme.cardMuted, borderColor: theme.border }]}>
          <ThemedText type="caption" themeColor="textSecondary" style={styles.editHint} numberOfLines={1}>
            {swapSourceIndex !== null ? 'Tap another tile to swap' : 'Tap 2 to swap · or switch / delete'}
          </ThemedText>
          <View style={styles.editActions}>
            <Pressable
              onPress={handleReset}
              accessibilityRole="button"
              accessibilityLabel="Reset quick actions to default"
              hitSlop={6}
              style={styles.editBtn}>
              <ThemedText type="caption" style={{ color: theme.textSecondary, fontWeight: '700' }}>
                Reset
              </ThemedText>
            </Pressable>
            <Pressable
              onPress={exitEditMode}
              accessibilityRole="button"
              accessibilityLabel="Finish editing quick actions"
              hitSlop={6}
              style={[styles.doneBtn, { backgroundColor: theme.accentFill }]}>
              <ThemedText type="caption" style={{ color: theme.onBrand, fontWeight: '700' }}>
                Done
              </ThemedText>
            </Pressable>
          </View>
        </View>
      )}

      <View style={styles.rows}>
        {rows.map((row, rowIdx) => (
          <View key={rowIdx} style={styles.row}>
            {row.map((slot) => {
              if (slot.kind === 'spacer') {
                return <View key={slot.key} style={styles.spacer} />;
              }

              if (slot.kind === 'add') {
                return (
                  <Pressable
                    key={slot.key}
                    onPress={() => {
                      triggerHaptic();
                      setPickerMode({ type: 'add' });
                    }}
                    onLongPress={() => enterEditMode()}
                    accessibilityRole="button"
                    accessibilityLabel="Add or manage quick action shortcuts"
                    accessibilityHint="Opens shortcut manager to add, remove, or reorder tools"
                    style={({ pressed }) => [
                      styles.addTile,
                      {
                        backgroundColor: withAlpha(theme.accent, isDark ? 0.08 : 0.04),
                        borderColor: withAlpha(theme.accent, isDark ? 0.5 : 0.36),
                      },
                      pressed && PressFeedback,
                    ]}>
                    <View
                      style={[
                        styles.addBadge,
                        { backgroundColor: withAlpha(theme.accent, isDark ? 0.18 : 0.12) },
                      ]}>
                      <MaterialCommunityIcons name="plus" size={22} color={theme.accent} />
                    </View>
                    <ThemedText type="caption" style={{ color: theme.accent, fontWeight: '700' }}>
                      Add
                    </ThemedText>
                  </Pressable>
                );
              }

              const { action, index } = slot;
              const isSelected = editing && swapSourceIndex === index;
              const color = FeatureColors[action.colorKey];

              return (
                <View key={action.id} style={styles.tileWrap}>
                  <ActionTile
                    label={action.label}
                    icon={action.icon as GlyphName}
                    color={color}
                    selected={isSelected}
                    accessibilityLabel={editing ? `${action.label}. Tap to swap.` : action.hint}
                    onPress={() => handleTilePress(index, action)}
                    onLongPress={() => enterEditMode(index)}
                  />

                  {editing && (
                    <>
                      <Pressable
                        onPress={() => {
                          triggerHaptic();
                          setPickerMode({ type: 'replace', index });
                        }}
                        accessibilityRole="button"
                        accessibilityLabel={`Switch ${action.label} for another shortcut`}
                        hitSlop={6}
                        style={[
                          styles.cornerBtn,
                          styles.cornerLeft,
                          { backgroundColor: theme.card, borderColor: theme.border },
                        ]}>
                        <MaterialCommunityIcons name="swap-horizontal" size={13} color={theme.text} />
                      </Pressable>

                      <Pressable
                        onPress={() => handleDelete(index)}
                        accessibilityRole="button"
                        accessibilityLabel={`Remove ${action.label} from quick actions`}
                        hitSlop={6}
                        style={[
                          styles.cornerBtn,
                          styles.cornerRight,
                          { backgroundColor: theme.dangerFill, borderColor: theme.dangerFill },
                        ]}>
                        <MaterialCommunityIcons name="close" size={13} color={theme.onBrand} />
                      </Pressable>
                    </>
                  )}
                </View>
              );
            })}
          </View>
        ))}
      </View>

      <Sheet
        visible={pickerMode !== null}
        onClose={() => setPickerMode(null)}
        title={pickerMode?.type === 'replace' ? 'Switch shortcut' : 'Manage shortcuts'}>
        <ScrollView style={styles.pickerScroll} showsVerticalScrollIndicator={false}>
          {pickerMode?.type === 'add' ? (
            <View style={styles.pickerGroup}>
              <View style={styles.manageHeader}>
                <ThemedText type="caption" themeColor="textSecondary" style={styles.groupTitle}>
                  {`ON YOUR HOME (${actions.length}/${MAX_QUICK_ACTIONS})`}
                </ThemedText>
              </View>
              <View style={styles.chipWrap}>
                {actions.map((action, index) => (
                  <Chip
                    key={action.id}
                    label={`${action.label} ×`}
                    accessibilityLabel={`Remove ${action.label} from Home`}
                    onPress={() => handleDelete(index)}
                  />
                ))}
                <Chip
                  label="Reorder"
                  accessibilityLabel="Reorder shortcuts on Home"
                  onPress={() => {
                    setPickerMode(null);
                    enterEditMode();
                  }}
                />
                {!isDefaultLayout ? (
                  <Chip
                    label="Reset"
                    accessibilityLabel="Reset shortcuts to default"
                    onPress={handleReset}
                  />
                ) : null}
              </View>
              {isFull ? (
                <ThemedText type="caption" themeColor="textSecondary">
                  All 8 slots are full — tap any shortcut above to remove one first.
                </ThemedText>
              ) : (
                <ThemedText type="caption" themeColor="textSecondary" style={styles.sectionDividerTitle}>
                  ADD MORE
                </ThemedText>
              )}
            </View>
          ) : null}

          {pickerMode?.type === 'add' && isFull
            ? null
            : GROUPS.map((group) => {
            const groupItems = QUICK_ACTION_CATALOG.filter(
              (item) => item.group === group && (!activeSet.has(item.id) || item.id === replacingId),
            );
            if (groupItems.length === 0) return null;

            return (
              <View key={group} style={styles.pickerGroup}>
                <ThemedText type="caption" themeColor="textSecondary" style={styles.groupTitle}>
                  {GROUP_LABELS[group].toUpperCase()}
                </ThemedText>
                {groupItems.map((item) => {
                  const isCurrent = item.id === replacingId;
                  const hue = FeatureColors[item.colorKey];
                  return (
                    <Pressable
                      key={item.id}
                      onPress={() => handlePickItem(item.id)}
                      accessibilityRole="button"
                      accessibilityLabel={`${item.label}. ${item.hint}`}
                      style={({ pressed }) => [
                        styles.pickerRow,
                        {
                          backgroundColor: isCurrent ? theme.accentMuted : theme.cardMuted,
                          borderColor: isCurrent ? theme.accent : theme.border,
                        },
                        pressed && PressFeedback,
                      ]}>
                      <View
                        style={[
                          styles.pickerBadge,
                          {
                            backgroundColor: withAlpha(hue, isDark ? 0.18 : 0.12),
                            borderColor: withAlpha(hue, isDark ? 0.34 : 0.22),
                          },
                        ]}>
                        <Icon name={item.icon as GlyphName} size="md" color={hue} />
                      </View>
                      <View style={styles.pickerCopy}>
                        <ThemedText type="smallBold">{item.label}</ThemedText>
                        <ThemedText type="caption" themeColor="textSecondary" numberOfLines={1}>
                          {item.hint}
                        </ThemedText>
                      </View>
                      {isCurrent && (
                        <ThemedText type="caption" style={{ color: theme.accent, fontWeight: '700' }}>
                          Current
                        </ThemedText>
                      )}
                    </Pressable>
                  );
                })}
              </View>
            );
          })}
        </ScrollView>
      </Sheet>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { gap: Spacing.two },
  editBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.two,
    paddingVertical: 6,
    paddingHorizontal: Spacing.two,
    borderRadius: Radius.medium,
    borderWidth: StyleSheet.hairlineWidth,
  },
  editHint: { flex: 1 },
  editActions: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  editBtn: { paddingHorizontal: 8, paddingVertical: 4 },
  doneBtn: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: Radius.pill },
  rows: { gap: Spacing.two },
  row: { flexDirection: 'row', gap: Spacing.two },
  tileWrap: { flex: 1, position: 'relative' },
  spacer: { flex: 1 },
  addTile: {
    flex: 1,
    minHeight: 92,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.two,
    borderRadius: Radius.large,
    borderWidth: 1,
    borderStyle: 'dashed',
  },
  addBadge: {
    width: 40,
    height: 40,
    borderRadius: Radius.medium,
    alignItems: 'center',
    justifyContent: 'center',
  },
  manageHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
  sectionDividerTitle: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.6,
    marginTop: Spacing.two,
  },
  cornerBtn: {
    position: 'absolute',
    top: -6,
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cornerLeft: { left: -4 },
  cornerRight: { right: -4 },
  pickerScroll: { maxHeight: 380 },
  pickerGroup: { gap: Spacing.one, marginBottom: Spacing.three },
  groupTitle: { fontSize: 11, fontWeight: '700', letterSpacing: 0.6, marginBottom: 2 },
  pickerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    padding: Spacing.two,
    borderRadius: Radius.medium,
    borderWidth: StyleSheet.hairlineWidth,
  },
  pickerBadge: {
    width: 36,
    height: 36,
    borderRadius: Radius.small,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pickerCopy: { flex: 1, gap: 1 },
});
