/**
 * Cycle Schedule Notification Scheduler
 *
 * Architecture:
 *  - Permission: requested via user gesture (toggle)
 *  - Service Worker: registered from an inline Blob URL (no /sw.js file needed)
 *  - Scheduling: per-dose setTimeout for in-session delivery
 *  - Persistence: IndexedDB stores all scheduled notifications (survives refresh)
 *  - Lifecycle: cancel → reschedule on every cycle mutation
 */

// ─── Service Worker code (inline blob) ───────────────────────────────────────
const SW_CODE = `
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('push', (e) => {
  if (!e.data) return;
  const data = e.data.json();
  e.waitUntil(self.registration.showNotification(data.title, { body: data.body, icon: data.icon, tag: data.tag, renotify: true }));
});
self.addEventListener('message', (e) => {
  if (e.data?.type === 'SHOW_NOTIFICATION') {
    const { title, body, icon, tag } = e.data;
    self.registration.showNotification(title, { body, icon, tag, renotify: true });
  }
});
`;

// ─── Globals ──────────────────────────────────────────────────────────────────
let _swRegistration = null;
const activeTimeouts = new Map(); // notif_id → timeoutId

// ─── IndexedDB helpers ────────────────────────────────────────────────────────
const DB_NAME = 'peptide_notifications';
const DB_VERSION = 1;
const STORE = 'scheduled';

