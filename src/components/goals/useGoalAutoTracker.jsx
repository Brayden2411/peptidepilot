import { useMemo } from 'react';
import { differenceInDays, parseISO, format, subDays } from 'date-fns';

/**
 * Computes real-time derived progress for every goal from raw logs.
 * Returns a Map<goalId, { displayProgress, streak, longestStreak, missedDays, consistency, completedMilestones }>
 */
export function useGoalAutoTracker({ goals, peptideLogs, reminders, wellnessLogs }) {
  return useMemo(() => {
    const map = new Map();

    for (const goal of goals) {
      if (goal.status !== 'active') {
        map.set(goal.id, { displayProgress: goal.current_value || 0, streak: goal.streak || 0, longestStreak: goal.longest_streak || 0, missedDays: goal.missed_days || 0, consistency: 0 });
        continue;
      }

      let displayProgress = goal.current_value || 0;

      // ── Peptide-linked auto-tracking ────────────────────────────────────
      if (goal.linked_peptide && peptideLogs?.length) {
        const targetName = goal.linked_peptide.trim().toLowerCase();
        const matchingLogs = peptideLogs.filter(l =>
          l.peptide_name?.trim().toLowerCase() === targetName &&
          l.status === 'logged'
        );
        console.log(`[GoalTracker] Goal "${goal.title || goal.goal_type}" linked to "${goal.linked_peptide}" → ${matchingLogs.length} matching logs`);

        if (goal.unit_label === 'doses') {
          // Count total individual log entries
          displayProgress = matchingLogs.length;
        } else {
          // Count unique days
          displayProgress = new Set(matchingLogs.map(l => l.date)).size;
        }
      }

      // ── Consistency goal: count any-peptide log days ────────────────────
      if (goal.goal_type === 'consistency' && !goal.linked_peptide && peptideLogs?.length) {
        displayProgress = new Set(peptideLogs.filter(l => l.status === 'logged').map(l => l.date)).size;
      }

      // ── Sleep goal: count wellness log days with sleep_quality logged ────
      if (goal.goal_type === 'sleep' && !goal.linked_peptide && wellnessLogs?.length) {
        const sleepDays = wellnessLogs.filter(l => l.sleep_quality != null).map(l => l.date);
        displayProgress = Math.max(displayProgress, new Set(sleepDays).size);
      }

      // ── Mood/energy/focus: count wellness log days with metric logged ────
      if (['mood', 'energy', 'focus', 'recovery'].includes(goal.goal_type) && !goal.linked_peptide && wellnessLogs?.length) {
        const metricKey = goal.goal_type === 'energy' ? 'energy_level' : goal.goal_type;
        const days = wellnessLogs.filter(l => l[metricKey] != null).map(l => l.date);
        displayProgress = Math.max(displayProgress, new Set(days).size);
      }

      // ── Streak calculation ──────────────────────────────────────────────
      const logDates = new Set(
        (goal.linked_peptide
          ? peptideLogs.filter(l => l.peptide_name?.toLowerCase() === goal.linked_peptide?.toLowerCase() && l.status === 'logged')
          : peptideLogs.filter(l => l.status === 'logged')
        ).map(l => l.date)
      );

      let streak = 0;
      let longestStreak = goal.longest_streak || 0;
      let missedDays = 0;
      const today = format(new Date(), 'yyyy-MM-dd');
      const goalStart = goal.created_date ? goal.created_date.slice(0, 10) : null;
      const daysSinceStart = goalStart ? differenceInDays(new Date(), parseISO(goalStart)) : 30;
      const checkDays = Math.min(daysSinceStart + 1, 90);

      // Walk backwards from today to find current streak
      let tempStreak = 0;
      for (let i = 0; i < checkDays; i++) {
        const d = format(subDays(new Date(), i), 'yyyy-MM-dd');
        if (logDates.has(d)) {
          tempStreak++;
          if (i === 0 || logDates.has(format(subDays(new Date(), i - 1), 'yyyy-MM-dd'))) {
            streak = tempStreak;
          }
        } else {
          if (i > 0) missedDays++; // don't count today as missed yet
          if (streak === 0) tempStreak = 0;
        }
      }

      // Simple current streak: consecutive days ending today or yesterday
      streak = 0;
      for (let i = 0; i <= checkDays; i++) {
        const d = format(subDays(new Date(), i), 'yyyy-MM-dd');
        if (logDates.has(d)) {
          streak++;
        } else {
          break;
        }
      }
      longestStreak = Math.max(longestStreak, streak);

      // Consistency %: logged days / elapsed days
      const daysLogged = new Set(
        Array.from({ length: checkDays }, (_, i) => format(subDays(new Date(), i), 'yyyy-MM-dd'))
          .filter(d => logDates.has(d))
      ).size;
      const consistency = checkDays > 0 ? Math.round((daysLogged / checkDays) * 100) : 0;

      // Milestones auto-complete
      const milestones = (goal.milestones || []).map(m => ({
        ...m,
        completed: displayProgress >= m.value
      }));

      map.set(goal.id, {
        displayProgress,
        streak,
        longestStreak,
        missedDays,
        consistency,
        milestones
      });
    }

    return map;
  }, [goals, peptideLogs, reminders, wellnessLogs]);
}