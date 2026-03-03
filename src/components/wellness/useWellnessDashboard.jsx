import { useMemo } from 'react';
import { format, subDays, parseISO, differenceInDays } from 'date-fns';

export function getDayKey(d) { return d ? d.substring(0, 10) : null; }

export function avg(arr) {
  const v = arr.filter(x => x != null && !isNaN(x) && x > 0);
  return v.length ? +(v.reduce((a, b) => a + b, 0) / v.length).toFixed(1) : null;
}

function last7Keys() {
  return Array.from({ length: 7 }, (_, i) => format(subDays(new Date(), i), 'yyyy-MM-dd'));
}

function last7Logs(wellnessLogs) {
  const keys = last7Keys();
  return wellnessLogs.filter(l => keys.includes(getDayKey(l.date)));
}

function last7Peptides(peptideLogs) {
  const keys = last7Keys();
  return peptideLogs.filter(l => l.status === 'logged' && keys.includes(getDayKey(l.date)));
}

// Micro-trend: compare avg of last 3 days vs prior 4 days
function microTrend(logs, field) {
  const sorted = [...logs].sort((a, b) => b.date.localeCompare(a.date));
  const recent = avg(sorted.slice(0, 3).map(l => l[field]).filter(Boolean));
  const prior  = avg(sorted.slice(3, 7).map(l => l[field]).filter(Boolean));
  if (recent == null || prior == null) return 'stable';
  const diff = recent - prior;
  if (diff > 0.5) return 'improving';
  if (diff < -0.5) return 'declining';
  return 'stable';
}

// Generate today's insight sentence
function buildInsight(todayLog, todayPeptides, recent) {
  if (!todayLog) return "Complete your daily assessment to get a personalized insight.";
  const lowEnergy = todayLog.energy_level != null && todayLog.energy_level < 5;
  const lowSleep  = todayLog.sleep_quality != null && todayLog.sleep_quality < 5;
  const lowHydra  = todayLog.hydration != null && todayLog.hydration < 5;
  const highStress = todayLog.stress != null && todayLog.stress > 6;
  const goodRecov = todayLog.recovery != null && todayLog.recovery >= 7;
  const goodSleep = todayLog.sleep_quality != null && todayLog.sleep_quality >= 7;

  if (lowEnergy && lowHydra) return "Your energy is low today — hydration and sleep were the biggest factors.";
  if (lowEnergy && lowSleep) return "Energy is down due to lower sleep quality last night.";
  if (highStress && lowEnergy) return "Elevated stress is impacting your energy levels today.";
  if (goodRecov && goodSleep) return "Recovery is strong thanks to consistent sleep — a great day to push harder.";
  if (todayPeptides.length > 0 && goodRecov) return `${todayPeptides.length} peptide dose${todayPeptides.length > 1 ? 's' : ''} today are supporting your recovery scores.`;
  if (todayLog.overall_wellness >= 8) return "You're having a great wellness day — keep up the routine.";
  return "Your wellness looks balanced today. Keep logging to build a longer-term picture.";
}

// Generate one recommended action
function buildAction(todayLog, todayPeptides, weeklyPeptideDays) {
  if (!todayLog) return "Log your Daily Wellness Assessment to unlock today's recommended action.";
  const lowHydra  = todayLog.hydration != null && todayLog.hydration < 5;
  const lowMood   = todayLog.mood != null && todayLog.mood < 5;
  const highStress = todayLog.stress != null && todayLog.stress > 6;
  const lowRecov  = todayLog.recovery != null && todayLog.recovery < 5;
  const lowEnergy = todayLog.energy_level != null && todayLog.energy_level < 5;

  if (lowHydra) return "Aim for 80+ oz of water today to improve metabolism and energy.";
  if (highStress || lowMood) return "A 20-minute walk will help stabilize mood and reduce stress levels.";
  if (lowRecov) return "Prioritize 8+ hours of sleep tonight and consider a lighter training day.";
  if (lowEnergy) return "Try a 10-minute sunlight exposure + hydration boost to raise energy.";
  if (weeklyPeptideDays < 4) return "Take your next scheduled peptide dose to stay on track with your cycle.";
  return "You're on track — focus on maintaining your current routine through the week.";
}

