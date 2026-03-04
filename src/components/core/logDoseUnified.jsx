/**
 * Unified dose logging utility.
 * All peptide log actions (QuickLog, Cycle Schedule, Manual Log) call this.
 * Handles:
 *  - Creating the PeptideLog record
 *  - Marking matching scheduled cycle doses as logged
 *  - Cancelling corresponding dose notifications
 *  - Updating cycle total_doses_logged counter
 *  - Updating linked goal progress
 *  - Emitting EventBus.LOG_PEPTIDE for real-time cache invalidation
 */

import { base44 } from '@/api/base44Client';
import { cancelDoseNotification } from '@/components/schedule/useNotificationScheduler';
import { EventBus } from '@/components/core/eventBus';
import { format } from 'date-fns';

/**
 * @param {Object} params
 * @param {string} params.peptide_name
 * @param {number} params.dosage
 * @param {string} params.unit          - 'mcg' | 'mg' | 'IU'
 * @param {string} params.date          - 'yyyy-MM-dd'
 * @param {string} [params.time]        - 'HH:mm'
 * @param {string} [params.injection_site]
 * @param {string} [params.notes]
 * @param {string} [params.source]      - 'quickLog' | 'cycleSchedule' | 'manual'
 * @param {string} [params.cycle_id]    - link to a specific cycle (optional)
 * @param {Array}  [params.activeCycles] - pass current active cycles to avoid re-fetching
 * @param {Array}  [params.userGoals]    - pass current user goals to avoid re-fetching
 * @returns {Promise<Object>} the created PeptideLog record
 */
export async function logDoseUnified({
  peptide_name,
  dosage,
  unit = 'mcg',
  date,
  time,
  injection_site,
  notes = '',
  source = 'manual',
  cycle_id = null,
  activeCycles = [],
  userGoals = [],
}) {
  const logDate = date || format(new Date(), 'yyyy-MM-dd');
  const logTime = time || format(new Date(), 'HH:mm');

  // 1. Create the PeptideLog
  const newLog = await base44.entities.PeptideLog.create({
    peptide_name,
    dosage: parseFloat(dosage),
    unit,
    date: logDate,
    time: logTime,
    injection_site: injection_site || undefined,
    notes,
    status: 'logged',
    cycle_id: cycle_id || undefined,
  });

  // 2. Mark any matching scheduled cycle doses as logged & cancel notifications
  const runningCycles = activeCycles.filter(
    c => c.status === 'active' || c.status === 'paused'
  );
  for (const cycle of runningCycles) {
    if (cycle.peptide_name?.toLowerCase() !== peptide_name?.toLowerCase()) continue;

    const scheduledLogs = await base44.entities.PeptideLog.filter({
      cycle_id: cycle.id,
      date: logDate,
      status: 'scheduled',
    });

    for (const sl of scheduledLogs) {
      await base44.entities.PeptideLog.update(sl.id, { status: 'logged' });
      const notif_id = `cycle-${cycle.id}-${sl.date}-${(sl.time || '08:00').replace(':', '')}`;
      cancelDoseNotification(notif_id);
    }

    // Update cycle dose counter
    await base44.entities.PeptideCycle.update(cycle.id, {
      total_doses_logged: (cycle.total_doses_logged || 0) + 1,
    });
  }

  // 3. Update linked goal progress
  const linkedGoals = userGoals.filter(
    g => g.status === 'active' && g.linked_peptide?.toLowerCase() === peptide_name?.toLowerCase()
  );
  for (const goal of linkedGoals) {
    const newProgress = (goal.current_value || 0) + 1;
    const isAchieved = newProgress >= goal.target_value;
    await base44.entities.UserGoal.update(goal.id, {
      current_value: newProgress,
      last_logged_date: logDate,
      ...(isAchieved && goal.status !== 'achieved'
        ? { status: 'achieved', achieved_at: logDate }
        : {}),
    });
  }

  // 4. Emit event → triggers real-time cache invalidation everywhere
  EventBus.emit(EventBus.events.LOG_PEPTIDE, { source, peptide_name, date: logDate });

  return newLog;
}