import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { CheckCircle2, ChevronRight, X } from 'lucide-react';

const FIELDS = [
  { key: 'sleep_quality',    label: 'Sleep Quality',   desc: 'How well did you sleep?',              emoji: '😴' },
  { key: 'recovery',         label: 'Recovery',         desc: 'How recovered do you feel?',          emoji: '💪' },
  { key: 'energy_level',     label: 'Energy',           desc: 'Overall energy today',                 emoji: '⚡' },
  { key: 'mood',             label: 'Mood',             desc: 'How are you feeling emotionally?',     emoji: '😊' },
  { key: 'stress',           label: 'Stress',           desc: '10 = very stressed',                   emoji: '😤' },
  { key: 'metabolism',       label: 'Metabolism',       desc: 'How does your body feel today?',       emoji: '🔥' },
  { key: 'hydration',        label: 'Hydration',        desc: 'How well hydrated are you?',           emoji: '💧' },
  { key: 'overall_wellness', label: 'Overall Wellness', desc: 'Your overall wellness rating today',   emoji: '🌟' },
];

function RatingBar({ value, onChange, isStress }) {
  return (
    <div className="flex gap-1.5 flex-wrap">
      {[1,2,3,4,5,6,7,8,9,10].map(n => {
        const active = value === n;
        const color = isStress
          ? (n <= 3 ? 'emerald' : n <= 6 ? 'amber' : 'red')
          : (n <= 3 ? 'red' : n <= 6 ? 'amber' : 'emerald');
        const colorMap = {
          emerald: active ? 'bg-emerald-500 text-white border-emerald-500' : 'border-emerald-200 text-emerald-600 hover:bg-emerald-50',
          amber:   active ? 'bg-amber-500 text-white border-amber-500'     : 'border-amber-200 text-amber-600 hover:bg-amber-50',
          red:     active ? 'bg-red-500 text-white border-red-500'         : 'border-red-200 text-red-600 hover:bg-red-50',
        };
        return (
          <button
            key={n}
            type="button"
            onClick={() => onChange(n)}
            className={cn(
              'w-9 h-9 rounded-xl border-2 text-sm font-bold transition-all',
              colorMap[color]
            )}
          >
            {n}
          </button>
        );
      })}
    </div>
  );
}

export default function DailyAssessmentModal({ open, onClose, onSubmit, isSaving, existingLog }) {
  const initial = FIELDS.reduce((acc, f) => {
    acc[f.key] = existingLog?.[f.key] ?? null;
    return acc;
  }, {});
  const [values, setValues] = useState(initial);
  const [step, setStep] = useState(0); // 0 = all visible on scroll
  const done = Object.values(values).filter(v => v != null).length;

  const handleSubmit = () => {
    const payload = { ...values };
    // Remove nulls
    Object.keys(payload).forEach(k => { if (payload[k] == null) delete payload[k]; });
    onSubmit(payload);
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto p-0">
        <div className="sticky top-0 bg-white border-b border-slate-100 px-6 py-4 z-10">
          <div className="flex items-center justify-between">
            <div>
              <DialogTitle className="text-base font-semibold text-slate-900">Daily Wellness Assessment</DialogTitle>
              <p className="text-xs text-slate-400 mt-0.5">{done}/{FIELDS.length} completed · ~30 seconds</p>
            </div>
            <button onClick={onClose} className="text-slate-400 hover:text-slate-600">
              <X className="w-5 h-5" />
            </button>
          </div>
          {/* Progress bar */}
          <div className="mt-3 h-1.5 bg-slate-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-teal-400 to-emerald-500 rounded-full transition-all"
              style={{ width: `${(done / FIELDS.length) * 100}%` }}
            />
          </div>
        </div>

        <div className="px-6 py-5 space-y-6">
          {FIELDS.map(f => (
            <div key={f.key}>
              <div className="flex items-center gap-2 mb-2">
                <span className="text-xl">{f.emoji}</span>
                <div>
                  <p className="text-sm font-semibold text-slate-800">{f.label}</p>
                  <p className="text-xs text-slate-400">{f.desc}</p>
                </div>
                {values[f.key] != null && (
                  <CheckCircle2 className="w-4 h-4 text-emerald-500 ml-auto shrink-0" />
                )}
              </div>
              <RatingBar
                value={values[f.key]}
                onChange={(v) => setValues(prev => ({ ...prev, [f.key]: v }))}
                isStress={f.key === 'stress'}
              />
            </div>
          ))}
        </div>

        <div className="sticky bottom-0 bg-white border-t border-slate-100 px-6 py-4">
          <Button
            onClick={handleSubmit}
            disabled={done < 4 || isSaving}
            className="w-full h-12 rounded-xl bg-gradient-to-r from-teal-500 to-emerald-600 hover:from-teal-600 hover:to-emerald-700 font-semibold text-white disabled:opacity-50"
          >
            {isSaving ? 'Saving…' : done < 4 ? `Rate ${4 - done} more to continue` : `Save Assessment · ${done} rated`}
            {!isSaving && done >= 4 && <ChevronRight className="w-4 h-4 ml-1" />}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}