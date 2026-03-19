import React, { useState, useMemo, useRef, useEffect } from 'react';
import { format } from 'date-fns';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  Clock, Trash2, CheckCircle2, Lock,
  ArrowLeft, Edit2, Zap, ChevronRight, Layers, CalendarPlus
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';

// ─── Build Google Calendar event URL ─────────────────────────────────────────
function buildGoogleCalendarUrl(log, date, cycle) {
  const dateStr = format(date, 'yyyyMMdd');
  const timeStr = (log.time || '08:00').replace(':', '');
  const startDT = `${dateStr}T${timeStr}00`;
  // end = start + 30 min
  const [hh, mm] = (log.time || '08:00').split(':').map(Number);
  const endMins = hh * 60 + mm + 30;
  const endHH = String(Math.floor(endMins / 60) % 24).padStart(2, '0');
  const endMM = String(endMins % 60).padStart(2, '0');
  const endDT = `${dateStr}T${endHH}${endMM}00`;

  const isBlend = log.notes?.startsWith('blend:');
  const parsed = isBlend ? parseBlendNotes(log.notes) : null;

  let description = '';
  if (isBlend && parsed) {
    description = parsed.peptideNames.map(name => {
      const d = parsed.peptideDoses[name];
      return d ? `${name}: ${d.dosage}${d.unit}` : name;
    }).join(' • ');
  } else if (log.notes && !isBlend) {
    description = log.notes;
  } else {
    description = `${log.dosage || ''} ${log.unit || ''}`.trim();
  }

  // Recurrence rule from cycle frequency
  let recur = '';
  if (cycle) {
    const freqMap = { daily: 'DAILY', weekly: 'WEEKLY', every_other_day: 'DAILY;INTERVAL=2', custom: '' };
    const freq = freqMap[cycle.frequency];
    if (freq) recur = `RRULE:FREQ=${freq}`;
  }

  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: log.peptide_name,
    details: description,
    dates: `${startDT}/${endDT}`,
  });
  if (recur) params.set('recur', recur);

  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

const fallbackPeptides = [
  "BPC-157", "TB-500", "Ipamorelin", "CJC-1295", "Sermorelin",
  "Tesamorelin", "GHK-Cu", "Epithalon", "DSIP", "Selank"
];

// ─── Quick Log — pick from scheduled doses ───────────────────────────────────
function QuickLogScheduled({ scheduledReminders, onLog, onBack, isLogging }) {
  return (
    <div className="space-y-3">
      <button onClick={onBack} className="flex items-center gap-1.5 text-xs text-slate-400 hover:text-white transition-colors mb-1">
        <ArrowLeft className="w-3.5 h-3.5" /> Back
      </button>
      <p className="text-sm font-medium text-slate-300 mb-3">Tap a peptide to log it instantly:</p>
      {scheduledReminders.map((r, i) => (
        <button
          key={i}
          disabled={isLogging}
          onClick={() => onLog({ peptide_name: r.peptide_name, dosage: r.dosage, unit: r.unit, time: r.time, notes: '' })}
          className="w-full flex items-center gap-3 bg-slate-800 hover:bg-teal-500/10 border border-slate-700 hover:border-teal-500/40 rounded-xl px-4 py-3 transition-all text-left"
        >
          <div className="w-9 h-9 rounded-lg bg-teal-500/20 flex items-center justify-center shrink-0">
            <Layers className="w-4 h-4 text-teal-400" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-white">{r.peptide_name}</p>
            <p className="text-xs text-slate-400">{r.dosage} {r.unit} · {r.time}</p>
          </div>
          <ChevronRight className="w-4 h-4 text-slate-500 shrink-0" />
        </button>
      ))}
    </div>
  );
}