function openDB() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = (e) => {
      const db = e.target.result;
      if (!db.objectStoreNames.contains(STORE)) {
        const store = db.createObjectStore(STORE, { keyPath: 'notif_id' });
        store.createIndex('cycle_id', 'cycle_id', { unique: false });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function dbPut(record) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readwrite');
    tx.objectStore(STORE).put(record);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

async function dbGetByCycleId(cycleId) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readonly');
    const req = tx.objectStore(STORE).index('cycle_id').getAll(cycleId);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function dbDeleteByCycleId(cycleId) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readwrite');
    const store = tx.objectStore(STORE);
    const req = store.index('cycle_id').getAllKeys(cycleId);
    req.onsuccess = () => req.result.forEach(key => store.delete(key));
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

async function dbGetAll() {
  const db = await openDB();
  return new Promise((resolve) => {
    const tx = db.transaction(STORE, 'readonly');
    const req = tx.objectStore(STORE).getAll();
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => resolve([]);
  });
}

async function dbClear() {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readwrite');
    tx.objectStore(STORE).clear();
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

// ─── Service Worker ───────────────────────────────────────────────────────────
export async function registerServiceWorker() {
  if (!('serviceWorker' in navigator)) return null;
  if (_swRegistration) return _swRegistration;
  try {
    // Register via blob URL — no /sw.js file required
    const blob = new Blob([SW_CODE], { type: 'application/javascript' });
    const blobUrl = URL.createObjectURL(blob);
    _swRegistration = await navigator.serviceWorker.register(blobUrl, { scope: '/' });
    await navigator.serviceWorker.ready;
    return _swRegistration;
  } catch {
    return null;
  }
}

// ─── Permission ───────────────────────────────────────────────────────────────
export function getNotificationPermission() {
  if (!('Notification' in window)) return 'unsupported';
  return Notification.permission;
}

export async function requestNotificationPermission() {
  if (!('Notification' in window)) return 'unsupported';
  if (Notification.permission === 'granted') {
    await registerServiceWorker();
    return 'granted';
  }
  if (Notification.permission === 'denied') return 'denied';
  const result = await Notification.requestPermission();
  if (result === 'granted') {
    await registerServiceWorker();
  }
  return result;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────
function formatTime12h(timeStr) {
  if (!timeStr) return '';
  const [h, m] = timeStr.split(':').map(Number);
  const period = h >= 12 ? 'PM' : 'AM';
  const hour = h % 12 || 12;
  return `${hour}:${String(m).padStart(2, '0')} ${period}`;
}

function buildFireDate(dateStr, timeStr) {
  const [y, mo, d] = dateStr.split('-').map(Number);
  const [h, m] = (timeStr || '08:00').split(':').map(Number);
  return new Date(y, mo - 1, d, h, m, 0, 0).getTime();
}

function buildPayload(record) {
  const { peptide_name, cycle_name, time, notif_id } = record;
  return {
    title: cycle_name ? `${peptide_name} — ${cycle_name}` : peptide_name,
    body: `Your scheduled dose is at ${formatTime12h(time)}.`,
    icon: '/favicon.ico',
    tag: notif_id,
  };
}

// ─── Fire a single notification ───────────────────────────────────────────────
async function fireNotification(record) {
  if (Notification.permission !== 'granted') return;
  const payload = buildPayload(record);

  // Try via Service Worker message (works in background)
  try {
    const reg = _swRegistration || await navigator.serviceWorker.ready;
    if (reg?.active) {
      reg.active.postMessage({ type: 'SHOW_NOTIFICATION', ...payload });
      return;
    }
    await reg.showNotification(payload.title, { body: payload.body, icon: payload.icon, tag: payload.tag, renotify: true });
    return;
  } catch { /* fall through */ }

  // Fallback: direct Notification API
  try {
    new Notification(payload.title, { body: payload.body, icon: payload.icon, tag: payload.tag });
  } catch { /* silently ignore */ }
}

// ─── Schedule a single dose notification ─────────────────────────────────────
export function scheduleDoseNotification(record) {
  const { notif_id, date, time } = record;
  cancelDoseNotification(notif_id);

  const fireAt = buildFireDate(date, time || '08:00');
  const delay = fireAt - Date.now();
  if (delay <= 0) return;

  const timeoutId = setTimeout(() => {
    fireNotification(record);
    activeTimeouts.delete(notif_id);
  }, delay);

  activeTimeouts.set(notif_id, timeoutId);
}

// ─── Cancel a single dose notification ────────────────────────────────────────
export function cancelDoseNotification(notif_id) {
  const tid = activeTimeouts.get(notif_id);
  if (tid !== undefined) {
    clearTimeout(tid);
    activeTimeouts.delete(notif_id);
  }
}

// ─── Schedule ALL doses for a cycle ──────────────────────────────────────────
/**
 * doses: Array<{ date, time, peptide_name, cycle_name, dosage, unit, cycle_id, status }>
 */
export async function scheduleCycleNotifications(cycleId, doses) {
  if (Notification.permission !== 'granted') return;

  // Cancel & remove any existing notifications for this cycle first
  await cancelCycleNotifications(cycleId);

  const toSchedule = doses.filter(d => {
    if (['canceled', 'paused', 'logged'].includes(d.status)) return false;
    return buildFireDate(d.date, d.time || '08:00') > Date.now();
  });

  for (const dose of toSchedule) {
    const notif_id = `cycle-${cycleId}-${dose.date}-${(dose.time || '08:00').replace(':', '')}`;
    const record = {
      notif_id,
      cycle_id: cycleId,
      cycle_name: dose.cycle_name || null,
      peptide_name: dose.peptide_name,
      dosage: dose.dosage,
      unit: dose.unit || 'mcg',
      date: dose.date,
      time: dose.time || '08:00',
    };
    await dbPut(record);
    scheduleDoseNotification(record);
  }
}

// ─── Cancel ALL notifications for a cycle ────────────────────────────────────
export async function cancelCycleNotifications(cycleId) {
  const existing = await dbGetByCycleId(cycleId).catch(() => []);
  existing.forEach(r => cancelDoseNotification(r.notif_id));
  await dbDeleteByCycleId(cycleId).catch(() => {});
}

// ─── Cancel ALL notifications (global reset) ──────────────────────────────────
export async function cancelAllNotifications() {
  activeTimeouts.forEach(tid => clearTimeout(tid));
  activeTimeouts.clear();
  await dbClear().catch(() => {});
}

// ─── Restore notifications on app boot ────────────────────────────────────────
export async function restoreScheduledNotifications() {
  if (Notification.permission !== 'granted') return;
  await registerServiceWorker();
  const all = await dbGetAll().catch(() => []);
  all.forEach(record => {
    if (buildFireDate(record.date, record.time) > Date.now()) {
      scheduleDoseNotification(record);
    }
  });
}

// ─── Legacy stubs ─────────────────────────────────────────────────────────────
export function scheduleReminder() {}
export function cancelReminder() {}
export function scheduleAllReminders() {}