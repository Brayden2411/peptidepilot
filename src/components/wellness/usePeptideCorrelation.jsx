import { useMemo } from 'react';
import { parseISO, differenceInDays, format, subDays } from 'date-fns';

/**
 * Maps wellness categories to their score field and related peptide library category.
 * Used to scope correlations per-category so insights never repeat across categories.
 */
const FIELD_MAP = {
  sleep: 'sleep_quality',
  recovery: 'recovery',
  mood: 'mood',
  energy: 'energy_level',
  performance: 'focus',
};

// Peptide name fragments → categories they are most relevant to.
// This lets us rank peptides by category relevance before doing correlation.
const PEPTIDE_CATEGORY_HINTS = {
  sleep:       ['dsip', 'epithalon', 'delta', 'melatonin', 'ghrp'],
  recovery:    ['bpc', 'tb-500', 'tb500', 'ghk', 'thymosin', 'ipamorelin'],
  mood:        ['selank', 'semax', 'pt-141', 'dihexa', 'cerebrolysin'],
  energy:      ['aod', 'mots', 'tesamorelin', 'ghrh', 'cjc'],
  performance: ['semax', 'cjc', 'ipamorelin', 'ghrp', 'igf'],
};

function getDayKey(dateStr) {
  return dateStr ? dateStr.substring(0, 10) : null;
}

function avg(arr) {
  const vals = arr.filter(v => v != null && !isNaN(v));
  return vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : null;
}

/**
 * Compute correlation score between a peptide's log days and wellness scores.
 * Returns a value in [-1, 1]: positive = peptide days have higher scores.
 */
function computeCorrelation(peptideDays, wellnessLogs, field) {
  const peptideSet = new Set(peptideDays);
  const onDays = [];
  const offDays = [];

  wellnessLogs.forEach(log => {
    const day = getDayKey(log.date);
    const val = log[field];
    if (val == null) return;
    // check ±1 day window
    const nearby = peptideSet.has(day)
      || peptideSet.has(getDayKey(format(subDays(parseISO(day), 1), 'yyyy-MM-dd')))
      || peptideSet.has(getDayKey(format(subDays(parseISO(day), -1), 'yyyy-MM-dd')));
    if (nearby) onDays.push(val);
    else offDays.push(val);
  });

  const onAvg = avg(onDays);
  const offAvg = avg(offDays);
  if (onAvg == null || offAvg == null || onDays.length < 2) return null;

  const delta = onAvg - offAvg;
  // Normalize to [-1, 1] range (max meaningful delta = 5 on 10-pt scale)
  return Math.max(-1, Math.min(1, delta / 5));
}

/**
 * Build insight text dynamically — no static strings.
 * Ensures uniqueness by embedding peptide name + category + direction.
 */
function buildInsight(peptideName, category, correlation, onAvg, offAvg) {
  const delta = Math.abs(onAvg - offAvg).toFixed(1);
  const higher = onAvg > offAvg;

  const templates = {
    positive: [
      `${category.charAt(0).toUpperCase() + category.slice(1)} scores average ${delta} pts higher on days with ${peptideName} logged`,
      `Consistent ${peptideName} logging aligns with better ${category} scores (+${delta} pts avg)`,
      `Days following ${peptideName} show a ${delta}-pt lift in ${category} compared to days without`,
    ],
    negative: [
      `${category.charAt(0).toUpperCase() + category.slice(1)} scores tend to dip ${delta} pts on ${peptideName} days — may reflect recovery demand`,
      `${peptideName} logging days coincide with lower ${category} scores by ${delta} pts on average`,
    ],
  };

  const pool = higher ? templates.positive : templates.negative;
  // Pick deterministically by peptide name length to avoid random
  return pool[peptideName.length % pool.length];
}

/**
 * Main hook — returns per-category peptide correlation insights.
 * Each insight is unique to its category (no cross-category repeats).
 *
 * @param {object} params
 * @param {string} params.category  - wellness category key
 * @param {Array}  params.wellnessLogs
 * @param {Array}  params.peptideLogs
 * @param {number} params.minLogs   - min wellness logs required (default 4)
 * @returns {{ insights: string[], topPeptide: string|null, topCorrelation: number|null }}
 */