// ─── Quick Log — manual form ─────────────────────────────────────────────────
function QuickLogForm({ date, activeCycles, onLog, onBack, isLogging }) {
  const suggestedCycle = activeCycles?.[0];

  const [form, setForm] = useState({
    peptide_name: suggestedCycle?.peptide_name || '',
    dosage: suggestedCycle?.dosage || '',
    unit: suggestedCycle?.unit || 'mcg',
    time: suggestedCycle?.time || '08:00',
    notes: '',
  });
  const [peptideSearch, setPeptideSearch] = useState('');

  const allPeptides = useMemo(() => {
    const fromCycles = activeCycles?.map(c => c.peptide_name) || [];
    return [...new Set([...fromCycles, ...fallbackPeptides])];
  }, [activeCycles]);

  const filtered = allPeptides.filter(n => n.toLowerCase().includes(peptideSearch.toLowerCase()));

  const isValid = form.peptide_name && form.dosage;

  return (
    <div className="space-y-3">
      <button onClick={onBack} className="flex items-center gap-1.5 text-xs text-slate-400 hover:text-white transition-colors mb-1">
        <ArrowLeft className="w-3.5 h-3.5" /> Back
      </button>

      {suggestedCycle && (
        <div className="bg-teal-500/10 border border-teal-500/20 rounded-xl px-3 py-2 text-xs text-teal-300 flex items-center gap-2">
          <Zap className="w-3.5 h-3.5 shrink-0" />
          Auto-filled from your active <span className="font-semibold">{suggestedCycle.peptide_name}</span> cycle
        </div>
      )}

      {/* Peptide picker */}
      <div className="space-y-1">
        <Label className="text-slate-300 text-xs">Peptide</Label>
        <Input
          value={peptideSearch || form.peptide_name}
          onChange={(e) => { setPeptideSearch(e.target.value); setForm(f => ({ ...f, peptide_name: e.target.value })); }}
          placeholder="Search peptide..."
          className="bg-slate-800 border-slate-700 text-white rounded-xl placeholder:text-slate-500 h-9 text-sm"
        />
        {peptideSearch && filtered.length > 0 && (
          <div className="bg-slate-800 border border-slate-700 rounded-xl overflow-hidden max-h-32 overflow-y-auto">
            {filtered.slice(0, 5).map(name => (
              <button key={name} type="button"
                onClick={() => { setForm(f => ({ ...f, peptide_name: name })); setPeptideSearch(''); }}
                className="w-full text-left px-3 py-2 text-sm text-slate-300 hover:bg-slate-700 transition-colors">
                {name}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Dosage + Unit */}
      <div className="grid grid-cols-2 gap-2">
        <div className="space-y-1">
          <Label className="text-slate-300 text-xs">Dosage</Label>
          <Input type="number" step="0.1" min="0"
            value={form.dosage}
            onChange={e => setForm(f => ({ ...f, dosage: e.target.value }))}
            className="bg-slate-800 border-slate-700 text-white rounded-xl h-9 text-sm"
          />
        </div>
        <div className="space-y-1">
          <Label className="text-slate-300 text-xs">Unit</Label>
          <Select value={form.unit} onValueChange={v => setForm(f => ({ ...f, unit: v }))}>
            <SelectTrigger className="bg-slate-800 border-slate-700 text-white rounded-xl h-9 text-sm"><SelectValue /></SelectTrigger>
            <SelectContent className="bg-slate-800 border-slate-700 text-white">
              <SelectItem value="mcg" className="focus:bg-slate-700">mcg</SelectItem>
              <SelectItem value="mg" className="focus:bg-slate-700">mg</SelectItem>
              <SelectItem value="IU" className="focus:bg-slate-700">IU</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Time */}
      <div className="space-y-1">
        <Label className="text-slate-300 text-xs">Time</Label>
        <Input type="time" value={form.time}
          onChange={e => setForm(f => ({ ...f, time: e.target.value }))}
          className="bg-slate-800 border-slate-700 text-white rounded-xl h-9 text-sm"
        />
      </div>

      {/* Notes */}
      <div className="space-y-1">
        <Label className="text-slate-300 text-xs">Notes (optional)</Label>
        <Input value={form.notes}
          onChange={e => setForm(f => ({ ...f, notes: e.target.value }))}
          placeholder="Optional notes..."
          className="bg-slate-800 border-slate-700 text-white rounded-xl h-9 text-sm placeholder:text-slate-600"
        />
      </div>

      <Button
        disabled={!isValid || isLogging}
        onClick={() => onLog({ ...form, dosage: parseFloat(form.dosage) })}
        className="w-full rounded-xl bg-gradient-to-r from-teal-500 to-cyan-500 hover:from-teal-600 hover:to-cyan-600 font-medium"
      >
        {isLogging ? 'Logging...' : 'Log Dose'}
      </Button>
    </div>
  );
}

// ─── Edit Dose ────────────────────────────────────────────────────────────────
function EditDoseForm({ log, onSave, onBack, isSaving }) {
  const [form, setForm] = useState({
    dosage: log.dosage,
    unit: log.unit,
    time: log.time || '08:00',
    notes: log.notes || '',
  });

  return (
    <div className="space-y-3">
      <button onClick={onBack} className="flex items-center gap-1.5 text-xs text-slate-400 hover:text-white transition-colors mb-1">
        <ArrowLeft className="w-3.5 h-3.5" /> Back
      </button>
      <p className="text-sm font-semibold text-white">{log.peptide_name}</p>

      <div className="grid grid-cols-2 gap-2">
        <div className="space-y-1">
          <Label className="text-slate-300 text-xs">Dosage</Label>
          <Input type="number" step="0.1" min="0" value={form.dosage}
            onChange={e => setForm(f => ({ ...f, dosage: e.target.value }))}
            className="bg-slate-800 border-slate-700 text-white rounded-xl h-9 text-sm"
          />
        </div>
        <div className="space-y-1">
          <Label className="text-slate-300 text-xs">Unit</Label>
          <Select value={form.unit} onValueChange={v => setForm(f => ({ ...f, unit: v }))}>
            <SelectTrigger className="bg-slate-800 border-slate-700 text-white rounded-xl h-9 text-sm"><SelectValue /></SelectTrigger>
            <SelectContent className="bg-slate-800 border-slate-700 text-white">
              <SelectItem value="mcg" className="focus:bg-slate-700">mcg</SelectItem>
              <SelectItem value="mg" className="focus:bg-slate-700">mg</SelectItem>
              <SelectItem value="IU" className="focus:bg-slate-700">IU</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="space-y-1">
        <Label className="text-slate-300 text-xs">Time</Label>
        <Input type="time" value={form.time}
          onChange={e => setForm(f => ({ ...f, time: e.target.value }))}
          className="bg-slate-800 border-slate-700 text-white rounded-xl h-9 text-sm"
        />
      </div>

      <div className="space-y-1">
        <Label className="text-slate-300 text-xs">Notes</Label>
        <Input value={form.notes}
          onChange={e => setForm(f => ({ ...f, notes: e.target.value }))}
          placeholder="Optional notes..."
          className="bg-slate-800 border-slate-700 text-white rounded-xl h-9 text-sm placeholder:text-slate-600"
        />
      </div>

      <Button disabled={isSaving} onClick={() => onSave(log.id, { ...form, dosage: parseFloat(form.dosage) })}
        className="w-full rounded-xl bg-gradient-to-r from-violet-500 to-purple-600 hover:from-violet-600 hover:to-purple-700 font-medium">
        {isSaving ? 'Saving...' : 'Save Changes'}
      </Button>
    </div>
  );
}

// ─── Parse blend notes into a peptide doses map ──────────────────────────────
function parseBlendNotes(notes) {
  if (!notes?.startsWith('blend:')) return null;
  const [blendPart, dosesPart] = notes.slice(6).split('|');
  if (!dosesPart) return { blendId: blendPart, peptideDoses: {}, peptideNames: [] };
  const peptideDoses = {};
  const peptideNames = [];
  dosesPart.split(',').forEach(entry => {
    const match = entry.match(/^(.+):(\d+\.?\d*)(mcg|mg|IU)$/);
    if (match) {
      peptideDoses[match[1]] = { dosage: match[2], unit: match[3] };
      peptideNames.push(match[1]);
    } else {
      peptideNames.push(entry);
    }
  });
  return { blendId: blendPart, peptideDoses, peptideNames };
}

// ─── Blend dose detail rows ───────────────────────────────────────────────────
function BlendDoseRows({ notes }) {
  const parsed = parseBlendNotes(notes);
  if (!parsed) return null;
  const { peptideNames, peptideDoses } = parsed;
  return (
    <div className="mt-1.5 space-y-1">
      {peptideNames.map(name => {
        const d = peptideDoses[name];
        return (
          <div key={name} className="flex items-center justify-between text-xs">
            <span className="text-teal-300/80">{name}</span>
            {d ? <span className="text-slate-400">{d.dosage}{d.unit}</span> : null}
          </div>
        );
      })}
    </div>
  );
}

// ─── Edit Blend Dose Form ────────────────────────────────────────────────────
function EditBlendDoseForm({ log, onSave, onBack, isSaving }) {
  const parsed = parseBlendNotes(log.notes);
  const [time, setTime] = useState(log.time || '08:00');
  const [doses, setDoses] = useState(() => {
    const init = {};
    (parsed?.peptideNames || []).forEach(name => {
      const d = parsed?.peptideDoses?.[name];
      init[name] = { dosage: d?.dosage || '', unit: d?.unit || 'mcg' };
    });
    return init;
  });

  const handleSave = () => {
    // Re-encode notes with updated doses
    const parts = Object.entries(doses)
      .map(([name, d]) => `${name}:${d.dosage || '0'}${d.unit}`)
      .join(',');
    const newNotes = `blend:${parsed?.blendId}|${parts}`;
    onSave(log.id, { time, notes: newNotes });
  };

  return (
    <div className="space-y-3">
      <button onClick={onBack} className="flex items-center gap-1.5 text-xs text-slate-400 hover:text-white transition-colors mb-1">
        <ArrowLeft className="w-3.5 h-3.5" /> Back
      </button>
      <p className="text-sm font-semibold text-white">{log.peptide_name}</p>
      <p className="text-xs text-teal-400 mb-2">{parsed?.peptideNames?.join(' • ')}</p>

      <div className="space-y-1">
        <Label className="text-slate-300 text-xs">Time</Label>
        <Input type="time" value={time} onChange={e => setTime(e.target.value)}
          className="bg-slate-800 border-slate-700 text-white rounded-xl h-9 text-sm" />
      </div>

      <p className="text-xs font-medium text-slate-400 pt-1">Dosages per Peptide</p>
      {(parsed?.peptideNames || []).map(name => (
        <div key={name} className="bg-slate-800 rounded-xl px-3 py-2.5">
          <p className="text-xs font-medium text-slate-300 mb-2">{name}</p>
          <div className="grid grid-cols-2 gap-2">
            <Input type="number" step="0.1" min="0" placeholder="Dose"
              value={doses[name]?.dosage || ''}
              onChange={e => setDoses(d => ({ ...d, [name]: { ...d[name], dosage: e.target.value } }))}
              className="bg-slate-700 border-slate-600 text-white rounded-lg h-8 text-sm"
            />
            <Select value={doses[name]?.unit || 'mcg'}
              onValueChange={v => setDoses(d => ({ ...d, [name]: { ...d[name], unit: v } }))}>
              <SelectTrigger className="bg-slate-700 border-slate-600 text-white rounded-lg h-8 text-sm"><SelectValue /></SelectTrigger>
              <SelectContent className="bg-slate-800 border-slate-700 text-white">
                <SelectItem value="mcg" className="focus:bg-slate-700">mcg</SelectItem>
                <SelectItem value="mg" className="focus:bg-slate-700">mg</SelectItem>
                <SelectItem value="IU" className="focus:bg-slate-700">IU</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      ))}

      <Button disabled={isSaving} onClick={handleSave}
        className="w-full rounded-xl bg-gradient-to-r from-teal-500 to-cyan-500 hover:from-teal-600 hover:to-cyan-600 font-medium">
        {isSaving ? 'Saving...' : 'Save Changes'}
      </Button>
    </div>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────
export default function DayDetailSheet({
  date, logs, scheduledReminders, activeCycles,
  onClose, onDelete, onMarkCompleted, onQuickLog, onEditLog,
  isPremium, isLogging, isSaving
}) {
  // 'main' | 'edit'
  const [panel, setPanel] = useState('main');
  const [confirming, setConfirming] = useState(null);
  const [editingLog, setEditingLog] = useState(null);
  const [justLogged, setJustLogged] = useState(null);

  // When logs update externally (after a mutation), clear stale confirm state
  const prevLogsLen = useRef(logs?.length);
  useEffect(() => {
    if (logs?.length !== prevLogsLen.current) {
      prevLogsLen.current = logs?.length;
      setConfirming(null);
    }
  }, [logs]);

  if (!date) return null;

  const handleLog = async (payload) => {
    await onQuickLog?.({ ...payload, date: format(date, 'yyyy-MM-dd') });
    setJustLogged(payload.peptide_name);
    setPanel('main');
    setTimeout(() => setJustLogged(null), 3000);
  };

  // Mark an existing scheduled/missed log as logged (update status in place)
  const handleLogExisting = async (log) => {
    await onMarkCompleted?.(log.id);
    setJustLogged(log.peptide_name);
    setTimeout(() => setJustLogged(null), 3000);
  };

  const handleDelete = async (id) => {
    await onDelete?.(id);
    setConfirming(null);
  };

  const handleEdit = (log) => {
    setEditingLog(log);
    // Use blend edit panel for blend logs
    setPanel(log.notes?.startsWith('blend:') ? 'editBlend' : 'edit');
  };

  const handleSave = async (id, data) => {
    await onEditLog?.(id, data);
    setPanel('main');
    setEditingLog(null);
  };

  return (
    <Dialog open={!!date} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md bg-slate-900 border-slate-800 text-white max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-white">
            {format(date, 'EEEE, MMMM d')}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 pt-1">
          {/* ── Success flash ── */}
          {justLogged && (
            <div className="flex items-center gap-2 bg-emerald-500/10 border border-emerald-500/30 rounded-xl px-4 py-3 text-sm text-emerald-300 animate-in fade-in slide-in-from-top-2 duration-300">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span><span className="font-semibold">{justLogged}</span> logged successfully!</span>
            </div>
          )}

          {/* ── SUB PANELS ── */}
          {panel === 'edit' && editingLog && (
            <EditDoseForm
              log={editingLog}
              onSave={handleSave}
              onBack={() => { setPanel('main'); setEditingLog(null); }}
              isSaving={isSaving}
            />
          )}
          {panel === 'editBlend' && editingLog && (
            <EditBlendDoseForm
              log={editingLog}
              onSave={handleSave}
              onBack={() => { setPanel('main'); setEditingLog(null); }}
              isSaving={isSaving}
            />
          )}

          {/* ── MAIN PANEL ── */}
          {panel === 'main' && (
            <>
              {/* Logged doses */}
              {logs.filter(l => l.status === 'logged').length > 0 && (
                <div>
                  <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Logged Doses</p>
                  <div className="space-y-2">
                    {logs.filter(l => l.status === 'logged').map((log, i) => (
                      <div key={i} className={cn(
                        "bg-slate-800 rounded-xl px-4 py-3 transition-all duration-500",
                        justLogged === log.peptide_name && "ring-1 ring-emerald-500/40"
                      )}>
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 bg-emerald-500/20">
                            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-white">{log.peptide_name}</p>
                            {log.notes?.startsWith('blend:') ? (
                              <BlendDoseRows notes={log.notes} />
                            ) : (
                              <p className="text-xs text-slate-400">{log.dosage} {log.unit}</p>
                            )}
                            {log.time && (
                              <p className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                                <Clock className="w-3 h-3" />{log.time}
                              </p>
                            )}
                            {log.notes && !log.notes.startsWith('blend:') && <p className="text-xs text-slate-500 mt-0.5">{log.notes}</p>}
                            <p className="text-xs text-emerald-400 mt-0.5">✓ Logged</p>
                          </div>
                          <div className="flex flex-col gap-1 shrink-0">
                            <Button variant="ghost" size="sm"
                              onClick={() => handleEdit(log)}
                              className="h-7 px-2 text-xs text-slate-400 hover:text-white hover:bg-slate-700">
                              <Edit2 className="w-3.5 h-3.5 mr-1" /> Edit
                            </Button>
                            {confirming === log.id ? (
                              <div className="flex gap-1">
                                <Button variant="ghost" size="sm"
                                  onClick={() => handleDelete(log.id)}
                                  className="h-7 px-2 text-xs text-red-400 hover:bg-red-500/10">
                                  Delete
                                </Button>
                                <Button variant="ghost" size="sm"
                                  onClick={() => setConfirming(null)}
                                  className="h-7 px-2 text-xs text-slate-400 hover:bg-slate-700">
                                  Cancel
                                </Button>
                              </div>
                            ) : (
                              <Button variant="ghost" size="icon"
                                onClick={() => setConfirming(log.id)}
                                className="h-7 w-7 text-slate-600 hover:text-red-400">
                                <Trash2 className="w-3.5 h-3.5" />
                              </Button>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Paused doses */}
              {logs.filter(l => l.status === 'paused').length > 0 && (
                <div>
                  <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Paused Doses</p>
                  <div className="space-y-2">
                    {logs.filter(l => l.status === 'paused').map((log, i) => (
                      <div key={i} className="rounded-xl px-4 py-3 flex items-center gap-3 border bg-slate-800/50 border-slate-600/40">
                        <div className="w-8 h-8 rounded-lg bg-slate-600/30 flex items-center justify-center shrink-0">
                          <Clock className="w-4 h-4 text-slate-400" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-slate-300">{log.peptide_name}</p>
                          <p className="text-xs text-slate-500">{log.dosage} {log.unit}{log.time ? ` · ${log.time}` : ''}</p>
                          <span className="inline-block mt-1 text-[10px] font-semibold px-1.5 py-0.5 rounded-full bg-slate-600/30 text-slate-400">
                            ⏸ Paused
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Scheduled / missed doses from PeptideLog records */}
              {logs.filter(l => l.status === 'scheduled' || l.status === 'missed').length > 0 && (
                <div>
                  <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Scheduled Doses</p>
                  <div className="space-y-2">
                    {logs.filter(l => l.status === 'scheduled' || l.status === 'missed').map((log, i) => {
                     const isPast = date < new Date(new Date().setHours(0, 0, 0, 0));
                     const effectiveStatus = (log.status === 'scheduled' && isPast) ? 'missed' : log.status;
                     const isMissed = effectiveStatus === 'missed';
                     const matchedCycle = activeCycles?.find(c => c.id === log.cycle_id);
                     const gcalUrl = buildGoogleCalendarUrl(log, date, matchedCycle);
                     return (
                       <div key={i} className={cn(
                         "rounded-xl px-4 py-3 border transition-all",
                         isMissed ? "bg-red-950/30 border-red-800/40" : "bg-amber-950/20 border-amber-800/30"
                       )}>
                         <div className="flex items-center gap-3">
                           <div className={cn(
                             "w-8 h-8 rounded-lg flex items-center justify-center shrink-0",
                             isMissed ? "bg-red-500/20" : "bg-amber-500/20"
                           )}>
                             <Clock className={cn("w-4 h-4", isMissed ? "text-red-400" : "text-amber-400")} />
                           </div>
                           <div className="flex-1 min-w-0">
                             <p className={cn("text-sm font-medium", isMissed ? "text-red-300" : "text-amber-300")}>
                               {log.peptide_name}
                             </p>
                             {log.notes?.startsWith('blend:') && (
                               <BlendDoseRows notes={log.notes} />
                             )}
                             <p className="text-xs text-slate-500">{log.time ? `${log.time}` : ''}</p>
                             <span className={cn(
                               "inline-block mt-1 text-[10px] font-semibold px-1.5 py-0.5 rounded-full",
                               isMissed ? "bg-red-500/20 text-red-400" : "bg-amber-500/20 text-amber-400"
                             )}>
                               {isMissed ? "Missed Dose" : "Not Logged Yet"}
                             </span>
                           </div>
                           <div className="shrink-0">
                             {isPremium ? (
                               <button
                                 disabled={isLogging}
                                 onClick={() => handleLogExisting(log)}
                                 className="bg-teal-500 text-slate-950 rounded-xl px-3 py-2 font-semibold text-xs shadow-[0_0_12px_rgba(45,212,191,0.35)] hover:bg-teal-400 transition-colors disabled:opacity-60"
                               >
                                 {isLogging ? '...' : 'Quick Log'}
                               </button>
                             ) : (
                               <Link to={createPageUrl('Premium')}>
                                 <div className="flex items-center gap-1 h-7 px-2 text-[10px] rounded-lg border border-amber-500/30 text-amber-500 hover:bg-amber-500/10 transition-colors">
                                   <Lock className="w-3 h-3" /> Upgrade
                                 </div>
                               </Link>
                             )}
                           </div>
                         </div>
                         {/* Add to Google Calendar */}
                         <a
                           href={gcalUrl}
                           target="_blank"
                           rel="noopener noreferrer"
                           className="mt-2.5 flex items-center gap-1.5 text-xs text-blue-400 hover:text-blue-300 transition-colors w-fit"
                         >
                           <CalendarPlus className="w-3.5 h-3.5" />
                           Add to Google Calendar
                         </a>
                       </div>
                     );
                    })}
                  </div>
                </div>
              )}

              {logs.filter(l => l.status !== 'canceled').length === 0 && (
                <p className="text-sm text-slate-500 text-center py-4">No doses logged or scheduled for this day.</p>
              )}
            </>
          )}
        </div>

        {panel === 'main' && (
          <Button variant="outline" onClick={onClose}
            className="w-full rounded-xl border-slate-700 text-slate-300 hover:text-white hover:bg-slate-800 mt-2">
            Close
          </Button>
        )}
      </DialogContent>
    </Dialog>
  );
}