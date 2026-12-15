import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Card } from '@/components/card';
import { SummaryHeroCard } from '@/components/dashboard/summary-hero-card';
import { ThemedText } from '@/components/themed-text';
import { FeatureColors, Radius, Spacing, withAlpha } from '@/constants/theme';
import { useFinancialReminders } from '@/context/financial-reminders-context';
import { useTheme } from '@/hooks/use-theme';
import { getReminderRemainingAmount } from '@/utils/reminder-payment';
import { triggerHaptic } from '@/utils/haptics';

function getReminderCategoryIcon(category: string): keyof typeof MaterialCommunityIcons.glyphMap {
  switch (category) {
    case 'Bills':
    case 'Utilities':
      return 'flash';
    case 'Rent':
      return 'home';
    case 'EMI':
    case 'Loan':
      return 'bank';
    case 'Credit Card':
      return 'credit-card';
    case 'Subscription':
      return 'repeat';
    case 'Insurance':
      return 'shield-check';
    default:
      return 'calendar-clock';
  }
}

function getReminderCategoryColor(
  category: string,
  isOverdue: boolean,
  isDueToday: boolean,
  theme: ReturnType<typeof useTheme>
): string {
  if (isOverdue) return FeatureColors.crimson;
  if (isDueToday) return '#D97706';
  switch (category) {
    case 'Rent':
      return '#2563EB';
    case 'Bills':
    case 'Utilities':
      return FeatureColors.sky;
    case 'EMI':
    case 'Loan':
    case 'Credit Card':
      return '#7C3AED';
    case 'Subscription':
      return FeatureColors.emerald;
    case 'Insurance':
      return '#0891B2';
    default:
      return theme.accent;
  }
}

