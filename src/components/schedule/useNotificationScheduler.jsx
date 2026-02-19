/**
 * Ascend Cycle Notification Scheduler
 * Uses the Web Notifications API + setInterval polling to fire
 * browser notifications at the correct time/day, even when the tab is backgrounded.
 */

const NOTIFICATION_MESSAGES = [
  "Your next dose is coming up.",
  "Stay consistent — your scheduled peptide is due soon.",
  "Ascend Cycle reminder: Keep your momentum.",
  "Time to stay on track with your Ascend Cycle.",
  "Your peptide protocol is calling — don't break the streak.",
];

const DAY_MAP = {
  Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6
};

function randomMessage() {
  return NOTIFICATION_MESSAGES[Math.floor(Math.random() * NOTIFICATION_MESSAGES.length)];
}

// Global interval store so we can cancel by reminder id
const activeIntervals = new Map();

export async function requestNotificationPermission() {
  if (!('Notification' in window)) return 'unsupported';
  if (Notification.permission === 'granted') return 'granted';
  if (Notification.permission === 'denied') return 'denied';
  const result = await Notification.requestPermission();
  return result;
}

export function getNotificationPermission() {
  if (!('Notification' in window)) return 'unsupported';
  return Notification.permission;
}

function fireNotification(peptideName, dosage, unit) {
  if (Notification.permission !== 'granted') return;
  new Notification('Ascend Cycle', {
    body: randomMessage(),
    icon: '/favicon.ico',
    badge: '/favicon.ico',
    tag: `ascend-cycle-${peptideName}`,
    renotify: true,
    data: { peptideName, dosage, unit }
  });
}

function shouldFireToday(days) {
  if (!days || days.length === 0) return true; // every day if no days set
  const todayNum = new Date().getDay(); // 0 = Sunday
  return days.some(d => DAY_MAP[d] === todayNum);
}

function parseTimeToday(timeStr) {
  // timeStr format: "HH:MM"
  const [hours, minutes] = timeStr.split(':').map(Number);
  const now = new Date();
  const target = new Date(now.getFullYear(), now.getMonth(), now.getDate(), hours, minutes, 0, 0);
  return target;
}

export function scheduleReminder(reminder) {
  cancelReminder(reminder.id);
  if (!reminder.is_active) return;

  // Check every 30 seconds if it's time to fire
  const intervalId = setInterval(() => {
    if (!shouldFireToday(reminder.days)) return;

    const now = new Date();
    const target = parseTimeToday(reminder.time);
    const diffMs = Math.abs(now - target);

    // Fire if within a 30-second window of the scheduled time
    if (diffMs <= 30000) {
      fireNotification(reminder.peptide_name, reminder.dosage, reminder.unit);
    }
  }, 30000); // poll every 30 seconds

  // Also fire an initial check with a short delay to handle just-created reminders
  const initialTimeout = setTimeout(() => {
    if (!reminder.is_active) return;
    if (!shouldFireToday(reminder.days)) return;

    const now = new Date();
    const target = parseTimeToday(reminder.time);
    const diffMs = now - target;

    // Only fire if we're within 60s past the scheduled time
    if (diffMs >= 0 && diffMs <= 60000) {
      fireNotification(reminder.peptide_name, reminder.dosage, reminder.unit);
    }
  }, 1000);

  activeIntervals.set(reminder.id, { intervalId, initialTimeout });
}

export function cancelReminder(reminderId) {
  const handles = activeIntervals.get(reminderId);
  if (handles) {
    clearInterval(handles.intervalId);
    clearTimeout(handles.initialTimeout);
    activeIntervals.delete(reminderId);
  }
}

export function scheduleAllReminders(reminders) {
  // Clear all existing first
  activeIntervals.forEach((handles) => {
    clearInterval(handles.intervalId);
    clearTimeout(handles.initialTimeout);
  });
  activeIntervals.clear();

  reminders.forEach(r => {
    if (r.is_active) scheduleReminder(r);
  });
}

export function cancelAllReminders() {
  activeIntervals.forEach((handles) => {
    clearInterval(handles.intervalId);
    clearTimeout(handles.initialTimeout);
  });
  activeIntervals.clear();
}