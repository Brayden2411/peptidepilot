import React, { useState } from 'react';
import { Bell, BellOff, AlertCircle } from 'lucide-react';
import { Switch } from '@/components/ui/switch';
import { requestNotificationPermission, getNotificationPermission } from './useNotificationScheduler';

export default function NotificationToggle({ enabled, onChange }) {
  const [permState, setPermState] = React.useState(getNotificationPermission());

  const handleToggle = async (newVal) => {
    if (newVal && permState !== 'granted') {
      const result = await requestNotificationPermission();
      setPermState(result);
      if (result !== 'granted') return;
    }
    onChange(newVal);
  };

  const isDenied = permState === 'denied';

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between bg-slate-800 rounded-xl px-4 py-3">
        <div className="flex items-center gap-3">
          {enabled && !isDenied
            ? <Bell className="w-4 h-4 text-teal-400" />
            : <BellOff className="w-4 h-4 text-slate-500" />}
          <div>
            <p className="text-sm font-medium text-slate-200">Notifications</p>
            <p className="text-xs text-slate-500">Receive reminders for each scheduled dose.</p>
          </div>
        </div>
        <Switch checked={enabled && !isDenied} onCheckedChange={handleToggle} disabled={isDenied} />
      </div>
      {isDenied && (
        <div className="flex items-center gap-2 px-1">
          <AlertCircle className="w-3.5 h-3.5 text-amber-400 shrink-0" />
          <p className="text-xs text-amber-400">Notifications are disabled. You can enable them in Settings.</p>
        </div>
      )}
    </div>
  );
}