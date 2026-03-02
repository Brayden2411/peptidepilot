import { useMemo } from 'react';
import { format, subDays } from 'date-fns';

function getDayKey(d) { return d ? d.substring(0, 10) : null; }

function avg(arr) {
  const v = arr.filter(x => x != null && !isNaN(x) && x > 0);
  return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null;
}

function todayVal(wellnessLogs, field) {
  const today = format(new Date(), 'yyyy-MM-dd');
  const log = wellnessLogs.find(l => getDayKey(l.date) === today);
  return log ? log[field] ?? null : null;
}

function last7Logs(wellnessLogs) {
  const keys = Array.from({ length: 7 }, (_, i) => format(subDays(new Date(), i), 'yyyy-MM-dd'));
  return wellnessLogs.filter(l => keys.includes(getDayKey(l.date)));
}

function last7PeptideLogs(peptideLogs) {
  const keys = Array.from({ length: 7 }, (_, i) => format(subDays(new Date(), i), 'yyyy-MM-dd'));
  return peptideLogs.filter(l => l.status === 'logged' && keys.includes(getDayKey(l.date)));
}

/**
 * Computes the four pillar scores + overall daily wellness score.
 * All data is read from existing logs — no placeholders.
 */
export function useWellnessDashboard({ wellnessLogs = [], peptideLogs = [] }) {
  return useMemo(() => {
    const today = format(new Date(), 'yyyy-MM-dd');
    const todayLog = wellnessLogs.find(l => getDayKey(l.date) === today);
    const recent = last7Logs(wellnessLogs);
    const recentPeptides = last7PeptideLogs(peptideLogs);

    const todayPeptides = peptideLogs.filter(
      l => l.status === 'logged' && getDayKey(l.date) === today
    );

    // ── Pillar raw values (today's log) ──────────────────────────────────────
    const recoveryVal  = todayLog?.recovery ?? null;
    const energyVal    = todayLog?.energy_level ?? null;
    const sleepVal     = todayLog?.sleep_quality ?? null;    // used for metabolism proxy
    const moodVal      = todayLog?.mood ?? null;

    // ── Pillar scores (0-100) ─────────────────────────────────────────────────
    // Recovery: recovery + sleep_quality averaged
    const recoveryScore = (recoveryVal != null && sleepVal != null)
      ? Math.round(((recoveryVal + sleepVal) / 2) / 10 * 100)
      : recoveryVal != null ? Math.round(recoveryVal / 10 * 100)
      : null;

    // Energy: energy_level
    const energyScore = energyVal != null ? Math.round(energyVal / 10 * 100) : null;

    // Metabolism: sleep_hours consistency + energy proxy
    const sleepHoursVal = todayLog?.sleep_hours ?? null;
    const sleepHoursScore = sleepHoursVal != null
      ? Math.round(Math.min(sleepHoursVal / 9, 1) * 100)
      : null;
    const metabolismScore = (sleepHoursScore != null && energyVal != null)
      ? Math.round((sleepHoursScore + energyVal / 10 * 100) / 2)
      : sleepHoursScore ?? (energyVal != null ? Math.round(energyVal / 10 * 100) : null);

    // Mood/Stress: mood + focus averaged
    const focusVal = todayLog?.focus ?? null;
    const moodScore = (moodVal != null && focusVal != null)
      ? Math.round(((moodVal + focusVal) / 2) / 10 * 100)
      : moodVal != null ? Math.round(moodVal / 10 * 100)
      : null;

    // ── Overall daily score ───────────────────────────────────────────────────
    const pillars = [recoveryScore, energyScore, metabolismScore, moodScore].filter(v => v != null);
    const overallScore = pillars.length > 0 ? Math.round(pillars.reduce((a, b) => a + b, 0) / pillars.length) : null;

    // ── What's helping / hurting (today) ─────────────────────────────────────
    const helping = [];
    const hurting = [];

    if (todayPeptides.length > 0) helping.push(`${todayPeptides.length} peptide dose${todayPeptides.length > 1 ? 's' : ''} logged today`);
    if (recoveryVal != null && recoveryVal >= 7) helping.push('Strong recovery score');
    if (sleepVal != null && sleepVal >= 7) helping.push('Good sleep quality logged');
    if (sleepHoursVal != null && sleepHoursVal >= 7) helping.push('Adequate sleep duration');
    if (energyVal != null && energyVal >= 7) helping.push('High energy level');
    if (moodVal != null && moodVal >= 7) helping.push('Positive mood');
    if (focusVal != null && focusVal >= 7) helping.push('Sharp focus today');

    if (recoveryVal != null && recoveryVal < 5) hurting.push('Low recovery — consider rest');
    if (sleepVal != null && sleepVal < 5) hurting.push('Poor sleep quality');
    if (sleepHoursVal != null && sleepHoursVal < 6) hurting.push('Sleep under 6 hours');
    if (energyVal != null && energyVal < 5) hurting.push('Low energy level');
    if (moodVal != null && moodVal < 5) hurting.push('Low mood/stress elevated');
    if (!todayLog) hurting.push('No wellness check-in yet today');
    if (todayPeptides.length === 0) hurting.push('No peptide dose logged today');

    // ── Premium insight ───────────────────────────────────────────────────────
    const avgRecent7 = avg(recent.map(l => l.recovery));
    const avgEnergy7 = avg(recent.map(l => l.energy_level));
    const peptideDays = new Set(recentPeptides.map(l => getDayKey(l.date))).size;

    let premiumInsight = null;
    if (avgRecent7 != null && avgEnergy7 != null) {
      if (avgRecent7 >= 7 && avgEnergy7 >= 7) {
        premiumInsight = `Your 7-day recovery avg is ${avgRecent7.toFixed(1)}/10 with ${avgEnergy7.toFixed(1)}/10 energy — you're in an optimal performance window. Maintain current dosing.`;
      } else if (avgRecent7 < 5) {
        premiumInsight = `Recovery has averaged ${avgRecent7.toFixed(1)}/10 over 7 days. Consider adding a rest day or adjusting your cycle frequency.`;
      } else if (peptideDays < 4) {
        premiumInsight = `Peptide adherence is ${peptideDays}/7 days this week. Consistency above 5 days strongly correlates with improved recovery scores.`;
      } else {
        premiumInsight = `7-day consistency: ${peptideDays}/7 peptide days. Your energy trend is ${avgEnergy7 != null ? avgEnergy7.toFixed(1) : '—'}/10 — keep your current routine.`;
      }
    } else {
      premiumInsight = `Log at least 3 days of wellness data to unlock personalized performance insights.`;
    }

    // ── Weekly summary ────────────────────────────────────────────────────────
    const weeklyDaysLogged = new Set(recent.map(l => getDayKey(l.date))).size;
    const weeklyAvgRecovery = avg(recent.map(l => l.recovery));
    const weeklyAvgEnergy   = avg(recent.map(l => l.energy_level));
    const weeklyAvgSleep    = avg(recent.map(l => l.sleep_quality));
    const weeklyAvgMood     = avg(recent.map(l => l.mood));
    const weeklyPeptideDays = peptideDays;

    return {
      // Scores
      overallScore,
      pillars: {
        recovery:   { score: recoveryScore,  raw: recoveryVal,  label: 'Recovery',     emoji: '❤️' },
        energy:     { score: energyScore,    raw: energyVal,    label: 'Energy',       emoji: '⚡' },
        metabolism: { score: metabolismScore,raw: sleepHoursVal,label: 'Metabolism',   emoji: '🔥' },
        mood:       { score: moodScore,      raw: moodVal,      label: 'Mood / Stress',emoji: '🧠' },
      },
      helping,
      hurting,
      premiumInsight,
      loggedToday: !!todayLog,
      todayLog,
      weekly: {
        daysLogged: weeklyDaysLogged,
        avgRecovery: weeklyAvgRecovery,
        avgEnergy:   weeklyAvgEnergy,
        avgSleep:    weeklyAvgSleep,
        avgMood:     weeklyAvgMood,
        peptideDays: weeklyPeptideDays,
      }
    };
  }, [wellnessLogs, peptideLogs]);
}