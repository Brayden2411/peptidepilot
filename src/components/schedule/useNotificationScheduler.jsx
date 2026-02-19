/**
 * Ascend Cycle Notification Scheduler
 * Uses the Web Notifications API + setInterval polling (every 30s)
 * to fire peptide-specific browser notifications at the correct time/day.
 *
 * NOTE: Web notifications require the browser tab to be open.
 * For true background delivery on iOS/Android, a native app with push
 * notifications would be needed. This is the most capable solution
 * available in a web context.
 */

const DAY_MAP = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };

// Per-reminder interval handles
const activeIntervals = new Map();

// ── Notification bodies ──────────────────────────────────────────────────────
function getNotificationBody(peptideName) {
  const messages = [
    `Your next dose of ${peptideName} is coming up.`,
    `Ascend Cycle reminder: Stay consistent with ${peptideName}.`,
    `Time for your scheduled ${peptideName} dose.`,
    `Stay on track — your ${peptideName} is due soon.`,
    `Ascend Cycle: Keep your momentum with ${peptideName}.`,
  ];
  return messages[Math.floor(Math.random() * messages.length)];
}

// ── Permission helpers ────────────────────────────────────────────────────────
export async function requestNotificationPermission() {
  if (!('Notification' in window)) return 'unsupported';
  if (Notification.permission === 'granted') return 'granted';
  if (Notification.permission === 'denied') return 'denied';
  return await Notification.requestPermission();
}

export function getNotificationPermission() {
  if (!('Notification' in window)) return 'unsupported';
  return Notification.permission;
}

// ── Fire a notification ───────────────────────────────────────────────────────
function fireNotification(reminder) {
  if (Notification.permission !== 'granted') return;
  const tag = `ascend-cycle-${reminder.id || reminder.peptide_name}`;
  new Notification('Ascend Cycle', {
    body: getNotificationBody(reminder.peptide_name),
    icon: '/favicon.ico',
    badge: '/favicon.ico',
    tag,
    renotify: true,
  });
}

// ── Scheduling helpers ────────────────────────────────────────────────────────
function shouldFireToday(days) {
  if (!days || days.length === 0) return true;
  const today = new Date().getDay();
  return days.some(d => DAY_MAP[d] === today);
}

function msUntilTime(timeStr) {
  const [h, m] = timeStr.split(':').map(Number);
  const now = new Date();
  const target = new Date(now.getFullYear(), now.getMonth(), now.getDate(), h, m, 0, 0);
  let diff = target - now;
  if (diff < 0) diff += 24 * 60 * 60 * 1000; // wrap to next day
  return diff;
}

export function scheduleReminder(reminder) {
  cancelReminder(reminder.id);
  if (!reminder.is_active) return;

  // setTimeout to fire exactly at the scheduled time, then repeat every 24h
  function scheduleNext() {
    const delay = msUntilTime(reminder.time);
    const timeoutId = setTimeout(() => {
      if (shouldFireToday(reminder.days)) {
        fireNotification(reminder);
      }
      // Schedule again for tomorrow
      scheduleNext();
    }, delay);
    activeIntervals.set(reminder.id, { timeoutId });
  }

  scheduleNext();
}

export function cancelReminder(reminderId) {
  const handle = activeIntervals.get(reminderId);
  if (handle) {
    clearTimeout(handle.timeoutId);
    activeIntervals.delete(reminderId);
  }
}

export function scheduleAllReminders(reminders) {
  // Clear all existing first
  activeIntervals.forEach(h => clearTimeout(h.timeoutId));
  activeIntervals.clear();

  reminders.forEach(r => {
    if (r.is_active) scheduleReminder(r);
  });
}

export function cancelAllReminders() {
  activeIntervals.forEach(h => clearTimeout(h.timeoutId));
  activeIntervals.clear();
}