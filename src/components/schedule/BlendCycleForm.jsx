/**
 * Blend-mode form for CycleBuilder.
 * Mirrors the peptide form but replaces the peptide selector with a blend picker.
 * No dosage/unit fields — those are per-peptide at log time.
 */
import React, { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { format, addWeeks, parseISO } from 'date-fns';
import { Layers, Zap } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { cn } from '@/lib/utils';
import { Switch } from '@/components/ui/switch';
import { formatBlendPeptides } from '@/components/blend/blendUtils';
import { generateDoseDates } from './CycleBuilder';
import NotificationToggle from './NotificationToggle';

const CYCLE_LENGTHS = [
  { label: '4 Weeks', value: 4 },
  { label: '6 Weeks', value: 6 },
  { label: '8 Weeks', value: 8 },
  { label: 'Custom', value: 0 },
];

const FREQUENCIES = [
  { label: 'Daily', value: 'daily' },
  { label: 'Every Other Day', value: 'every_other_day' },
  { label: 'Weekly', value: 'weekly' },
  { label: 'Custom (every X days)', value: 'custom' },
];

const todayStr = format(new Date(), 'yyyy-MM-dd');

const emptyBlendForm = {
  cycle_name: '',
  blend_id: '',
  cycle_length_weeks: 6,
  custom_weeks: '',
  frequency: 'daily',
  custom_every_days: 2,
  start_date: todayStr,
  time: '08:00',
  notes: '',
  notifications_enabled: true,
  peptideDoses: {}, // { peptide_name: { dosage: string, unit: string } }
};

// Encode peptide doses into the notes field for storage
// Format: blend:<id>|BPC-157:250mcg,TB-500:2mg
export function encodeBlenNotes(blendId, peptideDoses) {
  const parts = Object.entries(peptideDoses)
    .map(([name, d]) => `${name}:${d.dosage || ''}${d.unit || 'mcg'}`)
    .join(',');
  return `blend:${blendId}|${parts}`;
}

// Parse encoded notes back to peptideDoses map
export function decodeBlenNotes(notes) {
  if (!notes?.startsWith('blend:')) return null;
  const [blendPart, dosesPart] = notes.slice(6).split('|');
  if (!dosesPart) return { blendId: blendPart, peptideDoses: {} };
  const peptideDoses = {};
  dosesPart.split(',').forEach(entry => {
    const match = entry.match(/^(.+):(\d+\.?\d*)(mcg|mg|IU)$/);
    if (match) peptideDoses[match[1]] = { dosage: match[2], unit: match[3] };
  });
  return { blendId: blendPart, peptideDoses };
}

export default function BlendCycleForm({ onCreateCycle, isCreating, createError, createSuccess }) {
  const [form, setForm] = React.useState(emptyBlendForm);
  const [showPreview, setShowPreview] = React.useState(false);
  const [validationError, setValidationError] = React.useState('');

  const { data: blends = [] } = useQuery({
    queryKey: ['blends'],
    queryFn: () => base44.entities.Blend.list('-created_date', 50),
    staleTime: 30_000,
  });

  const selectedBlend = blends.find(b => b.id === form.blend_id);

  const effectiveWeeks = form.cycle_length_weeks === 0
    ? parseInt(form.custom_weeks) || 0
    : form.cycle_length_weeks;

  const endDate = form.start_date && effectiveWeeks > 0
    ? format(addWeeks(parseISO(form.start_date), effectiveWeeks), 'yyyy-MM-dd')
    : null;

  const doseDates = useMemo(() => {
    if (!endDate) return [];
    return generateDoseDates({
      start_date: form.start_date,
      end_date: endDate,
      frequency: form.frequency,
      custom_every_days: form.custom_every_days,
    });
  }, [form.start_date, endDate, form.frequency, form.custom_every_days]);

  const freqLabel = {
    daily: 'Daily',
    every_other_day: 'Every Other Day',
    weekly: 'Weekly',
    custom: `Every ${form.custom_every_days} Days`,
  }[form.frequency];

  const isFormValid = form.blend_id && effectiveWeeks >= 1 && form.start_date && form.time;

  const handlePreview = (e) => {
    e.preventDefault();
    setValidationError('');
    if (!form.blend_id) { setValidationError('Please select a blend.'); return; }
    if (effectiveWeeks < 1) { setValidationError('Please select a cycle duration.'); return; }
    if (!form.start_date) { setValidationError('Please select a start date.'); return; }
    if (!form.time) { setValidationError('Please select a dose time.'); return; }
    setShowPreview(true);
  };

  const handleConfirm = async () => {
    setValidationError('');
    // Encode peptide doses into notes for storage and retrieval
    const encodedNotes = encodeBlenNotes(form.blend_id, form.peptideDoses);
    await onCreateCycle({
      ...form,
      peptide_name: selectedBlend?.name || '',
      blend_id: form.blend_id,
      blend_peptides: selectedBlend?.peptides || [],
      cycle_length_weeks: effectiveWeeks,
      end_date: endDate,
      dosage: 1,
      unit: 'mcg',
      custom_every_days: form.frequency === 'custom' ? parseInt(form.custom_every_days) : undefined,
      doseDates,
      notifications_enabled: form.notifications_enabled,
      isBlend: true,
      // Store encoded doses in notes — decoded at log time
      notes: encodedNotes,
    });
    setForm(emptyBlendForm);
    setShowPreview(false);
  };

  if (!showPreview) {
    return (
      <form onSubmit={handlePreview} className="space-y-4">
        {validationError && (
          <div className="bg-red-950/40 border border-red-700/50 rounded-xl px-4 py-3 text-sm text-red-300">
            {validationError}
          </div>
        )}
        {createError && (
          <div className="bg-red-950/40 border border-red-700/50 rounded-xl px-4 py-3 text-sm text-red-300">
            Unable to create cycle. Please try again.
          </div>
        )}

        {/* Cycle Name */}
        <div className="space-y-1.5">
          <Label className="text-slate-300 text-sm">Cycle Name (optional)</Label>
          <Input value={form.cycle_name} onChange={e => setForm(f => ({ ...f, cycle_name: e.target.value }))}
            placeholder="e.g. Summer Recovery Blend"
            className="bg-slate-800 border-slate-700 text-white rounded-xl placeholder:text-slate-500" />
        </div>

        {/* Blend Selector */}
        <div className="space-y-1.5">
          <Label className="text-slate-300 text-sm">Blend</Label>
          <Select value={form.blend_id} onValueChange={v => setForm(f => ({ ...f, blend_id: v }))}>
            <SelectTrigger className="bg-slate-800 border-slate-700 text-white rounded-xl">
              <SelectValue placeholder="Select a blend..." />
            </SelectTrigger>
            <SelectContent className="bg-slate-800 border-slate-700 text-white">
              {blends.length === 0 && (
                <SelectItem value="_none" disabled className="text-slate-500">No blends found</SelectItem>
              )}
              {blends.map(b => (
                <SelectItem key={b.id} value={b.id} className="focus:bg-slate-700">
                  <div className="flex flex-col">
                    <span>{b.name}</span>
                    <span className="text-xs text-slate-400">{formatBlendPeptides(b)}</span>
                  </div>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {selectedBlend && (
            <div className="flex items-center gap-2 bg-teal-500/10 border border-teal-500/20 rounded-xl px-3 py-2">
              <Layers className="w-3.5 h-3.5 text-teal-400 shrink-0" />
              <p className="text-xs text-teal-300">{formatBlendPeptides(selectedBlend)}</p>
            </div>
          )}
        </div>

        {/* Per-peptide dosages */}
        {selectedBlend && selectedBlend.peptides?.length > 0 && (
          <div className="space-y-2">
            <Label className="text-slate-300 text-sm">Dosages per Peptide</Label>
            {selectedBlend.peptides.map(peptide => {
              const doseInfo = form.peptideDoses[peptide] || { dosage: '', unit: 'mcg' };
              return (
                <div key={peptide} className="bg-slate-800 rounded-xl px-3 py-2.5">
                  <p className="text-xs font-medium text-slate-300 mb-2">{peptide}</p>
                  <div className="grid grid-cols-2 gap-2">
                    <Input
                      type="number" step="0.1" min="0"
                      placeholder="Dose"
                      value={doseInfo.dosage}
                      onChange={e => setForm(f => ({
                        ...f,
                        peptideDoses: { ...f.peptideDoses, [peptide]: { ...doseInfo, dosage: e.target.value } }
                      }))}
                      className="bg-slate-700 border-slate-600 text-white rounded-lg h-8 text-sm"
                    />
                    <Select
                      value={doseInfo.unit}
                      onValueChange={v => setForm(f => ({
                        ...f,
                        peptideDoses: { ...f.peptideDoses, [peptide]: { ...doseInfo, unit: v } }
                      }))}
                    >
                      <SelectTrigger className="bg-slate-700 border-slate-600 text-white rounded-lg h-8 text-sm"><SelectValue /></SelectTrigger>
                      <SelectContent className="bg-slate-800 border-slate-700 text-white">
                        <SelectItem value="mcg" className="focus:bg-slate-700">mcg</SelectItem>
                        <SelectItem value="mg" className="focus:bg-slate-700">mg</SelectItem>
                        <SelectItem value="IU" className="focus:bg-slate-700">IU</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Cycle Length */}
        <div className="space-y-1.5">
          <Label className="text-slate-300 text-sm">Cycle Length</Label>
          <div className="grid grid-cols-4 gap-2">
            {CYCLE_LENGTHS.map(opt => (
              <button key={opt.value} type="button"
                onClick={() => setForm(f => ({ ...f, cycle_length_weeks: opt.value }))}
                className={cn('py-2 rounded-xl text-xs font-medium transition-all',
                  form.cycle_length_weeks === opt.value ? 'bg-teal-500 text-white' : 'bg-slate-800 text-slate-400 hover:bg-slate-700'
                )}>{opt.label}</button>
            ))}
          </div>
          {form.cycle_length_weeks === 0 && (
            <Input type="number" min="1" max="52" value={form.custom_weeks}
              onChange={e => setForm(f => ({ ...f, custom_weeks: e.target.value }))}
              placeholder="Number of weeks"
              className="bg-slate-800 border-slate-700 text-white rounded-xl" />
          )}
        </div>

        {/* Frequency */}
        <div className="space-y-1.5">
          <Label className="text-slate-300 text-sm">Frequency</Label>
          <Select value={form.frequency} onValueChange={v => setForm(f => ({ ...f, frequency: v }))}>
            <SelectTrigger className="bg-slate-800 border-slate-700 text-white rounded-xl"><SelectValue /></SelectTrigger>
            <SelectContent className="bg-slate-800 border-slate-700 text-white">
              {FREQUENCIES.map(opt => <SelectItem key={opt.value} value={opt.value} className="focus:bg-slate-700">{opt.label}</SelectItem>)}
            </SelectContent>
          </Select>
          {form.frequency === 'custom' && (
            <div className="flex items-center gap-2">
              <span className="text-slate-400 text-sm">Every</span>
              <Input type="number" min="1" max="30" value={form.custom_every_days}
                onChange={e => setForm(f => ({ ...f, custom_every_days: e.target.value }))}
                className="w-20 bg-slate-800 border-slate-700 text-white rounded-xl" />
              <span className="text-slate-400 text-sm">days</span>
            </div>
          )}
        </div>

        {/* Start Date + Time */}
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label className="text-slate-300 text-sm">Start Date</Label>
            <Input type="date" value={form.start_date}
              onChange={e => setForm(f => ({ ...f, start_date: e.target.value }))}
              className="bg-slate-800 border-slate-700 text-white rounded-xl" required />
          </div>
          <div className="space-y-1.5">
            <Label className="text-slate-300 text-sm">Dose Time</Label>
            <Input type="time" value={form.time}
              onChange={e => setForm(f => ({ ...f, time: e.target.value }))}
              className="bg-slate-800 border-slate-700 text-white rounded-xl" />
          </div>
        </div>

        {endDate && (
          <div className="bg-slate-800 rounded-xl px-4 py-3 flex items-center justify-between text-sm">
            <span className="text-slate-400">Auto-calculated end date</span>
            <span className="text-teal-400 font-medium">{format(parseISO(endDate), 'MMM d, yyyy')}</span>
          </div>
        )}

        {/* Notes */}
        <div className="space-y-1.5">
          <Label className="text-slate-300 text-sm">Notes (optional)</Label>
          <Input value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))}
            placeholder="Any notes about this cycle..."
            className="bg-slate-800 border-slate-700 text-white rounded-xl placeholder:text-slate-500" />
        </div>

        <NotificationToggle enabled={form.notifications_enabled} onChange={v => setForm(f => ({ ...f, notifications_enabled: v }))} />

        <Button type="submit" disabled={!isFormValid}
          className="w-full rounded-xl bg-teal-500 hover:bg-teal-600 text-slate-950 font-semibold">
          Preview Cycle →
        </Button>
      </form>
    );
  }

  // Preview
  return (
    <div className="space-y-4">
      <div className="bg-teal-500/10 border border-teal-500/30 rounded-2xl p-5">
        <div className="flex items-center gap-2 mb-3">
          <Zap className="w-4 h-4 text-teal-400" />
          <p className="text-slate-200 font-semibold text-sm">Blend Cycle Preview</p>
        </div>
        <p className="text-slate-400 text-sm leading-relaxed mb-1">
          <span className="text-teal-400 font-bold">{doseDates.length} scheduled doses</span> for{' '}
          <span className="text-slate-200 font-medium">{selectedBlend?.name}</span>
        </p>
        {selectedBlend && (
          <div className="mb-4">
            {selectedBlend.peptides?.map(p => {
              const d = form.peptideDoses[p];
              return (
                <p key={p} className="text-xs text-slate-500">
                  {p}{d?.dosage ? `: ${d.dosage}${d.unit}` : ''}
                </p>
              );
            })}
          </div>
        )}
        <div className="grid grid-cols-2 gap-3 text-xs">
          <div className="bg-slate-800 rounded-xl p-3"><p className="text-slate-500 mb-0.5">Frequency</p><p className="text-slate-200 font-medium">{freqLabel}</p></div>
          <div className="bg-slate-800 rounded-xl p-3"><p className="text-slate-500 mb-0.5">Duration</p><p className="text-slate-200 font-medium">{effectiveWeeks} weeks</p></div>
          <div className="bg-slate-800 rounded-xl p-3"><p className="text-slate-500 mb-0.5">Time</p><p className="text-slate-200 font-medium">{form.time}</p></div>
          <div className="bg-slate-800 rounded-xl p-3"><p className="text-slate-500 mb-0.5">Total Doses</p><p className="text-teal-400 font-bold">{doseDates.length}</p></div>
        </div>
      </div>

      {createSuccess && <div className="bg-emerald-950/40 border border-emerald-700/50 rounded-xl px-4 py-3 text-sm text-emerald-300">✓ Blend cycle created and added to your calendar.</div>}
      {createError && <div className="bg-red-950/40 border border-red-700/50 rounded-xl px-4 py-3 text-sm text-red-300">Unable to create cycle. Please try again.</div>}

      <div className="flex gap-3">
        <Button type="button" onClick={() => setShowPreview(false)}
          className="flex-1 rounded-xl bg-slate-800 text-slate-200 border border-slate-700 hover:bg-slate-700">← Back</Button>
        <Button type="button" onClick={handleConfirm} disabled={isCreating}
          className="flex-1 rounded-xl bg-teal-500 hover:bg-teal-600 text-slate-950 font-semibold">
          {isCreating ? 'Creating…' : `Confirm & Create ${doseDates.length} Doses`}
        </Button>
      </div>
    </div>
  );
}