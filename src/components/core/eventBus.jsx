/**
 * Global Event Bus — lightweight pub/sub for cross-module real-time sync.
 * Events fire whenever logs, cycles, goals, or wellness data changes.
 */

const listeners = {};

export const EventBus = {
  events: {
    LOG_PEPTIDE:   'LOG_PEPTIDE',
    LOG_DOSE:      'LOG_DOSE',
    LOG_WELLNESS:  'LOG_WELLNESS',
    EDIT_LOG:      'EDIT_LOG',
    DELETE_LOG:    'DELETE_LOG',
    CYCLE_CREATED: 'CYCLE_CREATED',
    CYCLE_UPDATED: 'CYCLE_UPDATED',
    CYCLE_DELETED: 'CYCLE_DELETED',
    GOAL_CREATED:  'GOAL_CREATED',
    GOAL_UPDATED:  'GOAL_UPDATED',
    GOAL_DELETED:  'GOAL_DELETED',
    LOG_GOAL:      'LOG_GOAL',
  },

  emit(event, payload = {}) {
    (listeners[event] || []).forEach(cb => cb(payload));
    (listeners['*'] || []).forEach(cb => cb({ event, ...payload }));
  },

  on(event, callback) {
    if (!listeners[event]) listeners[event] = [];
    listeners[event].push(callback);
    return () => {
      listeners[event] = (listeners[event] || []).filter(cb => cb !== callback);
    };
  },

  onAny(callback) {
    return this.on('*', callback);
  }
};

/**
 * Maps each event to the React Query keys that must be invalidated.
 * This is the single source of truth for "what updates what".
 */
export const EVENT_INVALIDATION_MAP = {
  LOG_PEPTIDE: [
    ['peptideLogs'], ['peptideLogs', 'recent'], ['peptideLogs', 'all'],
    ['peptideCycles'], ['userGoals'], ['goals'],
    ['wellnessLogs'], ['wellnessLogs', 'all'],
    ['reminders'], ['quickLogTemplates'],
  ],
  LOG_DOSE: [
    ['peptideLogs'], ['peptideLogs', 'recent'], ['peptideLogs', 'all'],
    ['peptideCycles'], ['userGoals'], ['goals'],
    ['reminders'],
  ],
  LOG_WELLNESS: [
    ['wellnessLogs'], ['wellnessLogs', 'all'],
    ['goals'], ['userGoals'],
    ['peptideLogs'], ['peptideLogs', 'all'],
  ],
  EDIT_LOG: [
    ['peptideLogs'], ['peptideLogs', 'recent'], ['peptideLogs', 'all'],
    ['peptideCycles'], ['userGoals'], ['goals'],
    ['wellnessLogs'], ['wellnessLogs', 'all'],
  ],
  DELETE_LOG: [
    ['peptideLogs'], ['peptideLogs', 'recent'], ['peptideLogs', 'all'],
    ['peptideCycles'], ['userGoals'], ['goals'],
    ['wellnessLogs'], ['wellnessLogs', 'all'],
    ['reminders'],
  ],
  CYCLE_CREATED: [
    ['peptideCycles'], ['peptideLogs'], ['peptideLogs', 'all'],
    ['reminders'], ['userGoals'], ['goals'],
  ],
  CYCLE_UPDATED: [
    ['peptideCycles'], ['peptideLogs'], ['peptideLogs', 'all'],
    ['reminders'], ['userGoals'], ['goals'],
  ],
  CYCLE_DELETED: [
    ['peptideCycles'], ['peptideLogs'], ['peptideLogs', 'all'],
    ['reminders'], ['userGoals'], ['goals'],
  ],
  GOAL_CREATED: [
    ['userGoals'], ['goals'],
    ['peptideLogs'], ['wellnessLogs'], ['wellnessLogs', 'all'],
    ['goalDailyEntries'],
  ],
  GOAL_UPDATED: [
    ['userGoals'], ['goals'],
    ['peptideLogs'], ['wellnessLogs'], ['wellnessLogs', 'all'],
    ['goalDailyEntries'],
  ],
  GOAL_DELETED: [
    ['userGoals'], ['goals'],
    ['goalDailyEntries'],
  ],
  LOG_GOAL: [
    ['userGoals'], ['goals'],
    ['peptideLogs'], ['peptideLogs', 'all'],
    ['goalDailyEntries'],
  ],
};