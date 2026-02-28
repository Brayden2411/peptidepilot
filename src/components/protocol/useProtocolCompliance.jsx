import { format, subDays } from 'date-fns';

/**
 * Computes today's compliance and weekly optimization score for a protocol.
 * Driven entirely by real logs — no placeholders, no calendar entries.
 */
export function useProtocolCompliance({ protocol, peptideLogs = [], wellnessLogs = [] }) {
  const todayStr = format(new Date(), 'yyyy-MM-dd');
  const actions = protocol?.actions || [];

  // --- Today's compliance ---
  const todayWellness = wellnessLogs.find(l => l.date?.slice(0, 10) === todayStr);
  const todayPeptideLogs = peptideLogs.filter(l => l.date?.slice(0, 10) === todayStr && l.status === 'logged');

  const actionResults = actions.map(action => {
    let completed = false;

    switch (action.auto_track_from) {
      case 'peptide_log':
        completed = todayPeptideLogs.some(l =>
          !action.label || l.peptide_name?.toLowerCase().includes(protocol.peptide_anchor?.toLowerCase())
        );
        break;
      case 'wellness_sleep':
        completed = todayWellness != null && (action.target_value ? (todayWellness.sleep_hours || 0) >= action.target_value : todayWellness.sleep_quality > 0);
        break;
      case 'wellness_recovery':
        completed = todayWellness != null && todayWellness.recovery > 0;
        break;
      case 'wellness_energy':
        completed = todayWellness != null && todayWellness.energy_level > 0;
        break;
      case 'wellness_mood':
        completed = todayWellness != null && todayWellness.mood > 0;
        break;
      case 'wellness_focus':
        completed = todayWellness != null && todayWellness.focus > 0;
        break;
      default:
        completed = false;
    }

    return { ...action, completed };
  });

  const completedCount = actionResults.filter(a => a.completed).length;
  const complianceScore = actions.length > 0 ? Math.round((completedCount / actions.length) * 100) : 0;

  // --- Weekly optimization score (last 7 days) ---
  const last7 = Array.from({ length: 7 }, (_, i) => format(subDays(new Date(), i), 'yyyy-MM-dd'));

  const peptideDays = new Set(
    peptideLogs.filter(l => l.status === 'logged' && last7.includes(l.date?.slice(0, 10))).map(l => l.date?.slice(0, 10))
  );
  const adherence = Math.round((peptideDays.size / 7) * 100);

  const recentWellness = wellnessLogs.filter(l => last7.includes(l.date?.slice(0, 10)));
  const avgSleep = recentWellness.length > 0
    ? recentWellness.reduce((s, l) => s + (l.sleep_quality || 0), 0) / recentWellness.length
    : 0;
  const avgRecovery = recentWellness.length > 0
    ? recentWellness.reduce((s, l) => s + (l.recovery || 0), 0) / recentWellness.length
    : 0;
  const avgEnergy = recentWellness.length > 0
    ? recentWellness.reduce((s, l) => s + (l.energy_level || 0), 0) / recentWellness.length
    : 0;

  const wellnessDays = new Set(recentWellness.map(l => l.date?.slice(0, 10)));
  const consistency = Math.round((wellnessDays.size / 7) * 100);

  // Weighted optimization score
  const weeklyScore = Math.round(
    adherence * 0.35 +
    (avgSleep / 10 * 100) * 0.25 +
    (avgRecovery / 10 * 100) * 0.20 +
    consistency * 0.20
  );

  return {
    actionResults,
    complianceScore,
    completedCount,
    totalActions: actions.length,
    weeklyScore,
    adherence,
    avgSleep: avgSleep.toFixed(1),
    avgRecovery: avgRecovery.toFixed(1),
    avgEnergy: avgEnergy.toFixed(1),
    consistency,
    wellnessDaysLogged: wellnessDays.size,
    peptideDaysLogged: peptideDays.size,
  };
}