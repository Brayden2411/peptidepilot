import React from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Check, Shield, Moon, Heart, Footprints, Activity, Brain } from 'lucide-react';
import { cn } from '@/lib/utils';

const permissionDetails = {
  apple_health: {
    title: 'Apple Health Permissions',
    subtitle: 'PeptideTrack would like to access the following data from Apple Health:',
    permissions: [
      { icon: Moon, label: 'Sleep Analysis', description: 'Sleep stages, duration, and quality', read: true, write: true },
      { icon: Heart, label: 'Heart Rate', description: 'Resting and active heart rate data', read: true, write: false },
      { icon: Footprints, label: 'Steps & Activity', description: 'Daily step count and activity rings', read: true, write: false },
      { icon: Activity, label: 'Recovery / HRV', description: 'Heart rate variability and readiness', read: true, write: false },
      { icon: Brain, label: 'Wellness Metrics', description: 'Write wellness logs back to Apple Health', read: false, write: true },
    ],
    note: 'This mirrors the NSHealthShareUsageDescription and NSHealthUpdateUsageDescription prompts required by HealthKit on device.',
    color: 'from-rose-500 to-pink-500',
    bgColor: 'bg-rose-50',
    textColor: 'text-rose-600'
  },
  samsung_health: {
    title: 'Samsung Health Permissions',
    subtitle: 'PeptideTrack would like to access the following data via Health Connect:',
    permissions: [
      { icon: Moon, label: 'Sleep Sessions', description: 'Sleep stages and duration', read: true, write: false },
      { icon: Heart, label: 'Heart Rate', description: 'Continuous heart rate measurements', read: true, write: false },
      { icon: Footprints, label: 'Steps', description: 'Daily step count and distance', read: true, write: false },
      { icon: Activity, label: 'Blood Oxygen', description: 'SpO2 / blood oxygen saturation', read: true, write: false },
      { icon: Brain, label: 'Stress Level', description: 'Stress score from Samsung sensors', read: true, write: false },
    ],
    note: 'On Android, Health Connect will display a system permission screen for each data type before access is granted.',
    color: 'from-indigo-500 to-purple-500',
    bgColor: 'bg-indigo-50',
    textColor: 'text-indigo-600'
  }
};

export default function PermissionsDialog({ open, onOpenChange, provider, onAllow }) {
  if (!provider || !permissionDetails[provider.id]) return null;

  const details = permissionDetails[provider.id];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md rounded-2xl p-0 overflow-hidden">
        {/* Header */}
        <div className={cn("bg-gradient-to-br p-6 text-white", details.color)}>
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center">
              <provider.icon className="w-5 h-5 text-white" />
            </div>
            <div>
              <DialogTitle className="text-white text-lg">{details.title}</DialogTitle>
            </div>
          </div>
          <DialogDescription className="text-white/80 text-sm mt-1">
            {details.subtitle}
          </DialogDescription>
        </div>

        {/* Permissions List */}
        <div className="p-6 space-y-3">
          {details.permissions.map((perm, idx) => (
            <div key={idx} className="flex items-start gap-3">
              <div className={cn("w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0", details.bgColor)}>
                <perm.icon className={cn("w-4 h-4", details.textColor)} />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium text-slate-900">{perm.label}</span>
                  <div className="flex gap-1">
                    {perm.read && (
                      <span className="text-xs bg-emerald-50 text-emerald-600 px-1.5 py-0.5 rounded">Read</span>
                    )}
                    {perm.write && (
                      <span className="text-xs bg-amber-50 text-amber-600 px-1.5 py-0.5 rounded">Write</span>
                    )}
                  </div>
                </div>
                <p className="text-xs text-slate-500">{perm.description}</p>
              </div>
              <Check className="w-4 h-4 text-emerald-500 flex-shrink-0 mt-2" />
            </div>
          ))}
        </div>

        {/* Privacy Note */}
        <div className="px-6 pb-4">
          <div className="flex items-start gap-2 bg-slate-50 rounded-xl p-3">
            <Shield className="w-4 h-4 text-slate-400 flex-shrink-0 mt-0.5" />
            <p className="text-xs text-slate-500">{details.note}</p>
          </div>
        </div>

        {/* Actions */}
        <div className="px-6 pb-6 flex gap-3">
          <Button variant="outline" className="flex-1 rounded-xl" onClick={() => onOpenChange(false)}>
            Don't Allow
          </Button>
          <Button
            className={cn("flex-1 rounded-xl bg-gradient-to-r text-white", details.color)}
            onClick={onAllow}
          >
            Allow Access
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}