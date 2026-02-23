import React from 'react';
import { format } from 'date-fns';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Syringe, Clock, Trash2, Pencil } from 'lucide-react';
import { cn } from '@/lib/utils';

export default function DayDetailSheet({ date, logs, scheduledReminders, onClose, onDelete }) {
  if (!date) return null;

  return (
    <Dialog open={!!date} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md bg-slate-900 border-slate-800 text-white">
        <DialogHeader>
          <DialogTitle className="text-white">
            {format(date, 'EEEE, MMMM d')}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 pt-2">
          {/* Logged doses */}
          {logs.length > 0 && (
            <div>
              <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Logged Doses</p>
              <div className="space-y-2">
                {logs.map((log, i) => (
                  <div key={i} className="bg-slate-800 rounded-xl px-4 py-3 flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-teal-500/20 flex items-center justify-center shrink-0">
                      <Syringe className="w-4 h-4 text-teal-400" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-white">{log.peptide_name}</p>
                      <p className="text-xs text-slate-400">{log.dosage} {log.unit}</p>
                      {log.time && (
                        <p className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                          <Clock className="w-3 h-3" />{log.time}
                        </p>
                      )}
                      {log.notes && <p className="text-xs text-slate-500 mt-0.5">{log.notes}</p>}
                    </div>
                    <Button
                      variant="ghost" size="icon"
                      onClick={() => onDelete && onDelete(log.id)}
                      className="h-8 w-8 text-slate-600 hover:text-red-400 shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Scheduled reminders for this day */}
          {scheduledReminders.length > 0 && (
            <div>
              <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Scheduled</p>
              <div className="space-y-2">
                {scheduledReminders.map((r, i) => (
                  <div key={i} className="bg-slate-800/60 border border-slate-700/50 rounded-xl px-4 py-3 flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-slate-700 flex items-center justify-center shrink-0">
                      <Clock className="w-4 h-4 text-slate-400" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-slate-300">{r.peptide_name}</p>
                      <p className="text-xs text-slate-500">{r.dosage} {r.unit} · {r.time}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {logs.length === 0 && scheduledReminders.length === 0 && (
            <p className="text-sm text-slate-500 text-center py-4">No doses logged or scheduled for this day.</p>
          )}
        </div>

        <Button
          variant="outline"
          onClick={onClose}
          className="w-full rounded-xl border-slate-700 text-slate-300 hover:text-white hover:bg-slate-800"
        >
          Close
        </Button>
      </DialogContent>
    </Dialog>
  );
}