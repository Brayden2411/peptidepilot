/**
 * Cycle Schedule Notification Scheduler
 * Uses the Web Notifications API + setTimeout to fire peptide-specific
 * browser notifications at the exact scheduled time, auto-rescheduling daily.
 * Also registers a Service Worker for background notification support.
 */

const DAY_MAP = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
const activeTimeouts = new Map();

// Register service worker once
export async function registerServiceWorker() {
  if (!('serviceWorker' in navigator)) return null;
  try {
    const reg = await navigator.serviceWorker.register('/sw.js');
    return reg;
  } catch (e) {
    console.warn('SW registration failed:', e);
    return null;
  }
}

function getNotificationBody(peptideName) {
  const messages = [
    `Your next dose of ${peptideName} is coming up.`,
    `Cycle Schedule reminder: Stay consistent with ${peptideName}.`,
    `Time for your scheduled ${peptideName} dose.`,
    `Stay on track — your ${peptideName} is due soon.`,
    `Cycle Schedule: Keep your momentum with ${peptideName}.`,
  ];
  return messages[Math.floor(Math.random() * messages.length)];
}

export async function requestNotificationPermission() {
  if (!('Notification' in window)) return 'unsupported';
  if (Notification.permission === 'granted') return 'granted';
  if (Notification.permission === 'denied') return 'denied';
  const result = await Notification.requestPermission();
  if (result === 'granted') {
    // Also register SW when permission is granted
    await registerServiceWorker();
  }
  return result;
}

export function getNotificationPermission() {
  if (!('Notification' in window)) return 'unsupported';
  return Notification.permission;
}

async function fireNotification(reminder) {
  if (Notification.permission !== 'granted') return;
  const body = getNotificationBody(reminder.peptide_name);
  const tag = `cycle-schedule-${reminder.id}`;

  // Prefer Service Worker notification (works even with tab in background)
  if ('serviceWorker' in navigator && navigator.serviceWorker.controller) {
    navigator.serviceWorker.controller.postMessage({
      type: 'SHOW_NOTIFICATION',
      title: 'Cycle Schedule',
      body,
      tag,
      icon: '/favicon.ico'
    });
  } else {
    // Fallback: direct Notification API
    try {
      const reg = await navigator.serviceWorker.ready;
      reg.showNotification('Cycle Schedule', { body, tag, icon: '/favicon.ico', renotify: true });
    } catch {
      new Notification('Cycle Schedule', { body, tag, icon: '/favicon.ico', renotify: true });
    }
  }
}

function shouldFireToday(days) {
  if (!days || days.length === 0) return true;
  return days.some(d => DAY_MAP[d] === new Date().getDay());
}

function msUntilTime(timeStr) {
  const [h, m] = timeStr.split(':').map(Number);
  const now = new Date();
  const target = new Date(now.getFullYear(), now.getMonth(), now.getDate(), h, m, 0, 0);
  let diff = target - now;
  if (diff < 0) diff += 24 * 60 * 60 * 1000;
  return diff;
}

export function scheduleReminder(reminder) {
  cancelReminder(reminder.id);
  if (!reminder.is_active) return;

  function scheduleNext() {
    const delay = msUntilTime(reminder.time);
    const id = setTimeout(() => {
      if (shouldFireToday(reminder.days)) fireNotification(reminder);
      scheduleNext(); // reschedule for tomorrow
    }, delay);
    activeTimeouts.set(reminder.id, id);
  }

  scheduleNext();
}

export function cancelReminder(reminderId) {
  const id = activeTimeouts.get(reminderId);
  if (id !== undefined) {
    clearTimeout(id);
    activeTimeouts.delete(reminderId);
  }
}

export function scheduleAllReminders(reminders) {
  activeTimeouts.forEach(id => clearTimeout(id));
  activeTimeouts.clear();
  reminders.forEach(r => { if (r.is_active) scheduleReminder(r); });
}

export function cancelAllReminders() {
  activeTimeouts.forEach(id => clearTimeout(id));
  activeTimeouts.clear();
}