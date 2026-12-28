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
