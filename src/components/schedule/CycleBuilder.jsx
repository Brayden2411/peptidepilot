import React, { useState, useMemo } from 'react';
import { format, addWeeks, addDays, parseISO } from 'date-fns';
import { requestNotificationPermission, getNotificationPermission } from './useNotificationScheduler';
import { Plus, ChevronDown, Zap, Bell, BellOff, AlertCircle, Pill, Layers } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { cn } from '@/lib/utils';
import MedicalDisclaimer from '../legal/MedicalDisclaimer';
import PeptideSelector from '../peptide/PeptideSelector';
import BlendCycleForm from './BlendCycleForm';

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

const emptyForm = {
  cycle_name: '',
  peptide_name: '',
  cycle_length_weeks: 6,
  custom_weeks: '',
  frequency: 'daily',
  custom_every_days: 2,
  start_date: todayStr,
  dosage: '',
  unit: 'mcg',
  time: '08:00',
  notes: '',
  notifications_enabled: true,
};

// Pure function: generate all scheduled dose dates for a cycle
export function generateDoseDates({ start_date, end_date, frequency, custom_every_days }) {
  if (!start_date || !end_date) return [];
  const start = parseISO(start_date);
  const end = parseISO(end_date);
  const dates = [];

  if (frequency === 'daily') {
    let d = start;
    while (d <= end) { dates.push(format(d, 'yyyy-MM-dd')); d = addDays(d, 1); }
  } else if (frequency === 'every_other_day') {
    let d = start;
    while (d <= end) { dates.push(format(d, 'yyyy-MM-dd')); d = addDays(d, 2); }
  } else if (frequency === 'weekly') {
    let d = start;
    while (d <= end) { dates.push(format(d, 'yyyy-MM-dd')); d = addDays(d, 7); }
  } else if (frequency === 'custom') {
    const step = parseInt(custom_every_days) || 2;
    let d = start;
    while (d <= end) { dates.push(format(d, 'yyyy-MM-dd')); d = addDays(d, step); }
  }
  return dates;
}

