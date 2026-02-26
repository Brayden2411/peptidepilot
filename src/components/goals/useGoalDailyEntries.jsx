import { useMemo } from 'react';
import { format, addDays, parseISO, isAfter, isBefore, isEqual } from 'date-fns';
import { base44 } from '@/api/base44Client';

/**
 * Generate all dates for a goal from created_date for target_value days.
 * Returns array of 'yyyy-MM-dd' strings.
 */
export function generateGoalDates(goal) {
  const startStr = goal.created_date?.slice(0, 10) || format(new Date(), 'yyyy-MM-dd');
  const start = parseISO(startStr);
  const count = Math.max(1, Math.round(goal.target_value || 1));
  const dates = [];
  for (let i = 0; i < count; i++) {
    dates.push(format(addDays(start, i), 'yyyy-MM-dd'));
  }
  return dates;
}

/**
 * Create daily entries for a newly created goal.
 * Call this right after creating the UserGoal entity.
 */
export async function createGoalEntries(goal) {
  const dates = generateGoalDates(goal);
  const goalName = goal.title || goal.goal_type || 'Goal';
  const entries = dates.map(date => ({
    goal_id: goal.id,
    goal_name: goalName,
    goal_type: goal.goal_type || '',
    date,
    status: 'pending',
    type: 'goal'
  }));
  // Bulk create in batches of 50 to avoid payload limits
  for (let i = 0; i < entries.length; i += 50) {
    await base44.entities.GoalDailyEntry.bulkCreate(entries.slice(i, i + 50));
  }
}

/**
 * Log today's goal entry. Checks if already logged.
 * Returns { alreadyLogged: boolean, entry: object | null }
 */
export async function logGoalEntry(goalId) {
  const today = format(new Date(), 'yyyy-MM-dd');
  // Find today's entry
  const entries = await base44.entities.GoalDailyEntry.filter({ goal_id: goalId, date: today });
  if (entries.length > 0) {
    const entry = entries[0];
    if (entry.status === 'logged') {
      return { alreadyLogged: true, entry };
    }
    // Update to logged
    const updated = await base44.entities.GoalDailyEntry.update(entry.id, {
      status: 'logged',
      logged_at: new Date().toISOString()
    });
    return { alreadyLogged: false, entry: updated };
  }
  return { alreadyLogged: false, entry: null };
}

/**
 * Check if today's entry is already logged for a goal.
 */
export function isTodayLogged(goalId, goalEntries) {
  const today = format(new Date(), 'yyyy-MM-dd');
  return goalEntries.some(e => e.goal_id === goalId && e.date === today && e.status === 'logged');
}

/**
 * Delete future pending entries when a goal is deleted or shortened.
 */
export async function deleteFuturePendingEntries(goalId) {
  const today = format(new Date(), 'yyyy-MM-dd');
  const all = await base44.entities.GoalDailyEntry.filter({ goal_id: goalId });
  const toDelete = all.filter(e => e.status === 'pending' && e.date >= today);
  for (const e of toDelete) {
    await base44.entities.GoalDailyEntry.delete(e.id);
  }
}