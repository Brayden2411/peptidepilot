import { useMemo } from 'react';
import { subDays, format } from 'date-fns';

/**
 * Computes a dynamic wellness score (0-100) per category based on:
 * - Recent log values (last 7 days)
 * - Logging consistency
 * - Related goal progress
 * - Streaks
 */
export function useCategoryScore({ wellnessLogs, goals, peptideLogs }) {
  return useMemo(() => {
    const recent = wellnessLogs.slice(0, 14);
    const last7Days = Array.from({ length: 7 }, (_, i) => format(subDays(new Date(), i), 'yyyy-MM-dd'));
    const loggedDays = new Set(recent.map(l => l.date));
    const consistency = last7Days.filter(d => loggedDays.has(d)).length / 7;

    // Peptide log streak (for recovery/performance)
    let peptideStreak = 0;
    for (let i = 0; i < 14; i++) {
      const d = format(subDays(new Date(), i), 'yyyy-MM-dd');
      if (peptideLogs.some(l => l.date === d)) peptideStreak++;
      else break;
    }

    const avg = (key) => {
      const vals = recent.map(l => l[key]).filter(v => v != null);
      return vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : 5;
    };

    const goalScore = (types) => {
      const related = goals.filter(g => g.status === 'active' && types.includes(g.goal_type));
      if (!related.length) return 50;
      const progPcts = related.map(g => Math.min((g.current_value || 0) / Math.max(g.target_value, 1), 1) * 100);
      return progPcts.reduce((a, b) => a + b, 0) / progPcts.length;
    };

    const score = (logVal, goalTypes, extra = 0) => {
      const logScore = ((logVal - 1) / 9) * 100;
      const gScore = goalScore(goalTypes);
      const consistencyScore = consistency * 100;
      return Math.round((logScore * 0.45) + (gScore * 0.25) + (consistencyScore * 0.2) + (extra * 0.1));
    };

    return {
      sleep: score(avg('sleep_quality'), ['sleep']),
      recovery: score(avg('recovery'), ['recovery', 'cycle_completion'], peptideStreak * 6),
      mood: score(avg('mood'), ['mood']),
      energy: score(avg('energy_level'), ['energy', 'performance']),
      performance: score(avg('focus'), ['performance', 'focus'], peptideStreak * 5),
    };
  }, [wellnessLogs, goals, peptideLogs]);
}