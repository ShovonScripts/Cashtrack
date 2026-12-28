import { initDatabase } from '@/storage/db';
import {
  getAllPayments,
  getAllReminders,
  insertPaymentWithDb,
  insertReminderWithDb,
} from '@/storage/financial-reminders-repository';
import {
  getAllContributions,
  getAllGoals,
  insertContributionWithDb,
  insertGoalWithDb,
} from '@/storage/goal-repository';
import { getAllIncome, insertIncomeWithDb } from '@/storage/income-repository';
import { prepareRelationalRestore, type RelationalSnapshot } from '@/storage/relational-snapshot';

export type { RelationalSnapshot };

export async function captureRelationalSnapshot(): Promise<RelationalSnapshot> {
  const [income, goals, contributions, reminders, payments] = await Promise.all([
    getAllIncome(),
    getAllGoals(),
    getAllContributions(),
    getAllReminders(),
    getAllPayments(),
  ]);

  return { income, goals, contributions, reminders, payments };
}

export async function replaceRelationalData(snapshot: RelationalSnapshot): Promise<void> {
  const ordered = prepareRelationalRestore(snapshot);
  const db = await initDatabase();
  await db.withExclusiveTransactionAsync(async (txn) => {
    await txn.runAsync('DELETE FROM reminder_payments');
    await txn.runAsync('DELETE FROM financial_reminders');
    await txn.runAsync('DELETE FROM goal_contributions');
    await txn.runAsync('DELETE FROM money_goals');
    await txn.runAsync('DELETE FROM income_transactions');

    for (const goal of ordered.goals) {
      await insertGoalWithDb(txn, goal);
    }
    for (const incomeRecord of ordered.income) {
      await insertIncomeWithDb(txn, incomeRecord);
    }
    for (const contribution of ordered.contributions) {
      await insertContributionWithDb(txn, contribution);
    }
    for (const reminder of ordered.reminders) {
      await insertReminderWithDb(txn, reminder);
    }
    for (const payment of ordered.payments) {
      await insertPaymentWithDb(txn, payment);
    }
  });
}
