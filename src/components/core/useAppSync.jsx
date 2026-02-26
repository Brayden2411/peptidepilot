/**
 * useAppSync — Central real-time sync hook.
 *
 * Drop this into any page/component to:
 *  1. Subscribe to base44 entity changes (PeptideLog, PeptideCycle, UserGoal, WellnessLog)
 *  2. Listen to EventBus events and bulk-invalidate the right React Query keys.
 *
 * Usage:
 *   import { useAppSync } from '@/components/core/useAppSync';
 *   useAppSync();   // call once near the top of a page
 */
import { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { EventBus, EVENT_INVALIDATION_MAP } from './eventBus';

// Debounce helper — collapse rapid entity subscription callbacks into one
function debounce(fn, ms) {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), ms);
  };
}

export function useAppSync() {
  const queryClient = useQueryClient();

  // Helper: invalidate a list of query keys
  const invalidateKeys = (keys) => {
    keys.forEach(key => queryClient.invalidateQueries({ queryKey: key }));
  };

  useEffect(() => {
    // ── 1. EventBus → React Query invalidations ──────────────────────────
    const unsubBus = EventBus.onAny(({ event }) => {
      const keys = EVENT_INVALIDATION_MAP[event];
      if (keys) invalidateKeys(keys);
    });

    // ── 2. base44 real-time entity subscriptions ──────────────────────────
    const invalidateAllData = debounce(() => {
      invalidateKeys([
        ['peptideLogs'], ['peptideLogs', 'recent'], ['peptideLogs', 'all'],
        ['peptideCycles'], ['userGoals'], ['goals'],
        ['wellnessLogs'], ['wellnessLogs', 'all'],
        ['reminders'], ['quickLogTemplates'],
      ]);
    }, 150);

    const unsubLog    = base44.entities.PeptideLog.subscribe(invalidateAllData);
    const unsubCycle  = base44.entities.PeptideCycle.subscribe(invalidateAllData);
    const unsubGoal   = base44.entities.UserGoal.subscribe(invalidateAllData);
    const unsubWell   = base44.entities.WellnessLog.subscribe(invalidateAllData);

    return () => {
      unsubBus();
      unsubLog();
      unsubCycle();
      unsubGoal();
      unsubWell();
    };
  }, [queryClient]);
}

/**
 * Convenience: invalidate all app-wide queries at once.
 * Use this from mutations that don't participate in EventBus yet.
 */
export function useInvalidateAll() {
  const queryClient = useQueryClient();
  return () => {
    [
      ['peptideLogs'], ['peptideLogs', 'recent'], ['peptideLogs', 'all'],
      ['peptideCycles'], ['userGoals'], ['goals'],
      ['wellnessLogs'], ['wellnessLogs', 'all'],
      ['reminders'], ['quickLogTemplates'],
    ].forEach(key => queryClient.invalidateQueries({ queryKey: key }));
  };
}