function NotificationToggle({ enabled, onChange }) {
  const [permState, setPermState] = React.useState(getNotificationPermission());

  const handleToggle = async (newVal) => {
    if (newVal && permState !== 'granted') {
      const result = await requestNotificationPermission();
      setPermState(result);
      if (result === 'denied') {
        // Don't enable — show message
        return;
      }
      if (result !== 'granted') {
        // Browser didn't grant (e.g. default dismissed)
        return;
      }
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
        <Switch
          checked={enabled && !isDenied}
          onCheckedChange={handleToggle}
          disabled={isDenied}
        />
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

export default function CycleBuilder({ onCreateCycle, isCreating, createError, createSuccess, forceExpand, onExpandChange, inlineMode = false, prefillPeptide = '', prefillDosage = '', prefillUnit = 'mcg', prefillTime = '' }) {
  const [expanded, setExpanded] = useState(inlineMode);
  const [mode, setMode] = useState('peptide'); // 'peptide' | 'blend'

  React.useEffect(() => {
    if (forceExpand) {
      setExpanded(true);
      onExpandChange?.(false);
    }
  }, [forceExpand]);

  const [form, setForm] = useState(() => ({
    ...emptyForm,
    peptide_name: prefillPeptide || emptyForm.peptide_name,
    dosage: prefillDosage || emptyForm.dosage,
    unit: prefillUnit || emptyForm.unit,
    time: prefillTime || emptyForm.time,
  }));
  const [showPreview, setShowPreview] = useState(false);
  const [validationError, setValidationError] = useState('');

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

  const isFormValid = form.peptide_name && form.dosage && effectiveWeeks >= 1 && form.start_date && form.time;

  const handlePreview = (e) => {
    e.preventDefault();
    setValidationError('');
    if (!form.peptide_name) { setValidationError('Please select a peptide.'); return; }
    if (!form.dosage) { setValidationError('Please enter a dosage.'); return; }
    if (effectiveWeeks < 1) { setValidationError('Please select a cycle duration.'); return; }
    if (!form.start_date) { setValidationError('Please select a start date.'); return; }
    if (!form.time) { setValidationError('Please select a dose time.'); return; }
    setShowPreview(true);
  };

  const handleConfirm = async () => {
    setValidationError('');
    await onCreateCycle({
      ...form,
      cycle_length_weeks: effectiveWeeks,
      end_date: endDate,
      dosage: parseFloat(form.dosage),
      custom_every_days: form.frequency === 'custom' ? parseInt(form.custom_every_days) : undefined,
      doseDates,
      notifications_enabled: form.notifications_enabled,
    });
    setForm(emptyForm);
    setShowPreview(false);
    setExpanded(false);
  };

  if (inlineMode) {
    // When embedded in the unified builder, skip the outer card + toggle button
    return (
      <div>
        {/* Mode Toggle */}
        <div className="flex gap-2 px-5 pt-4 pb-2">
          <button type="button" onClick={() => setMode('peptide')}
            className={cn('flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-semibold transition-all',
              mode === 'peptide' ? 'bg-violet-600/20 text-violet-300 border border-violet-600/40' : 'bg-slate-800 text-slate-400 hover:bg-slate-700 border border-transparent'
            )}>
            <Pill className="w-4 h-4" /> Add Peptide
          </button>
          <button type="button" onClick={() => setMode('blend')}
            className={cn('flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-semibold transition-all',
              mode === 'blend' ? 'bg-teal-500/20 text-teal-300 border border-teal-500/40' : 'bg-slate-800 text-slate-400 hover:bg-slate-700 border border-transparent'
            )}>
            <Layers className="w-4 h-4" /> Add Blend
          </button>
        </div>

        {mode === 'blend' && (
          <div className="px-5 pb-5">
            <BlendCycleForm
              onCreateCycle={onCreateCycle}
              isCreating={isCreating}
              createError={createError}
              createSuccess={createSuccess}
            />
          </div>
        )}

        {mode === 'peptide' && !showPreview && (
          <form onSubmit={handlePreview} className="px-5 pb-5 space-y-4 pt-4">
            <MedicalDisclaimer compact />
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
            <div className="space-y-1.5">
              <Label className="text-slate-300 text-sm">Cycle Name (optional)</Label>
              <Input value={form.cycle_name} onChange={e => setForm(f => ({ ...f, cycle_name: e.target.value }))}
                placeholder="e.g. Summer Recovery Cycle"
                className="bg-slate-800 border-slate-700 text-white rounded-xl placeholder:text-slate-500" />
            </div>
            <div className="space-y-1.5">
              <Label className="text-slate-300 text-sm">Peptide</Label>
              <PeptideSelector
                value={form.peptide_name}
                onChange={(v) => setForm(f => ({ ...f, peptide_name: v }))}
                placeholder="Search peptide..."
              />
            </div>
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
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-slate-300 text-sm">Dosage</Label>
                <Input type="number" step="0.1" min="0" value={form.dosage}
                  onChange={e => setForm(f => ({ ...f, dosage: e.target.value }))}
                  className="bg-slate-800 border-slate-700 text-white rounded-xl" required />
              </div>
              <div className="space-y-1.5">
                <Label className="text-slate-300 text-sm">Unit</Label>
                <Select value={form.unit} onValueChange={v => setForm(f => ({ ...f, unit: v }))}>
                  <SelectTrigger className="bg-slate-800 border-slate-700 text-white rounded-xl"><SelectValue /></SelectTrigger>
                  <SelectContent className="bg-slate-800 border-slate-700 text-white">
                    <SelectItem value="mcg" className="focus:bg-slate-700">mcg</SelectItem>
                    <SelectItem value="mg" className="focus:bg-slate-700">mg</SelectItem>
                    <SelectItem value="IU" className="focus:bg-slate-700">IU</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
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
        )}
        {mode === 'peptide' && showPreview && (
          <div className="px-5 pb-5 pt-4 space-y-4">
            <div className="bg-teal-500/10 border border-teal-500/30 rounded-2xl p-5">
              <div className="flex items-center gap-2 mb-3">
                <Zap className="w-4 h-4 text-teal-400" />
                <p className="text-slate-200 font-semibold text-sm">Cycle Preview</p>
              </div>
              <p className="text-slate-400 text-sm leading-relaxed mb-4">
                <span className="text-teal-400 font-bold">{doseDates.length} scheduled doses</span> for <span className="text-slate-200 font-medium">{form.peptide_name}</span> from <span className="text-emerald-300">{form.start_date && format(parseISO(form.start_date), 'MMM d')}</span>{' → '}<span className="text-emerald-300">{endDate && format(parseISO(endDate), 'MMM d, yyyy')}</span>
              </p>
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="bg-slate-800 rounded-xl p-3"><p className="text-slate-500 mb-0.5">Frequency</p><p className="text-slate-200 font-medium">{freqLabel}</p></div>
                <div className="bg-slate-800 rounded-xl p-3"><p className="text-slate-500 mb-0.5">Dosage</p><p className="text-slate-200 font-medium">{form.dosage} {form.unit}</p></div>
                <div className="bg-slate-800 rounded-xl p-3"><p className="text-slate-500 mb-0.5">Duration</p><p className="text-slate-200 font-medium">{effectiveWeeks} weeks</p></div>
                <div className="bg-slate-800 rounded-xl p-3"><p className="text-slate-500 mb-0.5">Total Doses</p><p className="text-teal-400 font-bold">{doseDates.length}</p></div>
              </div>
            </div>
            {createSuccess && <div className="bg-emerald-950/40 border border-emerald-700/50 rounded-xl px-4 py-3 text-sm text-emerald-300">✓ Cycle created and added to your calendar.</div>}
            {createError && <div className="bg-red-950/40 border border-red-700/50 rounded-xl px-4 py-3 text-sm text-red-300">Unable to create cycle. Please try again.</div>}
            <div className="flex gap-3">
              <Button type="button" onClick={() => setShowPreview(false)} className="flex-1 rounded-xl bg-slate-800 text-slate-200 border border-slate-700 hover:bg-slate-700">← Back</Button>
              <Button type="button" onClick={handleConfirm} disabled={isCreating} className="flex-1 rounded-xl bg-teal-500 hover:bg-teal-600 text-slate-950 font-semibold">
                {isCreating ? 'Creating…' : `Confirm & Create ${doseDates.length} Doses`}
              </Button>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="bg-slate-900 border border-teal-700/40 rounded-2xl mb-6 shadow-[0_0_12px_rgba(45,212,191,0.35)]">
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full flex items-center justify-between px-5 py-4"
      >
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-teal-500/10 border border-teal-500/20 flex items-center justify-center">
            <Plus className="w-4 h-4 text-teal-400" />
          </div>
          <span className="text-slate-200 font-semibold">Build Your Cycle</span>
          <span className="bg-teal-500 text-slate-950 px-2 py-1 rounded-md text-xs font-semibold">PRO</span>
        </div>
        <ChevronDown className={cn('w-4 h-4 text-slate-400 transition-transform', expanded && 'rotate-180')} />
      </button>
      {expanded && (
        <div className="px-5 pb-2">
          <MedicalDisclaimer compact />
        </div>
      )}

      {/* Mode toggle */}
      {expanded && (
        <div className="flex gap-2 px-5 pb-3">
          <button type="button" onClick={() => setMode('peptide')}
            className={cn('flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-semibold transition-all',
              mode === 'peptide' ? 'bg-violet-600/20 text-violet-300 border border-violet-600/40' : 'bg-slate-800 text-slate-400 hover:bg-slate-700 border border-transparent'
            )}>
            <Pill className="w-4 h-4" /> Add Peptide
          </button>
          <button type="button" onClick={() => setMode('blend')}
            className={cn('flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-semibold transition-all',
              mode === 'blend' ? 'bg-teal-500/20 text-teal-300 border border-teal-500/40' : 'bg-slate-800 text-slate-400 hover:bg-slate-700 border border-transparent'
            )}>
            <Layers className="w-4 h-4" /> Add Blend
          </button>
        </div>
      )}

      {expanded && mode === 'blend' && (
        <div className="px-5 pb-5 border-t border-slate-800 pt-4">
          <BlendCycleForm
            onCreateCycle={onCreateCycle}
            isCreating={isCreating}
            createError={createError}
            createSuccess={createSuccess}
          />
        </div>
      )}

      {expanded && mode === 'peptide' && !showPreview && (
        <form onSubmit={handlePreview} className="px-5 pb-5 space-y-4 border-t border-slate-800 pt-4">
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
            <Input
              value={form.cycle_name}
              onChange={e => setForm(f => ({ ...f, cycle_name: e.target.value }))}
              placeholder="e.g. Summer Recovery Cycle"
              className="bg-slate-800 border-slate-700 text-white rounded-xl placeholder:text-slate-500"
            />
          </div>

          {/* Peptide */}
          <div className="space-y-1.5">
            <Label className="text-slate-300 text-sm">Peptide</Label>
            <PeptideSelector
              value={form.peptide_name}
              onChange={(v) => setForm(f => ({ ...f, peptide_name: v }))}
              placeholder="Search peptide..."
            />
          </div>

          {/* Cycle Length */}
          <div className="space-y-1.5">
            <Label className="text-slate-300 text-sm">Cycle Length</Label>
            <div className="grid grid-cols-4 gap-2">
              {CYCLE_LENGTHS.map(opt => (
                <button key={opt.value} type="button"
                  onClick={() => setForm(f => ({ ...f, cycle_length_weeks: opt.value }))}
                  className={cn('py-2 rounded-xl text-xs font-medium transition-all',
                    form.cycle_length_weeks === opt.value ? 'bg-teal-500 text-white' : 'bg-slate-800 text-slate-400 hover:bg-slate-700'
                  )}>
                  {opt.label}
                </button>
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
                {FREQUENCIES.map(opt => (
                  <SelectItem key={opt.value} value={opt.value} className="focus:bg-slate-700">{opt.label}</SelectItem>
                ))}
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

          {/* Dosage + Unit */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-slate-300 text-sm">Dosage</Label>
              <Input type="number" step="0.1" min="0" value={form.dosage}
                onChange={e => setForm(f => ({ ...f, dosage: e.target.value }))}
                className="bg-slate-800 border-slate-700 text-white rounded-xl" required />
            </div>
            <div className="space-y-1.5">
              <Label className="text-slate-300 text-sm">Unit</Label>
              <Select value={form.unit} onValueChange={v => setForm(f => ({ ...f, unit: v }))}>
                <SelectTrigger className="bg-slate-800 border-slate-700 text-white rounded-xl"><SelectValue /></SelectTrigger>
                <SelectContent className="bg-slate-800 border-slate-700 text-white">
                  <SelectItem value="mcg" className="focus:bg-slate-700">mcg</SelectItem>
                  <SelectItem value="mg" className="focus:bg-slate-700">mg</SelectItem>
                  <SelectItem value="IU" className="focus:bg-slate-700">IU</SelectItem>
                </SelectContent>
              </Select>
            </div>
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

          {/* Notifications toggle */}
          <NotificationToggle
            enabled={form.notifications_enabled}
            onChange={v => setForm(f => ({ ...f, notifications_enabled: v }))}
          />

          <Button type="submit" disabled={!isFormValid}
            className="w-full rounded-xl bg-teal-500 hover:bg-teal-600 text-slate-950 font-semibold">
            Preview Cycle →
          </Button>
        </form>
      )}

      {/* PREVIEW STEP */}
      {expanded && mode === 'peptide' && showPreview && (
        <div className="px-5 pb-5 border-t border-slate-800 pt-4 space-y-4">
          <div className="bg-teal-500/10 border border-teal-500/30 rounded-2xl p-5">
            <div className="flex items-center gap-2 mb-3">
              <Zap className="w-4 h-4 text-teal-400" />
              <p className="text-slate-200 font-semibold text-sm">Cycle Preview</p>
            </div>
            <p className="text-slate-400 text-sm leading-relaxed mb-4">
              This cycle will generate{' '}
              <span className="text-teal-400 font-bold">{doseDates.length} scheduled doses</span>{' '}
              for <span className="text-slate-200 font-medium">{form.peptide_name}</span>{' '}
              from{' '}
              <span className="text-emerald-300">{form.start_date && format(parseISO(form.start_date), 'MMM d')}</span>
              {' → '}
              <span className="text-emerald-300">{endDate && format(parseISO(endDate), 'MMM d, yyyy')}</span>{' '}
              at <span className="text-teal-300">{form.time}</span>.
            </p>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="bg-slate-800 rounded-xl p-3">
                <p className="text-slate-500 mb-0.5">Frequency</p>
                <p className="text-slate-200 font-medium">{freqLabel}</p>
              </div>
              <div className="bg-slate-800 rounded-xl p-3">
                <p className="text-slate-500 mb-0.5">Dosage</p>
                <p className="text-slate-200 font-medium">{form.dosage} {form.unit}</p>
              </div>
              <div className="bg-slate-800 rounded-xl p-3">
                <p className="text-slate-500 mb-0.5">Duration</p>
                <p className="text-slate-200 font-medium">{effectiveWeeks} weeks</p>
              </div>
              <div className="bg-slate-800 rounded-xl p-3">
                <p className="text-slate-500 mb-0.5">Total Doses</p>
                <p className="text-teal-400 font-bold">{doseDates.length}</p>
              </div>
            </div>
          </div>

          {createSuccess && (
            <div className="bg-emerald-950/40 border border-emerald-700/50 rounded-xl px-4 py-3 text-sm text-emerald-300 flex items-center gap-2">
              ✓ Your cycle has been created and added to your calendar.
            </div>
          )}
          {createError && (
            <div className="bg-red-950/40 border border-red-700/50 rounded-xl px-4 py-3 text-sm text-red-300">
              Unable to create cycle. Please try again.
            </div>
          )}
          <div className="flex gap-3">
            <Button type="button" onClick={() => setShowPreview(false)}
              className="flex-1 rounded-xl bg-slate-800 text-slate-200 border border-slate-700 hover:bg-slate-700">
              ← Back
            </Button>
            <Button type="button" onClick={handleConfirm} disabled={isCreating}
              className="flex-1 rounded-xl bg-teal-500 hover:bg-teal-600 text-slate-950 font-semibold">
              {isCreating ? 'Creating your cycle…' : `Confirm & Create ${doseDates.length} Doses`}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}