export function UpcomingBillsWidget({ formatAmount }: { formatAmount: (amount: number) => string }) {
  const { reminders } = useFinancialReminders();
  const theme = useTheme();

  const activeReminders = reminders
    .filter((r) => r.derivedStatus !== 'paid' && r.derivedStatus !== 'skipped')
    .sort((a, b) => a.daysUntilDue - b.daysUntilDue);

  const upcomingList = activeReminders.slice(0, 3);
  const overdueCount = activeReminders.filter((r) => r.derivedStatus === 'overdue').length;
  const totalAmountDue = activeReminders.reduce((sum, r) => sum + (getReminderRemainingAmount(r) ?? 0), 0);
  const nextReminder = activeReminders[0];

  const safeFormat = (amt: number | null) => (amt !== null ? formatAmount(amt) : 'Variable');

  const nextDueShort = nextReminder
    ? nextReminder.daysUntilDue < 0
      ? `${Math.abs(nextReminder.daysUntilDue)}d overdue`
      : nextReminder.daysUntilDue === 0
        ? 'Due today'
        : `In ${nextReminder.daysUntilDue}d`
    : null;

  const heroChips = nextReminder
    ? [
        {
          label: `Next: ${nextReminder.title} · ${nextDueShort}`,
          tone: nextReminder.daysUntilDue < 0 ? ('negative' as const) : ('info' as const),
        },
        ...(overdueCount > 0
          ? [{ label: `${overdueCount} overdue`, tone: 'negative' as const }]
          : []),
      ]
    : [{ label: 'All caught up', tone: 'positive' as const }];

  const heroPill =
    activeReminders.length > 0
      ? `${activeReminders.length} due`
      : 'Caught up';

  return (
    <View style={styles.billsWidgetContainer}>
      {/* SECTION 1: UNIFIED HERO CARD (MATCHES COST SUMMARY & MONEY SNAPSHOT) */}
      <SummaryHeroCard
        title="BILLS & REMINDERS"
        pill={heroPill}
        amount={totalAmountDue}
        formatAmount={formatAmount}
        chips={heroChips}
        onPress={() => router.push('/bills')}
        accessibilityLabel={`Bills and reminders. Total due ${formatAmount(totalAmountDue)}. ${
          nextReminder ? `Next ${nextReminder.title} ${nextDueShort}.` : 'All upcoming bills caught up.'
        }${overdueCount > 0 ? ` ${overdueCount} overdue.` : ''}`}
        accessibilityHint="Opens all bills and reminders"
        actionLabel="Subscriptions & Recurring Hub"
        actionIcon="repeat"
        onActionPress={() => router.push('/subscriptions')}
      />

      {/* SECTION 2: INTERACTIVE CATEGORIZED PAYMENT FEED (BOTTOM) */}
      <View style={styles.billsFeedSection}>
        <View style={styles.feedHeaderRow}>
          <ThemedText type="caption" themeColor="textSecondary" style={styles.feedTitle}>
            UPCOMING PAYMENTS ({activeReminders.length})
          </ThemedText>
          <Pressable
            onPress={() => {
              triggerHaptic();
              router.push('/bills/add');
            }}
            accessibilityRole="button"
            accessibilityLabel="Add new bill"
            hitSlop={8}
            style={({ pressed }) => [styles.quickAddPill, { backgroundColor: theme.cardMuted, borderColor: theme.border }, pressed && styles.pressed]}>
            <MaterialCommunityIcons name="plus" size={14} color={theme.accent} />
            <ThemedText type="caption" style={{ color: theme.accent, fontWeight: '700' }}>Add bill</ThemedText>
          </Pressable>
        </View>

        {activeReminders.length === 0 ? (
          <Card style={styles.emptyFeedCard}>
            <Pressable
              onPress={() => {
                triggerHaptic();
                router.push('/bills/add');
              }}
              accessibilityRole="button"
              style={({ pressed }) => [styles.emptyFeedButton, pressed && styles.pressed]}>
              <MaterialCommunityIcons name="calendar-plus" size={32} color={theme.accent} />
              <View style={{ gap: 2, alignItems: 'center' }}>
                <ThemedText type="smallBold" style={{ color: theme.accent }}>
                  No upcoming bills due
                </ThemedText>
                <ThemedText type="caption" themeColor="textSecondary" style={{ textAlign: 'center' }}>
                  Tap to set up rent, utilities, or subscription reminders.
                </ThemedText>
              </View>
            </Pressable>
          </Card>
        ) : (
          <View style={styles.feedList}>
            {upcomingList.map((rem) => {
              const isOverdue = rem.derivedStatus === 'overdue';
              const isDueToday = rem.derivedStatus === 'due_today';
              const accentColor = getReminderCategoryColor(rem.category, isOverdue, isDueToday, theme);
              const iconName = getReminderCategoryIcon(rem.category);
              const remainingAmount = getReminderRemainingAmount(rem);
              const isPartiallyPaid =
                Math.max(0, rem.paidAmountCurrentCycle ?? 0) > 0 && (remainingAmount ?? 0) > 0;

              const statusText = isOverdue
                ? `${Math.abs(rem.daysUntilDue)}d overdue`
                : isDueToday
                  ? 'Due today'
                  : `In ${rem.daysUntilDue}d`;

              return (
                <Card key={rem.id} style={styles.feedItemCard} padded={false}>
                  <Pressable
                    onPress={() => {
                      triggerHaptic();
                      router.push({ pathname: '/bills/pay/[id]', params: { id: rem.id } });
                    }}
                    accessibilityRole="button"
                    accessibilityLabel={`Pay ${rem.title}, ${safeFormat(isPartiallyPaid ? remainingAmount : rem.amount)}`}
                    style={({ pressed }) => [styles.feedItemRow, pressed && styles.pressed]}>
                    <View style={[styles.categoryBadge, { backgroundColor: `${accentColor}1C` }]}>
                      <MaterialCommunityIcons name={iconName} size={20} color={accentColor} />
                    </View>

                    <View style={styles.feedItemCopy}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                        <ThemedText type="smallBold" numberOfLines={1} style={{ flexShrink: 1 }}>
                          {rem.title}
                        </ThemedText>
                        {isOverdue && (
                          <View style={styles.alertPillTag}>
                            <Text style={styles.alertPillText}>OVERDUE</Text>
                          </View>
                        )}
                      </View>
                      <ThemedText type="caption" style={{ color: isOverdue ? theme.danger : theme.textSecondary, fontSize: 11 }}>
                        <Text style={{ fontWeight: '700', color: accentColor }}>{statusText}</Text> · {rem.category}
                        {isPartiallyPaid ? ' · Part paid' : ''}
                      </ThemedText>
                    </View>

                    <View style={styles.feedRightCol}>
                      <ThemedText type="smallBold" style={[styles.feedAmount, { color: isOverdue ? theme.danger : theme.text }]}>
                        {safeFormat(isPartiallyPaid ? remainingAmount : rem.amount)}
                      </ThemedText>
                      <View style={[styles.payNowBtn, { backgroundColor: `${accentColor}18` }]}>
                        <MaterialCommunityIcons name="check-circle-outline" size={12} color={accentColor} />
                        <Text style={[styles.payNowText, { color: accentColor }]}>Pay</Text>
                      </View>
                    </View>
                  </Pressable>
                </Card>
              );
            })}
          </View>
        )}
      </View>
    </View>
  );
}


const styles = StyleSheet.create({
  billsWidgetContainer: {
    gap: Spacing.three,
  },
  pressed: {
    opacity: 0.75,
  },
  billsFeedSection: {
    gap: Spacing.two,
  },
  feedHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 2,
  },
  feedTitle: {
    letterSpacing: 0.8,
    fontSize: 11,
    fontWeight: '800',
  },
  quickAddPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radius.pill,
    borderWidth: StyleSheet.hairlineWidth,
  },
  emptyFeedCard: {
    padding: Spacing.four,
  },
  emptyFeedButton: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.two,
  },
  feedList: {
    gap: Spacing.two,
  },
  feedItemCard: {
    borderRadius: Radius.large,
    overflow: 'hidden',
  },
  feedItemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    padding: Spacing.three,
  },
  categoryBadge: {
    width: 42,
    height: 42,
    borderRadius: Radius.medium,
    alignItems: 'center',
    justifyContent: 'center',
  },
  feedItemCopy: {
    flex: 1,
    gap: 2,
  },
  alertPillTag: {
    backgroundColor: withAlpha(FeatureColors.crimson, 0.11),
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: Radius.small,
  },
  alertPillText: {
    color: FeatureColors.crimson,
    fontSize: 11,
    fontWeight: '800',
  },
  feedRightCol: {
    alignItems: 'flex-end',
    gap: 4,
  },
  feedAmount: {
    fontSize: 16,
    fontVariant: ['tabular-nums'],
  },
  payNowBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radius.pill,
  },
  payNowText: {
    fontSize: 11,
    fontWeight: '800',
  },
});
