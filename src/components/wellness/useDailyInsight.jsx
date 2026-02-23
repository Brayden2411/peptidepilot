import { useMemo } from 'react';
import { subDays, format, parseISO, differenceInDays } from 'date-fns';

const FIELD_MAP = {
  sleep: 'sleep_quality',
  recovery: 'recovery',
  mood: 'mood',
  energy: 'energy_level',
  performance: 'focus',
};

function getDayKey(d) { return d ? d.substring(0, 10) : null; }
function avg(arr) {
  const v = arr.filter(x => x != null && !isNaN(x));
  return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null;
}

/** Returns today's raw score for the field (1-10), or null */
function todayRaw(wellnessLogs, field) {
  const today = format(new Date(), 'yyyy-MM-dd');
  const log = wellnessLogs.find(l => getDayKey(l.date) === today);
  return log ? log[field] : null;
}

/** Consistency: how many of the last 7 days has the user logged? */
function getConsistency(wellnessLogs) {
  const days = new Set(wellnessLogs.map(l => getDayKey(l.date)));
  let count = 0;
  for (let i = 0; i < 7; i++) {
    if (days.has(format(subDays(new Date(), i), 'yyyy-MM-dd'))) count++;
  }
  return count;
}

/** Streak: consecutive days with a log */
function getStreak(wellnessLogs, field) {
  let streak = 0;
  for (let i = 0; i < 30; i++) {
    const key = format(subDays(new Date(), i), 'yyyy-MM-dd');
    if (wellnessLogs.some(l => getDayKey(l.date) === key && (field ? l[field] != null : true))) streak++;
    else break;
  }
  return streak;
}

/** Week-over-week change for a field */
function weekChange(wellnessLogs, field) {
  const thisWeek = wellnessLogs.filter(l => differenceInDays(new Date(), parseISO(l.date)) < 7);
  const lastWeek = wellnessLogs.filter(l => {
    const d = differenceInDays(new Date(), parseISO(l.date));
    return d >= 7 && d < 14;
  });
  const cur = avg(thisWeek.map(l => l[field]).filter(Boolean));
  const prev = avg(lastWeek.map(l => l[field]).filter(Boolean));
  return cur != null && prev != null ? +(cur - prev).toFixed(1) : null;
}

/** Compute helping / hurting lists */
function computeDrivers(category, wellnessLogs, peptideLogs, cycles, goals, consistency, streak, wkChange) {
  const helping = [];
  const hurting = [];

  if (consistency >= 5) helping.push(`${consistency}/7 days logged this week`);
  else if (consistency <= 2) hurting.push(`Only ${consistency} log${consistency !== 1 ? 's' : ''} this week — more tracking helps`);

  if (streak >= 3) helping.push(`${streak}-day logging streak`);

  if (wkChange != null && wkChange > 0.5) helping.push(`Score up ${wkChange > 0 ? '+' : ''}${wkChange} pts vs last week`);
  if (wkChange != null && wkChange < -0.5) hurting.push(`Score dipped ${wkChange} pts vs last week`);

  const activeCycles = (cycles || []).filter(c => c.status === 'active');
  if (activeCycles.length > 0) helping.push('Active peptide cycle in progress');

  const GOAL_TYPES = {
    sleep: ['sleep'],
    recovery: ['recovery', 'cycle_completion'],
    mood: ['mood'],
    energy: ['energy', 'performance'],
    performance: ['performance', 'focus'],
  };
  const relGoals = (goals || []).filter(g => GOAL_TYPES[category]?.includes(g.goal_type) && g.status === 'active');
  if (relGoals.length > 0) helping.push(`${relGoals.length} active goal${relGoals.length > 1 ? 's' : ''} linked`);

  const todayPeptides = peptideLogs.filter(l => getDayKey(l.date) === format(new Date(), 'yyyy-MM-dd'));
  if (todayPeptides.length > 0) helping.push(`${todayPeptides.length} peptide dose${todayPeptides.length > 1 ? 's' : ''} logged today`);

  return { helping, hurting, relGoals };
}

