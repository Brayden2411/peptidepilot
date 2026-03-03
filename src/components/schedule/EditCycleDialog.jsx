import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import PeptideSelector from '@/components/peptide/PeptideSelector';
import { Switch } from '@/components/ui/switch';
import { addWeeks, format, parseISO, addDays } from 'date-fns';
import { Save, Bell, BellOff, AlertCircle } from 'lucide-react';
import { requestNotificationPermission, getNotificationPermission } from './useNotificationScheduler';

function generateDoseDates(startDate, endDate, frequency, customEveryDays = 2) {
  const dates = [];
  let current = new Date(startDate);
  const end = new Date(endDate);
  while (current <= end) {
    dates.push(format(current, 'yyyy-MM-dd'));
    if (frequency === 'daily') current = addDays(current, 1);
    else if (frequency === 'weekly') current = addDays(current, 7);
    else if (frequency === 'every_other_day') current = addDays(current, 2);
    else if (frequency === 'custom') current = addDays(current, customEveryDays);
    else current = addDays(current, 1);
  }
  return dates;
}

function EditNotifToggle({ enabled, onChange }) {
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

export default function EditCycleDialog({ cycle, open, onClose, onSave, isSaving }) {
  const [form, setForm] = useState({
    cycle_name: '',
    peptide_name: '',
    start_date: '',
    cycle_length_weeks: 4,
    frequency: 'daily',
    custom_every_days: 2,
    dosage: '',
    unit: 'mcg',
    time: '08:00',
    notes: '',
    notifications_enabled: true,
  });

  useEffect(() => {
    if (cycle) {
      setForm({
        cycle_name: cycle.cycle_name || '',
        peptide_name: cycle.peptide_name || '',
        start_date: cycle.start_date || '',
        cycle_length_weeks: cycle.cycle_length_weeks || 4,
        frequency: cycle.frequency || 'daily',
        custom_every_days: cycle.custom_every_days || 2,
        dosage: cycle.dosage || '',
        unit: cycle.unit || 'mcg',
        time: cycle.time || '08:00',
        notes: cycle.notes || '',
        notifications_enabled: cycle.notifications_enabled !== false,
      });
    }
  }, [cycle]);

  const endDate = form.start_date
    ? format(addWeeks(parseISO(form.start_date), Number(form.cycle_length_weeks)), 'yyyy-MM-dd')
    : '';

  const handleSave = () => {
    const doseDates = form.start_date
      ? generateDoseDates(form.start_date, endDate, form.frequency, Number(form.custom_every_days))
      : [];
    onSave({ ...form, end_date: endDate, dosage: parseFloat(form.dosage), doseDates });
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md bg-slate-900 border-slate-800 text-white max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-white">Edit Cycle</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 pt-2">
          <div className="space-y-1">
            <Label className="text-slate-300 text-xs">Cycle Name (optional)</Label>
            <Input value={form.cycle_name} onChange={e => setForm(f => ({ ...f, cycle_name: e.target.value }))}
              placeholder="e.g. Summer Recovery Cycle"
              className="bg-slate-800 border-slate-700 text-white rounded-xl placeholder:text-slate-600" />
          </div>

          <div className="space-y-1">
            <Label className="text-slate-300 text-xs">Peptide</Label>
            <PeptideSelector
              value={form.peptide_name}
              onChange={v => setForm(f => ({ ...f, peptide_name: v }))}
              placeholder="Search peptide..."
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label className="text-slate-300 text-xs">Start Date</Label>
              <Input type="date" value={form.start_date} onChange={e => setForm(f => ({ ...f, start_date: e.target.value }))}
                className="bg-slate-800 border-slate-700 text-white rounded-xl" />
            </div>
            <div className="space-y-1">
              <Label className="text-slate-300 text-xs">Duration (weeks)</Label>
              <Input type="number" min="1" max="52" value={form.cycle_length_weeks}
                onChange={e => setForm(f => ({ ...f, cycle_length_weeks: e.target.value }))}
                className="bg-slate-800 border-slate-700 text-white rounded-xl" />
            </div>
          </div>

          {endDate && (
            <p className="text-xs text-slate-400">End Date: <span className="text-teal-400 font-medium">{endDate}</span></p>
          )}

          <div className="space-y-1">
            <Label className="text-slate-300 text-xs">Frequency</Label>
            <Select value={form.frequency} onValueChange={v => setForm(f => ({ ...f, frequency: v }))}>
              <SelectTrigger className="bg-slate-800 border-slate-700 text-white rounded-xl"><SelectValue /></SelectTrigger>
              <SelectContent className="bg-slate-800 border-slate-700 text-white">
                <SelectItem value="daily" className="focus:bg-slate-700">Daily</SelectItem>
                <SelectItem value="every_other_day" className="focus:bg-slate-700">Every Other Day</SelectItem>
                <SelectItem value="weekly" className="focus:bg-slate-700">Weekly</SelectItem>
                <SelectItem value="custom" className="focus:bg-slate-700">Custom</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {form.frequency === 'custom' && (
            <div className="space-y-1">
              <Label className="text-slate-300 text-xs">Every X Days</Label>
              <Input type="number" min="1" value={form.custom_every_days}
                onChange={e => setForm(f => ({ ...f, custom_every_days: e.target.value }))}
                className="bg-slate-800 border-slate-700 text-white rounded-xl" />
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label className="text-slate-300 text-xs">Dosage</Label>
              <Input type="number" step="0.1" value={form.dosage}
                onChange={e => setForm(f => ({ ...f, dosage: e.target.value }))}
                className="bg-slate-800 border-slate-700 text-white rounded-xl" />
            </div>
            <div className="space-y-1">
              <Label className="text-slate-300 text-xs">Unit</Label>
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

          <div className="space-y-1">
            <Label className="text-slate-300 text-xs">Time of Day</Label>
            <Input type="time" value={form.time} onChange={e => setForm(f => ({ ...f, time: e.target.value }))}
              className="bg-slate-800 border-slate-700 text-white rounded-xl" />
          </div>

          <div className="space-y-1">
            <Label className="text-slate-300 text-xs">Notes</Label>
            <Input value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))}
              placeholder="Optional notes..." className="bg-slate-800 border-slate-700 text-white rounded-xl placeholder:text-slate-600" />
          </div>

          {/* Notifications toggle */}
          <EditNotifToggle
            enabled={form.notifications_enabled}
            onChange={v => setForm(f => ({ ...f, notifications_enabled: v }))}
          />

          <div className="bg-amber-500/10 border border-amber-500/20 rounded-xl px-3 py-2 text-xs text-amber-300">
            Saving will cancel all future scheduled doses and recreate them based on the new settings.
          </div>

          <div className="flex gap-2">
            <Button variant="outline" onClick={onClose}
              className="flex-1 rounded-xl border-slate-700 text-slate-300 hover:bg-slate-800">
              Cancel
            </Button>
            <Button onClick={handleSave} disabled={isSaving || !form.peptide_name || !form.start_date || !form.dosage}
              className="flex-1 rounded-xl bg-gradient-to-r from-teal-500 to-cyan-500 hover:from-teal-600 hover:to-cyan-600">
              <Save className="w-4 h-4 mr-1.5" />
              {isSaving ? 'Saving...' : 'Save Changes'}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}