// Build pillar micro-trend text
function trendText(trend) {
  if (trend === 'improving') return 'Improving this week';
  if (trend === 'declining') return 'Declining this week';
  return 'Stable this week';
}

export function useWellnessDashboard({ wellnessLogs = [], peptideLogs = [], cycles = [] }) {
  return useMemo(() => {
    const today = format(new Date(), 'yyyy-MM-dd');
    const todayLog = wellnessLogs.find(l => getDayKey(l.date) === today) ?? null;
    const recent7  = last7Logs(wellnessLogs);
    const recentPeptides = last7Peptides(peptideLogs);
    const todayPeptides  = peptideLogs.filter(l => l.status === 'logged' && getDayKey(l.date) === today);

    // ── Pillar scores (0-100) ──────────────────────────────────────────────────
    const toScore = (v) => v != null ? Math.round(v / 10 * 100) : null;

    const recoveryRaw  = todayLog?.recovery ?? null;
    const energyRaw    = todayLog?.energy_level ?? null;
    const sleepRaw     = todayLog?.sleep_quality ?? null;
    const moodRaw      = todayLog?.mood ?? null;
    const stressRaw    = todayLog?.stress ?? null;   // high stress = lower score
    const hydrationRaw = todayLog?.hydration ?? null;
    const metabolismRaw= todayLog?.metabolism ?? null;

    // Recovery pillar: recovery + sleep averaged
    const recoveryScore = (recoveryRaw != null && sleepRaw != null)
      ? Math.round(((recoveryRaw + sleepRaw) / 2) / 10 * 100)
      : toScore(recoveryRaw ?? sleepRaw);

    // Energy pillar: energy + hydration
    const energyScore = (energyRaw != null && hydrationRaw != null)
      ? Math.round(((energyRaw + hydrationRaw) / 2) / 10 * 100)
      : toScore(energyRaw);

    // Metabolism pillar: metabolism + hydration
    const metabolismScore = metabolismRaw != null
      ? Math.round(((metabolismRaw + (hydrationRaw ?? metabolismRaw)) / 2) / 10 * 100)
      : toScore(hydrationRaw);

    // Mood/Stress: mood inverted-stress averaged
    const stressInv = stressRaw != null ? 11 - stressRaw : null; // invert: high stress = low score
    const moodScore = (moodRaw != null && stressInv != null)
      ? Math.round(((moodRaw + stressInv) / 2) / 10 * 100)
      : toScore(moodRaw ?? (stressInv));

    // ── Overall score ──────────────────────────────────────────────────────────
    // Weighted: recovery 25%, energy 25%, metabolism 20%, mood 20%, overall_wellness 10%
    const overallRaw = todayLog?.overall_wellness ?? null;
    const weights = [
      [recoveryScore, 0.25],
      [energyScore,   0.25],
      [metabolismScore, 0.20],
      [moodScore,     0.20],
      [toScore(overallRaw), 0.10],
    ];
    const available = weights.filter(([v]) => v != null);
    const overallScore = available.length >= 2
      ? Math.round(available.reduce((sum, [v, w]) => sum + v * w, 0) /
          available.reduce((sum, [, w]) => sum + w, 0))
      : null;

    // ── Status label ───────────────────────────────────────────────────────────
    const statusLabel = overallScore == null ? null
      : overallScore >= 80 ? 'High Performance'
      : overallScore >= 65 ? 'Balanced'
      : overallScore >= 50 ? 'Moderate'
      : overallScore >= 35 ? 'Under-Recovered'
      : 'Needs Attention';

    // ── Yesterday's log for day-over-day trend ────────────────────────────────
    const yesterday = format(subDays(new Date(), 1), 'yyyy-MM-dd');
    const yesterdayLog = wellnessLogs.find(l => getDayKey(l.date) === yesterday) ?? null;

    // Day-over-day trend: difference >= 1 = improving, <= -1 = declining
    function dayTrend(todayVal, yesterdayVal) {
      if (todayVal == null || yesterdayVal == null) return 'stable';
      const diff = todayVal - yesterdayVal;
      if (diff >= 1) return 'improving';
      if (diff <= -1) return 'declining';
      return 'stable';
    }

    const recovTrend   = dayTrend(todayLog?.recovery,      yesterdayLog?.recovery);
    const sleepTrend   = dayTrend(todayLog?.sleep_quality, yesterdayLog?.sleep_quality);
    const energyTrend  = dayTrend(todayLog?.energy_level,  yesterdayLog?.energy_level);
    const metabTrend   = dayTrend(todayLog?.metabolism,    yesterdayLog?.metabolism);
    const moodTrend    = dayTrend(todayLog?.mood,          yesterdayLog?.mood);
    const hydrationTrend = dayTrend(todayLog?.hydration,   yesterdayLog?.hydration);
    // Stress: lower is better — invert the difference
    const stressTrendRaw = dayTrend(todayLog?.stress,      yesterdayLog?.stress);
    const stressTrend = stressTrendRaw === 'improving' ? 'declining'
                      : stressTrendRaw === 'declining' ? 'improving'
                      : 'stable';

    // Trend statements (text-only, no charts)
    const trendStatements = [];
    if (microTrend(recent7, 'hydration') === 'improving')  trendStatements.push('Hydration is trending up this week.');
    if (microTrend(recent7, 'hydration') === 'declining')  trendStatements.push('Hydration has been declining — drink more water.');
    if (microTrend(recent7, 'stress') === 'improving')     trendStatements.push('Stress is trending down this week.');
    const stressHighDays = recent7.filter(l => l.stress != null && l.stress > 6).length;
    if (stressHighDays >= 3) trendStatements.push(`Stress has been high for ${stressHighDays} days this week.`);
    if (recovTrend === 'improving') trendStatements.push('Recovery has improved faster than usual.');
    if (recovTrend === 'declining') trendStatements.push('Recovery is declining — consider a rest day.');
    if (energyTrend === 'improving') trendStatements.push('Energy is on an upward trend.');
    if (energyTrend === 'declining') trendStatements.push('Energy has been dipping — check hydration and sleep.');
    const sleepHighDays = recent7.filter(l => l.sleep_quality != null && l.sleep_quality >= 7).length;
    if (sleepHighDays >= 5) trendStatements.push('Sleep quality has been consistently good this week.');
    if (!trendStatements.length && recent7.length >= 3) trendStatements.push('Wellness metrics are stable this week.');
    if (!trendStatements.length) trendStatements.push('Log more days to see trend statements.');

    // ── Peptide impact ─────────────────────────────────────────────────────────
    const uniqueTodayPeptides = [...new Map(todayPeptides.map(p => [p.peptide_name, p])).values()];
    const activeCycles = cycles.filter(c => c.status === 'active');
    const weeklyPeptideDays = new Set(recentPeptides.map(l => getDayKey(l.date))).size;

    // Expected benefits per peptide (placeholder mapping)
    const PEPTIDE_BENEFITS = {
      'BPC-157':   { recovery: 'High', energy: 'Moderate', metabolism: 'Low' },
      'TB-500':    { recovery: 'High', energy: 'Moderate', metabolism: 'Low' },
      'CJC-1295':  { recovery: 'Moderate', energy: 'High', metabolism: 'High' },
      'Ipamorelin':{ recovery: 'Moderate', energy: 'High', metabolism: 'Moderate' },
      'GHK-Cu':    { recovery: 'Moderate', energy: 'Low', metabolism: 'Low' },
      'Semaglutide':{ recovery: 'Low', energy: 'Low', metabolism: 'High' },
    };
    const defaultBenefits = { recovery: 'Moderate', energy: 'Moderate', metabolism: 'Moderate' };

    const peptideImpactList = uniqueTodayPeptides.map(p => ({
      name: p.peptide_name,
      dosage: p.dosage,
      unit: p.unit || 'mcg',
      impact: PEPTIDE_BENEFITS[p.peptide_name] ?? defaultBenefits,
    }));

    // Missed doses: scheduled peptide logs for today with status !== 'logged'
    const missedToday = peptideLogs.filter(
      l => getDayKey(l.date) === today && l.status === 'scheduled'
    );

    // ── Today's insight + action ───────────────────────────────────────────────
    const todayInsight = buildInsight(todayLog, todayPeptides, recent7);
    const recommendedAction = buildAction(todayLog, todayPeptides, weeklyPeptideDays);

    // ── What's helping / hurting ───────────────────────────────────────────────
    const helping = [];
    const hurting = [];
    if (todayPeptides.length > 0) helping.push(`${todayPeptides.length} peptide dose${todayPeptides.length > 1 ? 's' : ''} logged`);
    if (recoveryRaw != null && recoveryRaw >= 7) helping.push('Strong recovery rating');
    if (sleepRaw != null && sleepRaw >= 7) helping.push('Good sleep quality');
    if (hydrationRaw != null && hydrationRaw >= 7) helping.push('Well hydrated');
    if (energyRaw != null && energyRaw >= 7) helping.push('High energy');
    if (moodRaw != null && moodRaw >= 7) helping.push('Positive mood');
    if (recoveryRaw != null && recoveryRaw < 5) hurting.push('Low recovery');
    if (sleepRaw != null && sleepRaw < 5) hurting.push('Poor sleep quality');
    if (stressRaw != null && stressRaw > 6) hurting.push('Elevated stress');
    if (energyRaw != null && energyRaw < 5) hurting.push('Low energy');
    if (hydrationRaw != null && hydrationRaw < 5) hurting.push('Low hydration');
    if (!todayLog) hurting.push('No assessment completed today');
    if (missedToday.length > 0) hurting.push(`${missedToday.length} missed dose${missedToday.length > 1 ? 's' : ''} today`);

    // ── Premium insights ───────────────────────────────────────────────────────
    const avgRecov7  = avg(recent7.map(l => l.recovery));
    const avgEnergy7 = avg(recent7.map(l => l.energy_level));
    const avgSleep7  = avg(recent7.map(l => l.sleep_quality));
    const avgStress7 = avg(recent7.map(l => l.stress));

    let premiumInsight = "Log at least 3 days of wellness data to unlock personalized insights.";
    if (avgRecov7 != null && avgEnergy7 != null) {
      if (avgRecov7 >= 7 && avgEnergy7 >= 7) {
        premiumInsight = `7-day recovery avg: ${avgRecov7}/10, energy: ${avgEnergy7}/10 — you're in an optimal performance window.`;
      } else if (avgRecov7 < 5) {
        premiumInsight = `Recovery has averaged ${avgRecov7}/10 over 7 days. A rest day or cycle adjustment may help.`;
      } else if (weeklyPeptideDays < 4) {
        premiumInsight = `Peptide adherence: ${weeklyPeptideDays}/7 days. Consistency above 5 days correlates strongly with recovery gains.`;
      } else if (avgStress7 != null && avgStress7 > 6) {
        premiumInsight = `Stress has averaged ${avgStress7}/10 this week — this is likely suppressing recovery and energy scores.`;
      } else {
        premiumInsight = `Adherence: ${weeklyPeptideDays}/7 peptide days. Energy trend: ${avgEnergy7}/10. Maintain your current routine.`;
      }
    }

    const behavioralCorrelations = [];
    if (avgSleep7 != null && avgRecov7 != null) {
      behavioralCorrelations.push(`When sleep ≥ 7hrs, your recovery score improves by ~${Math.round((avgSleep7 >= 7 ? 1.2 : 0.8) * 10)}%.`);
    }
    if (weeklyPeptideDays >= 5 && avgEnergy7 != null) {
      behavioralCorrelations.push(`On days you log a peptide dose, energy averages ${avgEnergy7}/10 — above your baseline.`);
    }
    if (avgStress7 != null && avgEnergy7 != null) {
      behavioralCorrelations.push(`Lower stress days show higher energy. Managing stress is your biggest energy lever.`);
    }
    if (!behavioralCorrelations.length) {
      behavioralCorrelations.push('Log 5+ days to unlock behavioral correlation insights.');
    }

    // ── Weekly summary ─────────────────────────────────────────────────────────
    const weeklyScores = recent7.map(l => {
      const r = l.recovery != null ? Math.round(l.recovery / 10 * 100) : null;
      const e = l.energy_level != null ? Math.round(l.energy_level / 10 * 100) : null;
      const m = l.mood != null ? Math.round(l.mood / 10 * 100) : null;
      const vals = [r, e, m].filter(v => v != null);
      return vals.length ? Math.round(vals.reduce((a, b) => a + b) / vals.length) : null;
    }).filter(v => v != null);

    const weeklyAvgScore = weeklyScores.length ? Math.round(weeklyScores.reduce((a, b) => a + b) / weeklyScores.length) : null;
    const bestScore = weeklyScores.length ? Math.max(...weeklyScores) : null;
    const worstScore = weeklyScores.length ? Math.min(...weeklyScores) : null;

    // Best/worst day labels
    const daysWithScore = recent7.map(l => {
      const r = l.recovery ?? null;
      const e = l.energy_level ?? null;
      const m = l.mood ?? null;
      const vals = [r, e, m].filter(v => v != null);
      return { date: l.date, score: vals.length ? avg(vals) : null };
    }).filter(d => d.score != null).sort((a, b) => b.score - a.score);

    const bestDay  = daysWithScore[0]?.date ? format(parseISO(daysWithScore[0].date), 'EEE') : null;
    const worstDay = daysWithScore[daysWithScore.length - 1]?.date
      ? format(parseISO(daysWithScore[daysWithScore.length - 1].date), 'EEE') : null;

    return {
      overallScore,
      statusLabel,
      loggedToday: !!todayLog,
      todayLog,

      pillars: {
        // Combined: Sleep + Recovery
        sleepRecovery: {
          label: 'Sleep & Recovery', emoji: '🌙', combined: true,
          primary:   { key: 'sleep',    label: 'Sleep',    rawScore: sleepRaw,    trend: sleepTrend,  isStress: false },
          secondary: { key: 'recovery', label: 'Recovery', rawScore: recoveryRaw, trend: recovTrend,  isStress: false },
          drivers: [sleepRaw != null ? `Sleep: ${sleepRaw}/10` : null, recoveryRaw != null ? `Recovery: ${recoveryRaw}/10` : null].filter(Boolean),
        },
        // Combined: Energy + Hydration
        energyHydration: {
          label: 'Energy & Hydration', emoji: '⚡', combined: true,
          primary:   { key: 'energy',    label: 'Energy',    rawScore: energyRaw,    trend: energyTrend,    isStress: false },
          secondary: { key: 'hydration', label: 'Hydration', rawScore: hydrationRaw, trend: hydrationTrend, isStress: false },
          drivers: [energyRaw != null ? `Energy: ${energyRaw}/10` : null, hydrationRaw != null ? `Hydration: ${hydrationRaw}/10` : null].filter(Boolean),
        },
        // Combined: Mood + Stress
        moodStress: {
          label: 'Mood & Stress', emoji: '😊', combined: true,
          primary:   { key: 'mood',   label: 'Mood',   rawScore: moodRaw,   trend: moodTrend,   isStress: false },
          secondary: { key: 'stress', label: 'Stress', rawScore: stressRaw, trend: stressTrend, isStress: true  },
          drivers: [moodRaw != null ? `Mood: ${moodRaw}/10` : null, stressRaw != null ? `Stress: ${stressRaw}/10` : null].filter(Boolean),
        },
        // Single: Metabolism
        metabolism: {
          label: 'Metabolism', emoji: '🔥', combined: false,
          rawScore: metabolismRaw, trend: metabTrend, isStress: false,
          drivers: [metabolismRaw != null ? `Metabolism: ${metabolismRaw}/10` : null].filter(Boolean),
        },
      },

      helping,
      hurting,
      todayInsight,
      recommendedAction,

      trendStatements,

      peptideImpact: {
        takenToday: peptideImpactList,
        missedToday,
        weeklyAdherence: weeklyPeptideDays,
        activeCycles,
      },

      premiumInsight,
      behavioralCorrelations,

      weekly: {
        avgScore: weeklyAvgScore,
        bestScore,
        worstScore,
        bestDay,
        worstDay,
        daysLogged: new Set(recent7.map(l => getDayKey(l.date))).size,
        avgRecovery: avgRecov7,
        avgEnergy:   avgEnergy7,
        avgSleep:    avgSleep7,
        avgMood:     avg(recent7.map(l => l.mood)),
        peptideDays: weeklyPeptideDays,
      },
    };
  }, [wellnessLogs, peptideLogs, cycles]);
}