/** Generate the main daily insight sentence */
function buildDailyInsightText(category, rawScore, consistency, streak, wkChange, activeCycle) {
  const label = category.charAt(0).toUpperCase() + category.slice(1);
  if (rawScore == null) return null;

  const strong = rawScore >= 7;
  const word = strong ? 'strong' : 'dipped';
  const verb = strong ? 'because' : 'due to';

  const reasons = [];
  if (strong) {
    if (streak >= 3) reasons.push(`a ${streak}-day logging streak`);
    if (consistency >= 5) reasons.push('consistent daily tracking');
    if (activeCycle) reasons.push('active cycle adherence');
    if (wkChange != null && wkChange > 0) reasons.push('an upward trend this week');
    if (!reasons.length) reasons.push('consistent habits');
  } else {
    if (consistency <= 2) reasons.push('infrequent logging');
    if (wkChange != null && wkChange < -0.5) reasons.push('a recent dip in scores');
    if (!activeCycle && streak < 2) reasons.push('inconsistent routine');
    if (!reasons.length) reasons.push('a lower-rated day');
  }

  return `Your ${label} was ${word} today ${verb} ${reasons.join(' and ')}.`;
}

/** Next step recommendation */
function buildNextStep(category, rawScore, consistency, streak, activeCycle) {
  const label = category.charAt(0).toUpperCase() + category.slice(1);
  if (rawScore == null) return `Log your ${label} today to get a personalized next step.`;

  if (rawScore >= 8 && streak >= 3) return `Keep it up — your ${label} routine is working well. Stay consistent tomorrow.`;
  if (rawScore < 5 && consistency < 3) return `Try logging every day this week to build momentum for ${label}.`;
  if (!activeCycle) return `Consider starting a peptide cycle to support your ${label} goals.`;
  return `To improve ${label} tomorrow, stay consistent with your routine.`;
}

/**
 * Master daily insight hook.
 * Returns all data needed to render a WellnessCategoryCard.
 */
export function useDailyInsight({ category, wellnessLogs = [], peptideLogs = [], cycles = [], goals = [] }) {
  return useMemo(() => {
    const field = FIELD_MAP[category];
    const raw = todayRaw(wellnessLogs, field);
    const consistency = getConsistency(wellnessLogs);
    const streak = getStreak(wellnessLogs);
    const wkChange = weekChange(wellnessLogs, field);
    const activeCycles = (cycles || []).filter(c => c.status === 'active');
    const hasActiveCycle = activeCycles.length > 0;

    const { helping, hurting, relGoals } = computeDrivers(
      category, wellnessLogs, peptideLogs, cycles, goals,
      consistency, streak, wkChange
    );

    const dailyInsightText = buildDailyInsightText(category, raw, consistency, streak, wkChange, hasActiveCycle);
    const nextStep = buildNextStep(category, raw, consistency, streak, hasActiveCycle);

    // Momentum
    let momentumScore = 0;
    if (wkChange != null) momentumScore += wkChange * 10;
    momentumScore += consistency * 3;
    momentumScore += streak * 2;
    if (hasActiveCycle) momentumScore += 10;
    let momentum = 'neutral';
    if (momentumScore > 15) momentum = 'positive';
    else if (momentumScore < -5) momentum = 'negative';

    // Forecast
    let forecast = 'stable';
    let forecastText = 'Stable trajectory based on recent patterns.';
    if (streak >= 4 && (wkChange == null || wkChange >= 0)) {
      forecast = 'improving';
      forecastText = `With your ${streak}-day streak, your ${category} score is trending upward.`;
    } else if (consistency <= 2 || (wkChange != null && wkChange < -1)) {
      forecast = 'at_risk';
      forecastText = `Low logging frequency and recent dips suggest this score may slip without attention.`;
    } else if (hasActiveCycle && streak >= 2) {
      forecast = 'improving';
      forecastText = `Active cycle adherence and consistent logging point to continued improvement.`;
    }

    const LIBRARY_CAT = { sleep: 'sleep', recovery: 'recovery', mood: 'cognition', energy: 'metabolism', performance: 'performance' };

    return {
      raw,           // today's 1-10 value
      consistency,
      streak,
      wkChange,
      momentum,
      forecast,
      forecastText,
      helping,
      hurting,
      relGoals,
      dailyInsightText,   // "Your Sleep was strong today because..."
      nextStep,            // premium-only recommendation
      libraryCategory: LIBRARY_CAT[category],
    };
  }, [category, wellnessLogs, peptideLogs, cycles, goals]);
}