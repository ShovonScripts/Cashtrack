import type { GoalContribution, MoneyGoal } from '../types/goal.ts';
import type { IncomeRecord } from '../types/income.ts';
import type { FinancialReminder, ReminderPaymentRecord } from '../types/reminder.ts';

export type RelationalSnapshot = {
  income: IncomeRecord[];
  goals: MoneyGoal[];
  contributions: GoalContribution[];
  reminders: FinancialReminder[];
  payments: ReminderPaymentRecord[];
};

/**
 * Prepares a relational snapshot so inserting it into a SQLite database with
 * `PRAGMA foreign_keys = ON` succeeds:
 * - Parent rows (`goals`, `income`, `reminders`) precede child rows.
 * - Any legacy orphan contribution whose goal is missing, or payment whose
 *   reminder is missing, is skipped because it cannot belong to any record.
 * - A contribution whose `sourceIncomeId` points to a missing income row keeps
 *   its savings toward the goal with `sourceIncomeId` cleared to `null`.
 */
export function prepareRelationalRestore(snapshot: RelationalSnapshot): RelationalSnapshot {
  const goalIds = new Set(snapshot.goals.map((goal) => goal.id));
  const incomeIds = new Set(snapshot.income.map((record) => record.id));
  const reminderIds = new Set(snapshot.reminders.map((reminder) => reminder.id));

  const contributions: GoalContribution[] = [];
  for (const contribution of snapshot.contributions) {
    if (!goalIds.has(contribution.goalId)) continue;
    if (contribution.sourceIncomeId && !incomeIds.has(contribution.sourceIncomeId)) {
      contributions.push({ ...contribution, sourceIncomeId: null });
    } else {
      contributions.push(contribution);
    }
  }

  const payments = snapshot.payments.filter((payment) => reminderIds.has(payment.reminderId));

  return {
    goals: snapshot.goals,
    income: snapshot.income,
    contributions,
    reminders: snapshot.reminders,
    payments,
  };
}

/** How many records `prepareRelationalRestore` leaves out because their pot or bill is gone. */
export function countSkippedRecords(snapshot: RelationalSnapshot): { contributions: number; payments: number } {
  const prepared = prepareRelationalRestore(snapshot);
  return {
    contributions: snapshot.contributions.length - prepared.contributions.length,
    payments: snapshot.payments.length - prepared.payments.length,
  };
}

/** One sentence for the restore message, or an empty string when nothing was left out. */
export function describeSkippedRecords(skipped: { contributions: number; payments: number }): string {
  const parts: string[] = [];
  if (skipped.payments > 0) {
    parts.push(`${skipped.payments} bill ${skipped.payments === 1 ? 'payment' : 'payments'}`);
  }
  if (skipped.contributions > 0) {
    parts.push(`${skipped.contributions} pot ${skipped.contributions === 1 ? 'deposit' : 'deposits'}`);
  }
  if (parts.length === 0) return '';
  const verb = skipped.payments + skipped.contributions === 1 ? 'was' : 'were';
  return `${parts.join(' and ')} ${verb} left out because the original bill or pot no longer exists.`;
}
