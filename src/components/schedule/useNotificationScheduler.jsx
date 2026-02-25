/**
 * Cycle Schedule Notification Scheduler — Web-only implementation
 *
 * Architecture:
 *  - Permission: requested via user gesture (toggle)
 *  - Scheduling: per-dose setTimeout for in-session delivery, IndexedDB for persistence
 *  - Background: Service Worker posts showNotification() via registration.showNotification()
 *  - Persistence: All scheduled notifications stored in IndexedDB (key: cycle_id + date)
 *  - Lifecycle: cancel/reschedule on every cycle mutation
 */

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

async function dbDeleteByCycleId(cycleId) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readwrite');
    const store = tx.objectStore(STORE);
    const idx = store.index('cycle_id');
    const req = idx.getAllKeys(cycleId);
    req.onsuccess = () => {
      req.result.forEach(key => store.delete(key));
    };
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

async function dbGetByCycleId(cycleId) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readonly');
    const idx = tx.objectStore(STORE).index('cycle_id');
    const req = idx.getAll(cycleId);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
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

// ─── In-memory timeout map (key: notif_id → timeoutId) ──────────────────────
const activeTimeouts = new Map();

// ─── Service Worker Registration ─────────────────────────────────────────────
export async function registerServiceWorker() {
  if (!('serviceWorker' in navigator)) return null;
  try {
    // Try to register sw.js; if it 404s, we fall back to direct Notification API
    const reg = await navigator.serviceWorker.register('/sw.js');
    return reg;
  } catch {
    return null;
  }
}

// ─── Permission ───────────────────────────────────────────────────────────────
export function getNotificationPermission() {
  if (!('Notification' in window)) return 'unsupported';
  return Notification.permission;
}

/**
 * Request notification permission. Must be called from a user-gesture handler.
 * Returns: 'granted' | 'denied' | 'default' | 'unsupported'
 */
export async function requestNotificationPermission() {
  if (!('Notification' in window)) return 'unsupported';
  if (Notification.permission === 'granted') return 'granted';
  if (Notification.permission === 'denied') return 'denied';
  const result = await Notification.requestPermission();
  if (result === 'granted') {
    await registerServiceWorker();
  }
  return result;
}

// ─── Fire a single notification ───────────────────────────────────────────────
async function fireNotification({ peptide_name, cycle_name, dosage, unit, time, notif_id, cycle_id }) {
  if (Notification.permission !== 'granted') return;

  const title = cycle_name
    ? `${peptide_name} — ${cycle_name}`
    : peptide_name;
  const body = `Your scheduled dose is at ${formatTime12h(time)}.`;
  const tag = notif_id;
  const icon = '/favicon.ico';

  // Prefer SW showNotification (works in background)
  try {
    const reg = await navigator.serviceWorker.ready;
    await reg.showNotification(title, { body, tag, icon, renotify: true, data: { cycle_id } });
    return;
  } catch {
    // SW not available — fall back to direct
  }

  try {
    new Notification(title, { body, tag, icon });
  } catch {
    // Silently ignore if notifications are blocked post-grant
  }
}

function formatTime12h(timeStr) {
  if (!timeStr) return '';
  const [h, m] = timeStr.split(':').map(Number);
  const period = h >= 12 ? 'PM' : 'AM';
  const hour = h % 12 || 12;
  return `${hour}:${String(m).padStart(2, '0')} ${period}`;
}

// ─── Schedule a single dose notification ─────────────────────────────────────
/**
 * dose: { notif_id, cycle_id, peptide_name, dosage, unit, date, time }
 * date: 'yyyy-MM-dd', time: 'HH:MM'
 */
export function scheduleDoseNotification(dose) {
  const { notif_id, date, time } = dose;

  // Cancel any existing timeout for this id
  cancelDoseNotification(notif_id);

  const fireAt = buildFireDate(date, time);
  const now = Date.now();
  const delay = fireAt - now;

  // Only schedule future notifications
  if (delay <= 0) return;

  const timeoutId = setTimeout(() => {
    fireNotification(dose);
    activeTimeouts.delete(notif_id);
  }, delay);

  activeTimeouts.set(notif_id, timeoutId);
}

function buildFireDate(dateStr, timeStr) {
  const [y, mo, d] = dateStr.split('-').map(Number);
  const [h, m] = timeStr.split(':').map(Number);
  return new Date(y, mo - 1, d, h, m, 0, 0).getTime();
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
 * doses: Array<{ date, time, peptide_name, dosage, unit, cycle_id, status }>
 * Generates a notif_id per dose, persists to IndexedDB, schedules timeouts.
 */
export async function scheduleCycleNotifications(cycleId, doses) {
  if (Notification.permission !== 'granted') return;

  // First, cancel & remove any existing notifications for this cycle
  await cancelCycleNotifications(cycleId);

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const toSchedule = doses.filter(d => {
    if (d.status === 'canceled' || d.status === 'paused' || d.status === 'logged') return false;
    const fireAt = buildFireDate(d.date, d.time || '08:00');
    return fireAt > Date.now();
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
  // Cancel in-memory timeouts
  const existing = await dbGetByCycleId(cycleId).catch(() => []);
  existing.forEach(r => cancelDoseNotification(r.notif_id));

  // Remove from IndexedDB
  await dbDeleteByCycleId(cycleId).catch(() => {});
}

// ─── Cancel ALL notifications (global reset) ──────────────────────────────────
export async function cancelAllNotifications() {
  activeTimeouts.forEach(tid => clearTimeout(tid));
  activeTimeouts.clear();
  await dbClear().catch(() => {});
}

// ─── Restore notifications on app boot ────────────────────────────────────────
/**
 * Called once on app load: reads IndexedDB, reschedules future doses.
 */
export async function restoreScheduledNotifications() {
  if (Notification.permission !== 'granted') return;
  const db = await openDB().catch(() => null);
  if (!db) return;

  const all = await new Promise((resolve) => {
    const tx = db.transaction(STORE, 'readonly');
    const req = tx.objectStore(STORE).getAll();
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => resolve([]);
  });

  all.forEach(record => {
    const fireAt = buildFireDate(record.date, record.time);
    if (fireAt > Date.now()) {
      scheduleDoseNotification(record);
    }
  });
}

// ─── Legacy helpers (keep backwards-compat with existing reminder list) ───────
export function scheduleReminder() {}
export function cancelReminder() {}
export function scheduleAllReminders() {}