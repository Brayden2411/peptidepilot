import { useMemo } from 'react';
import { parseISO, format, subDays, differenceInDays } from 'date-fns';

const FIELD_MAP = {
  sleep:       'sleep_quality',
  recovery:    'recovery',
  mood:        'mood',
  energy:      'energy_level',
  performance: 'focus',
};

const PEPTIDE_CATEGORY_HINTS = {
  sleep:       ['dsip', 'epithalon', 'delta', 'melatonin', 'ghrp'],
  recovery:    ['bpc', 'tb-500', 'tb500', 'ghk', 'thymosin', 'ipamorelin'],
  mood:        ['selank', 'semax', 'pt-141', 'dihexa', 'cerebrolysin'],
  energy:      ['aod', 'mots', 'tesamorelin', 'ghrh', 'cjc'],
  performance: ['semax', 'cjc', 'ipamorelin', 'ghrp', 'igf'],
};

const LIBRARY_CAT_MAP = {
  sleep:       'sleep',
  recovery:    'recovery',
  mood:        'cognition',
  energy:      'metabolism',
  performance: 'performance',
};

function getDayKey(dateStr) {
  return dateStr ? dateStr.substring(0, 10) : null;
}

function avg(arr) {
  const vals = arr.filter(v => v != null && !isNaN(v));
  return vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : null;
}

function getConfidenceLevel(absCorr, onCount) {
  if (absCorr >= 0.4 && onCount >= 5) return 'Strong';
  if (absCorr >= 0.2 && onCount >= 3) return 'Moderate';
  return 'Weak';
}

/** ±1 day window: a peptide may show effect the next day */
function getNearbyDays(dayStr) {
  try {
    const d = parseISO(dayStr);
    return [
      dayStr,
      format(subDays(d, 1), 'yyyy-MM-dd'),
      format(subDays(d, -1), 'yyyy-MM-dd'),
    ];
  } catch {
    return [dayStr];
  }
}

function computeCorrelation(peptideDays, wellnessLogs, field) {
  const peptideSet = new Set(peptideDays);

  const onDays = [];
  const offDays = [];

  wellnessLogs.forEach(log => {
    const day = getDayKey(log.date);
    const val = log[field];
    if (val == null || !day) return;

    const nearby = getNearbyDays(day).some(d => peptideSet.has(d));
    if (nearby) onDays.push(val);
    else offDays.push(val);
  });

  const onAvg = avg(onDays);
  const offAvg = avg(offDays);
  if (onAvg == null || offAvg == null || onDays.length < 2) return null;

  const delta = onAvg - offAvg;
  return {
    corr: Math.max(-1, Math.min(1, delta / 5)),
    onAvg,
    offAvg,
    onCount: onDays.length,
  };
}

/** Compute how many days ago the most recent peptide log in our window was */
function daysSinceLastLog(peptideLogs, peptideName, windowDays = 14) {
  const cutoff = subDays(new Date(), windowDays);
  const logs = peptideLogs
    .filter(l => l.peptide_name === peptideName && l.date)
    .map(l => parseISO(getDayKey(l.date)))
    .filter(d => d >= cutoff)
    .sort((a, b) => b - a);
  if (!logs.length) return null;
  return differenceInDays(new Date(), logs[0]);
}

/**
 * Score and rank peptides for a category, returning structured correlation data.
 * Operates on a 14-day window.
 */