export function usePeptideCorrelation({ category, wellnessLogs, peptideLogs, minLogs = 4 }) {
  return useMemo(() => {
    const field = FIELD_MAP[category];
    if (!field || wellnessLogs.length < minLogs || peptideLogs.length < 3) {
      return { insights: [], topPeptide: null, topCorrelation: null };
    }

    // Group peptide logs by name → days logged
    const peptideGroups = {};
    peptideLogs.forEach(pl => {
      const name = pl.peptide_name;
      if (!name) return;
      if (!peptideGroups[name]) peptideGroups[name] = [];
      const day = getDayKey(pl.date);
      if (day && !peptideGroups[name].includes(day)) {
        peptideGroups[name].push(day);
      }
    });

    // Category-relevant hints for ranking
    const hints = PEPTIDE_CATEGORY_HINTS[category] || [];

    // Score each peptide: correlation strength + category relevance boost
    const scored = Object.entries(peptideGroups)
      .filter(([, days]) => days.length >= 2) // need at least 2 log days
      .map(([name, days]) => {
        const corr = computeCorrelation(days, wellnessLogs, field);
        if (corr == null) return null;
        const lowerName = name.toLowerCase();
        const relevanceBoost = hints.some(h => lowerName.includes(h)) ? 0.1 : 0;
        return { name, days, corr: corr + relevanceBoost, rawCorr: corr };
      })
      .filter(Boolean)
      .filter(item => Math.abs(item.rawCorr) >= 0.1) // only meaningful correlations
      .sort((a, b) => Math.abs(b.corr) - Math.abs(a.corr));

    if (scored.length === 0) return { insights: [], topPeptide: null, topCorrelation: null };

    // Build insights (max 2, unique to this category)
    const insights = [];
    const usedPeptides = new Set();

    for (const { name, days, rawCorr } of scored) {
      if (insights.length >= 2) break;
      if (usedPeptides.has(name)) continue;

      const peptideSet = new Set(days);
      const onDays = wellnessLogs.filter(l => {
        const day = getDayKey(l.date);
        return (peptideSet.has(day)
          || peptideSet.has(getDayKey(format(subDays(parseISO(day), 1), 'yyyy-MM-dd')))
          || peptideSet.has(getDayKey(format(subDays(parseISO(day), -1), 'yyyy-MM-dd'))))
          && l[field] != null;
      });
      const offDays = wellnessLogs.filter(l => {
        const day = getDayKey(l.date);
        return !(peptideSet.has(day)
          || peptideSet.has(getDayKey(format(subDays(parseISO(day), 1), 'yyyy-MM-dd')))
          || peptideSet.has(getDayKey(format(subDays(parseISO(day), -1), 'yyyy-MM-dd'))))
          && l[field] != null;
      });

      const onAvg = avg(onDays.map(l => l[field]));
      const offAvg = avg(offDays.map(l => l[field]));
      if (onAvg == null || offAvg == null) continue;

      insights.push(buildInsight(name, category, rawCorr, onAvg, offAvg));
      usedPeptides.add(name);
    }

    const top = scored[0];
    return {
      insights,
      topPeptide: top?.name ?? null,
      topCorrelation: top?.rawCorr ?? null,
    };
  }, [category, wellnessLogs, peptideLogs, minLogs]);
}

/**
 * Aggregate correlations across ALL categories for the Weekly Summary.
 * Returns an array of { category, insight } — each unique to its category.
 */
export function useAllCategoryCorrelations({ wellnessLogs, peptideLogs }) {
  return useMemo(() => {
    const categories = ['sleep', 'recovery', 'mood', 'energy', 'performance'];
    const results = [];
    const usedInsights = new Set(); // prevent cross-category duplicates

    categories.forEach(cat => {
      const field = FIELD_MAP[cat];
      if (!field || wellnessLogs.length < 4 || peptideLogs.length < 3) return;

      const peptideGroups = {};
      peptideLogs.forEach(pl => {
        if (!pl.peptide_name) return;
        if (!peptideGroups[pl.peptide_name]) peptideGroups[pl.peptide_name] = [];
        const day = getDayKey(pl.date);
        if (day && !peptideGroups[pl.peptide_name].includes(day)) {
          peptideGroups[pl.peptide_name].push(day);
        }
      });

      const hints = PEPTIDE_CATEGORY_HINTS[cat] || [];
      const scored = Object.entries(peptideGroups)
        .filter(([, days]) => days.length >= 2)
        .map(([name, days]) => {
          const corr = computeCorrelation(days, wellnessLogs, field);
          if (corr == null) return null;
          const boost = hints.some(h => name.toLowerCase().includes(h)) ? 0.1 : 0;
          return { name, days, corr: corr + boost, rawCorr: corr };
        })
        .filter(Boolean)
        .filter(item => Math.abs(item.rawCorr) >= 0.1)
        .sort((a, b) => Math.abs(b.corr) - Math.abs(a.corr));

      for (const { name, days, rawCorr } of scored) {
        const peptideSet = new Set(days);
        const onDays = wellnessLogs.filter(l => {
          const day = getDayKey(l.date);
          return (peptideSet.has(day)
            || peptideSet.has(getDayKey(format(subDays(parseISO(day), 1), 'yyyy-MM-dd')))
            || peptideSet.has(getDayKey(format(subDays(parseISO(day), -1), 'yyyy-MM-dd'))))
            && l[field] != null;
        });
        const offDays = wellnessLogs.filter(l => {
          const day = getDayKey(l.date);
          return !(peptideSet.has(day)
            || peptideSet.has(getDayKey(format(subDays(parseISO(day), 1), 'yyyy-MM-dd')))
            || peptideSet.has(getDayKey(format(subDays(parseISO(day), -1), 'yyyy-MM-dd'))))
            && l[field] != null;
        });
        const onAvg = avg(onDays.map(l => l[field]));
        const offAvg = avg(offDays.map(l => l[field]));
        if (onAvg == null || offAvg == null) continue;

        const text = buildInsight(name, cat, rawCorr, onAvg, offAvg);
        if (!usedInsights.has(text)) {
          usedInsights.add(text);
          results.push({ category: cat, insight: text, peptide: name, positive: rawCorr > 0 });
          break; // one insight per category max
        }
      }
    });

    return results;
  }, [wellnessLogs, peptideLogs]);
}