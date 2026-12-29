/**
 * Pure helpers for To-Do due date formatting.
 * Free of React Native and `@/` imports so it runs under the Node test runner.
 */
import { parseLocalDueDate } from './calendar.ts';

export type TodoDueDateInfo = {
  text: string;
  isOverdue: boolean;
  isToday: boolean;
};

/**
 * Formats a task's `dueDate` (either a local `YYYY-MM-DD` key or an ISO timestamp)
 * relative to `now` in the device's local calendar.
 */
export function getTodoDueDateInfo(
  dueDateRaw?: string,
  now: Date = new Date(),
): TodoDueDateInfo | null {
  if (!dueDateRaw) return null;
  const due = parseLocalDueDate(dueDateRaw);
  if (!due) return null;

  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const dueDay = new Date(due.getFullYear(), due.getMonth(), due.getDate());

  const diffTime = dueDay.getTime() - today.getTime();
  const diffDays = Math.round(diffTime / (1000 * 3600 * 24));

  if (diffDays < 0) {
    return { text: `${Math.abs(diffDays)}d overdue`, isOverdue: true, isToday: false };
  }
  if (diffDays === 0) {
    return { text: 'Due today', isOverdue: false, isToday: true };
  }
  if (diffDays === 1) {
    return { text: 'Due tomorrow', isOverdue: false, isToday: false };
  }
  return {
    text: `Due ${due.toLocaleDateString('en', { month: 'short', day: 'numeric' })}`,
    isOverdue: false,
    isToday: false,
  };
}