function scorePeptidesForCategory(category, wellnessLogs, peptideLogs, windowDays = 14) {
  const field = FIELD_MAP[category];
  if (!field) return [];

  const cutoff = format(subDays(new Date(), windowDays), 'yyyy-MM-dd');
  const recentWellness = wellnessLogs.filter(l => l.date >= cutoff);
  const recentPeptide = peptideLogs.filter(l => l.date >= cutoff);

  if (recentWellness.length < 3 || recentPeptide.length < 2) return [];

  // Group peptide logs by name → unique days
  const peptideGroups = {};
  recentPeptide.forEach(pl => {
    const name = pl.peptide_name;
    if (!name) return;
    const day = getDayKey(pl.date);
    if (!day) return;
    if (!peptideGroups[name]) peptideGroups[name] = new Set();
    peptideGroups[name].add(day);
  });

  const hints = PEPTIDE_CATEGORY_HINTS[category] || [];

  return Object.entries(peptideGroups)
    .filter(([, days]) => days.size >= 2)
    .map(([name, daysSet]) => {
      const days = Array.from(daysSet);
      const result = computeCorrelation(days, recentWellness, field);
      if (!result) return null;
      const { corr, onAvg, offAvg, onCount } = result;
      const absCorr = Math.abs(corr);
      if (absCorr < 0.1) return null;
      const relevanceBoost = hints.some(h => name.toLowerCase().includes(h)) ? 0.1 : 0;
      return {
        name,
        corr,
        rawCorr: corr,
        sortCorr: absCorr + relevanceBoost,
        onAvg,
        offAvg,
        onCount,
        confidence: getConfidenceLevel(absCorr, onCount),
        positive: corr > 0,
        delta: Math.abs(onAvg - offAvg).toFixed(1),
        daysAgo: daysSinceLastLog(peptideLogs, name, windowDays),
      };
    })
    .filter(Boolean)
    .sort((a, b) => b.sortCorr - a.sortCorr);
}

/**
 * Build the full structured insight object for a peptide + category.
 */
function buildInsightObject(item, category) {
  const catLabel = category.charAt(0).toUpperCase() + category.slice(1);
  const { name, positive, delta, onAvg, offAvg, confidence, daysAgo, onCount } = item;

  const mainInsight = positive
    ? `Your best ${catLabel} days aligned with consistent ${name} logging.`
    : `Your ${catLabel} scores tend to dip on days following ${name} — may reflect temporary recovery demand.`;

  const whyText = positive
    ? `We noticed your ${catLabel} score was ${delta} pts higher on days you logged ${name} (avg ${(+onAvg).toFixed(1)} vs ${(+offAvg).toFixed(1)} without).`
    : `We noticed your ${catLabel} score was ${delta} pts lower on days around ${name} dosing (avg ${(+onAvg).toFixed(1)} vs ${(+offAvg).toFixed(1)} without).`;

  const updatedText = daysAgo != null
    ? daysAgo === 0 ? 'Updated today' : `Updated ${daysAgo} day${daysAgo !== 1 ? 's' : ''} ago`
    : 'Updated recently';

  return {
    peptide: name,
    category,
    confidence,          // 'Strong' | 'Moderate' | 'Weak'
    confidenceLabel: `${confidence} correlation detected`,
    mainInsight,         // primary insight sentence
    whyText,             // "Why you're seeing this"
    basedOnLabel: 'Based on your logs from the past 14 days',
    updatedLabel: updatedText,
    libraryUrl: `${LIBRARY_CAT_MAP[category]}`,  // category filter for library
    positive,
    delta,
    onCount,
  };
}

/**
 * Per-category hook.
 */
export function usePeptideCorrelation({ category, wellnessLogs = [], peptideLogs = [] }) {
  return useMemo(() => {
    const scored = scorePeptidesForCategory(category, wellnessLogs, peptideLogs);
    if (!scored.length) return { insight: null, hasData: false };

    const top = scored[0];
    return {
      insight: buildInsightObject(top, category),
      hasData: true,
    };
  }, [category, wellnessLogs, peptideLogs]);
}

/**
 * All-category hook for weekly summary.
 * Ensures no two categories share the same top peptide insight.
 */
export function useAllCategoryCorrelations({ wellnessLogs = [], peptideLogs = [] }) {
  return useMemo(() => {
    const categories = ['sleep', 'recovery', 'mood', 'energy', 'performance'];
    const results = [];
    const usedPeptides = new Set();

    categories.forEach(cat => {
      const scored = scorePeptidesForCategory(cat, wellnessLogs, peptideLogs);
      // Find first peptide not already used in another category
      const pick = scored.find(s => !usedPeptides.has(s.name));
      if (!pick) return;
      usedPeptides.add(pick.name);
      results.push(buildInsightObject(pick, cat));
    });

    return results;
  }, [wellnessLogs, peptideLogs]);
}