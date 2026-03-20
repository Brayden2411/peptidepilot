import { useState, useEffect, useCallback } from 'react';
import { base44 } from '@/api/base44Client';

export function useGoogleCalendar() {
  const [connected, setConnected] = useState(false);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);

  const checkStatus = useCallback(async () => {
    setLoading(true);
    try {
      const res = await base44.functions.invoke('googleCalendarSync', { action: 'status' });
      setConnected(res.data?.connected === true);
    } catch {
      setConnected(false);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    checkStatus();
    // Also check after oauth redirect
    const params = new URLSearchParams(window.location.search);
    if (params.get('gcal_connected') === '1') {
      // Trigger full sync after connection
      triggerFullSync();
      // Clean up URL
      const newUrl = window.location.pathname;
      window.history.replaceState({}, '', newUrl);
    }
  }, []);

  const triggerFullSync = useCallback(async () => {
    setSyncing(true);
    try {
      await base44.functions.invoke('googleCalendarSync', { action: 'full_sync' });
      setConnected(true);
    } catch (e) {
      console.error('Full sync failed:', e);
    } finally {
      setSyncing(false);
    }
  }, []);

  const disconnect = useCallback(async () => {
    await base44.functions.invoke('googleCalendarDisconnect', {});
    setConnected(false);
  }, []);

  // Call when a new cycle/log is created
  const syncCreate = useCallback(async (log_id) => {
    if (!connected) return;
    try {
      await base44.functions.invoke('googleCalendarSync', { action: 'create', log_id });
    } catch (e) {
      console.error('GCal create sync failed:', e);
    }
  }, [connected]);

  // Call when a cycle is deleted
  const syncDeleteCycle = useCallback(async (cycle_id) => {
    if (!connected) return;
    try {
      await base44.functions.invoke('googleCalendarSync', { action: 'delete_cycle', cycle_id });
    } catch (e) {
      console.error('GCal delete cycle sync failed:', e);
    }
  }, [connected]);

  // Call when a log is deleted or canceled
  const syncDeleteLog = useCallback(async (log_id) => {
    if (!connected) return;
    try {
      // Get event map for this log
      await base44.functions.invoke('googleCalendarSync', { action: 'delete', log_id });
    } catch (e) {
      console.error('GCal delete log sync failed:', e);
    }
  }, [connected]);

  return { connected, loading, syncing, checkStatus, triggerFullSync, disconnect, syncCreate, syncDeleteCycle, syncDeleteLog };
}