import { useMemo } from 'react';
import { subDays, format, parseISO, differenceInDays } from 'date-fns';

const FIELD_MAP = {
  sleep: 'sleep_quality',
  recovery: 'recovery',
  mood: 'mood',
  energy: 'energy_level',
  performance: 'focus'
};

const PEPTIDE_CATEGORY_MAP = {
  sleep: 'sleep',
  recovery: 'recovery',
  energy: 'metabolism',
  mood: 'cognition',
  performance: 'performance'
};

function avg(arr) {
  const vals = arr.filter(v => v != null && !isNaN(v));
  return vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : null;
}

function getDayKey(dateStr) {
  return dateStr ? dateStr.substring(0, 10) : null;
}

export function useCategoryIntelligence({ category, wellnessLogs, peptideLogs, cycles, goals }) {
  return useMemo(() => {
    const field = FIELD_MAP[category];
    const today = new Date();

    // Sort logs newest first
    const sorted = [...wellnessLogs].sort((a, b) => b.date.localeCompare(a.date));
    const thisWeek = sorted.filter(l => {
      const d = parseISO(l.date);
      return differenceInDays(today, d) < 7;
    });
    const lastWeek = sorted.filter(l => {
      const d = parseISO(l.date);
      const diff = differenceInDays(today, d);
      return diff >= 7 && diff < 14;
    });

    const thisVals = thisWeek.map(l => l[field]).filter(v => v != null);
    const lastVals = lastWeek.map(l => l[field]).filter(v => v != null);
    const thisAvg = avg(thisVals);
    const lastAvg = avg(lastVals);
    const weekChange = (thisAvg != null && lastAvg != null) ? +(thisAvg - lastAvg).toFixed(1) : null;

    // --- Consistency ---
    const loggedDaysThis = new Set(thisWeek.map(l => getDayKey(l.date)));
    const consistency = loggedDaysThis.size; // out of 7

    // --- Streak ---
    let streak = 0;
    for (let i = 0; i < 30; i++) {
      const key = format(subDays(today, i), 'yyyy-MM-dd');
      if (sorted.some(l => getDayKey(l.date) === key && l[field] != null)) {
        streak++;
      } else {
        break;
      }
    }

    // --- Cycle adherence ---
    const activeCycles = (cycles || []).filter(c => c.status === 'active');
    const cycleAdherence = activeCycles.length > 0 ? 'active' : 'none';

    // --- Related goals ---
    const GOAL_TYPES = {
      sleep: ['sleep'],
      recovery: ['recovery', 'cycle_completion'],
      mood: ['mood'],
      energy: ['energy', 'performance'],
      performance: ['performance', 'focus']
    };
    const relGoals = goals.filter(g => GOAL_TYPES[category]?.includes(g.goal_type) && g.status === 'active');

    // --- Momentum ---
    let momentumScore = 0;
    if (weekChange != null) momentumScore += weekChange * 10;
    momentumScore += consistency * 3;
    momentumScore += streak * 2;
    if (cycleAdherence === 'active') momentumScore += 10;

    let momentum = 'neutral';
    if (momentumScore > 15) momentum = 'positive';
    else if (momentumScore < -5) momentum = 'negative';

    // --- Drivers ---
    const drivers = [];
    if (consistency >= 5) drivers.push({ type: 'positive', text: `${consistency}/7 days logged — strong consistency` });
    else if (consistency <= 2) drivers.push({ type: 'negative', text: `Only ${consistency} log${consistency !== 1 ? 's' : ''} this week — more tracking helps` });
    if (streak >= 3) drivers.push({ type: 'positive', text: `${streak}-day logging streak` });
    if (weekChange != null && weekChange > 0.5) drivers.push({ type: 'positive', text: `Score improved +${weekChange} pts vs last week` });
    if (weekChange != null && weekChange < -0.5) drivers.push({ type: 'negative', text: `Score dipped ${weekChange} pts vs last week` });
    if (cycleAdherence === 'active') drivers.push({ type: 'positive', text: 'Active peptide cycle in progress' });
    if (relGoals.length > 0) drivers.push({ type: 'positive', text: `${relGoals.length} active goal${relGoals.length > 1 ? 's' : ''} linked` });

    // --- What's helping / hurting ---
    const helping = drivers.filter(d => d.type === 'positive').map(d => d.text);
    const hurting = drivers.filter(d => d.type === 'negative').map(d => d.text);

    // --- Peptide impact ---
    const peptideImpact = [];
    if (peptideLogs.length > 0) {
      // Find days with high category score
      const highDays = sorted.filter(l => l[field] != null && l[field] >= 7).map(l => getDayKey(l.date));
      // Count peptides logged on high days (±1 day)
      const peptideFreq = {};
      peptideLogs.forEach(pl => {
        const plDay = getDayKey(pl.date);
        const isNearHighDay = highDays.some(hd => {
          const diff = Math.abs(differenceInDays(parseISO(plDay), parseISO(hd)));
          return diff <= 1;
        });
        if (isNearHighDay) {
          peptideFreq[pl.peptide_name] = (peptideFreq[pl.peptide_name] || 0) + 1;
        }
      });
      const top = Object.entries(peptideFreq).sort((a, b) => b[1] - a[1]).slice(0, 2);
      top.forEach(([name, count]) => {
        if (count >= 2) {
          peptideImpact.push(`High ${category} days align with consistent ${name} logging`);
        }
      });
    }

    // --- Forecast ---
    let forecast = 'stable';
    let forecastText = 'Stable trajectory based on recent patterns.';
    if (streak >= 4 && (weekChange == null || weekChange >= 0)) {
      forecast = 'improving';
      forecastText = `With your ${streak}-day streak and consistent logging, your ${category} score is trending upward.`;
    } else if (consistency <= 2 || (weekChange != null && weekChange < -1)) {
      forecast = 'at_risk';
      forecastText = `Low logging frequency and recent dips suggest this score may continue to slip without attention.`;
    } else if (cycleAdherence === 'active' && streak >= 2) {
      forecast = 'improving';
      forecastText = `Active cycle adherence and consistent logging point to continued improvement.`;
    }

    // --- Weekly opportunity ---
    const isWeakest = false; // computed by parent (WellnessCheck) and passed if needed
    const libraryCategory = PEPTIDE_CATEGORY_MAP[category];

    return {
      weekChange,
      consistency,
      streak,
      momentum,
      momentumScore,
      drivers,
      helping,
      hurting,
      peptideImpact,
      forecast,
      forecastText,
      relGoals,
      libraryCategory,
      thisAvg,
      lastAvg,
    };
  }, [category, wellnessLogs, peptideLogs, cycles, goals]);
}