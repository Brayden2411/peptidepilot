import React, { useState } from 'react';
import { format, addWeeks, parseISO } from 'date-fns';
import { Plus, Search, ChevronDown } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { cn } from '@/lib/utils';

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

const fallbackPeptides = [
  "BPC-157", "TB-500", "Ipamorelin", "CJC-1295", "Sermorelin",
  "Tesamorelin", "GHK-Cu", "Epithalon", "DSIP", "Selank"
];

const today = format(new Date(), 'yyyy-MM-dd');

const emptyForm = {
  peptide_name: '',
  cycle_length_weeks: 6,
  custom_weeks: '',
  frequency: 'daily',
  custom_every_days: 2,
  start_date: today,
  dosage: '',
  unit: 'mcg',
  time: '08:00',
  notes: '',
};

export default function CycleBuilder({ libraryPeptides = [], onCreateCycle, isCreating }) {
  const [expanded, setExpanded] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [peptideSearch, setPeptideSearch] = useState('');

  const allPeptideNames = React.useMemo(() => {
    const fromLib = libraryPeptides.map(p => p.name);
    return [...new Set([...fromLib, ...fallbackPeptides])];
  }, [libraryPeptides]);

  const filtered = allPeptideNames.filter(n =>
    n.toLowerCase().includes(peptideSearch.toLowerCase())
  );

  const effectiveWeeks = form.cycle_length_weeks === 0
    ? parseInt(form.custom_weeks) || 0
    : form.cycle_length_weeks;

  const endDate = form.start_date && effectiveWeeks > 0
    ? format(addWeeks(parseISO(form.start_date), effectiveWeeks), 'yyyy-MM-dd')
    : null;

  const handleSubmit = (e) => {
    e.preventDefault();
    onCreateCycle({
      ...form,
      cycle_length_weeks: effectiveWeeks,
      end_date: endDate,
      dosage: parseFloat(form.dosage),
      custom_every_days: form.frequency === 'custom' ? parseInt(form.custom_every_days) : undefined,
    });
    setForm(emptyForm);
    setPeptideSearch('');
    setExpanded(false);
  };

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl mb-6">
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full flex items-center justify-between px-5 py-4"
      >
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-violet-500/20 flex items-center justify-center">
            <Plus className="w-4 h-4 text-violet-400" />
          </div>
          <span className="text-white font-semibold">Build Your Cycle</span>
        </div>
        <ChevronDown className={cn('w-4 h-4 text-slate-400 transition-transform', expanded && 'rotate-180')} />
      </button>

      {expanded && (
        <form onSubmit={handleSubmit} className="px-5 pb-5 space-y-4 border-t border-slate-800 pt-4">

          {/* Peptide */}
          <div className="space-y-1.5">
            <Label className="text-slate-300 text-sm">Peptide</Label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
              <Input
                value={peptideSearch || form.peptide_name}
                onChange={(e) => {
                  setPeptideSearch(e.target.value);
                  setForm(f => ({ ...f, peptide_name: e.target.value }));
                }}
                placeholder="Search peptide..."
                className="pl-9 bg-slate-800 border-slate-700 text-white rounded-xl placeholder:text-slate-500"
              />
            </div>
            {peptideSearch && filtered.length > 0 && (
              <div className="bg-slate-800 border border-slate-700 rounded-xl overflow-hidden max-h-36 overflow-y-auto">
                {filtered.slice(0, 6).map(name => (
                  <button key={name} type="button"
                    onClick={() => { setForm(f => ({ ...f, peptide_name: name })); setPeptideSearch(''); }}
                    className="w-full text-left px-4 py-2 text-sm text-slate-300 hover:bg-slate-700 transition-colors"
                  >
                    {name}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Cycle Length */}
          <div className="space-y-1.5">
            <Label className="text-slate-300 text-sm">Cycle Length</Label>
            <div className="grid grid-cols-4 gap-2">
              {CYCLE_LENGTHS.map(opt => (
                <button
                  key={opt.value} type="button"
                  onClick={() => setForm(f => ({ ...f, cycle_length_weeks: opt.value }))}
                  className={cn(
                    'py-2 rounded-xl text-xs font-medium transition-all',
                    form.cycle_length_weeks === opt.value
                      ? 'bg-teal-500 text-white'
                      : 'bg-slate-800 text-slate-400 hover:bg-slate-700'
                  )}
                >
                  {opt.label}
                </button>
              ))}
            </div>
            {form.cycle_length_weeks === 0 && (
              <Input
                type="number" min="1" max="52"
                value={form.custom_weeks}
                onChange={e => setForm(f => ({ ...f, custom_weeks: e.target.value }))}
                placeholder="Number of weeks"
                className="bg-slate-800 border-slate-700 text-white rounded-xl"
              />
            )}
          </div>

          {/* Frequency */}
          <div className="space-y-1.5">
            <Label className="text-slate-300 text-sm">Frequency</Label>
            <Select value={form.frequency} onValueChange={v => setForm(f => ({ ...f, frequency: v }))}>
              <SelectTrigger className="bg-slate-800 border-slate-700 text-white rounded-xl">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-slate-800 border-slate-700 text-white">
                {FREQUENCIES.map(opt => (
                  <SelectItem key={opt.value} value={opt.value} className="focus:bg-slate-700">
                    {opt.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {form.frequency === 'custom' && (
              <div className="flex items-center gap-2">
                <span className="text-slate-400 text-sm">Every</span>
                <Input
                  type="number" min="1" max="30"
                  value={form.custom_every_days}
                  onChange={e => setForm(f => ({ ...f, custom_every_days: e.target.value }))}
                  className="w-20 bg-slate-800 border-slate-700 text-white rounded-xl"
                />
                <span className="text-slate-400 text-sm">days</span>
              </div>
            )}
          </div>

          {/* Dosage + Unit */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-slate-300 text-sm">Dosage</Label>
              <Input
                type="number" step="0.1" min="0"
                value={form.dosage}
                onChange={e => setForm(f => ({ ...f, dosage: e.target.value }))}
                className="bg-slate-800 border-slate-700 text-white rounded-xl"
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-slate-300 text-sm">Unit</Label>
              <Select value={form.unit} onValueChange={v => setForm(f => ({ ...f, unit: v }))}>
                <SelectTrigger className="bg-slate-800 border-slate-700 text-white rounded-xl">
                  <SelectValue />
                </SelectTrigger>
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
              <Input
                type="date"
                value={form.start_date}
                onChange={e => setForm(f => ({ ...f, start_date: e.target.value }))}
                className="bg-slate-800 border-slate-700 text-white rounded-xl"
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-slate-300 text-sm">Dose Time</Label>
              <Input
                type="time"
                value={form.time}
                onChange={e => setForm(f => ({ ...f, time: e.target.value }))}
                className="bg-slate-800 border-slate-700 text-white rounded-xl"
              />
            </div>
          </div>

          {/* Auto-calculated end date */}
          {endDate && (
            <div className="bg-slate-800 rounded-xl px-4 py-3 flex items-center justify-between text-sm">
              <span className="text-slate-400">Auto-calculated end date</span>
              <span className="text-teal-400 font-medium">{format(parseISO(endDate), 'MMM d, yyyy')}</span>
            </div>
          )}

          {/* Notes */}
          <div className="space-y-1.5">
            <Label className="text-slate-300 text-sm">Notes (optional)</Label>
            <Input
              value={form.notes}
              onChange={e => setForm(f => ({ ...f, notes: e.target.value }))}
              placeholder="Any notes about this cycle..."
              className="bg-slate-800 border-slate-700 text-white rounded-xl placeholder:text-slate-500"
            />
          </div>

          <Button
            type="submit"
            disabled={isCreating || !form.peptide_name || !form.dosage || effectiveWeeks < 1}
            className="w-full rounded-xl bg-gradient-to-r from-violet-500 to-purple-600 hover:from-violet-600 hover:to-purple-700 font-medium"
          >
            {isCreating ? 'Creating Cycle...' : 'Create Cycle'}
          </Button>
        </form>
      )}
    </div>
  );
}