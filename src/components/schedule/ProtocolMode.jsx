import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Trash2, Settings2, Pause, Play, ChevronDown, ChevronUp, Pill } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import { useSubscription } from '@/components/premium/useSubscription';
import { useProtocolCompliance } from '@/components/protocol/useProtocolCompliance';
import ComplianceRing from '@/components/protocol/ComplianceRing';
import ActionList from '@/components/protocol/ActionList';
import WeeklyOptimizationCard from '@/components/protocol/WeeklyOptimizationCard';

const ACTION_CATEGORIES = [
  { value: 'peptide',   label: '💊 Peptide dose',     autoTrack: 'peptide_log' },
  { value: 'hydration', label: '💧 Hydration',         autoTrack: 'wellness_energy' },
  { value: 'sleep',     label: '🌙 Sleep',             autoTrack: 'wellness_sleep' },
  { value: 'nutrition', label: '🥗 Nutrition',         autoTrack: 'wellness_energy' },
  { value: 'movement',  label: '🏃 Movement',          autoTrack: 'wellness_recovery' },
  { value: 'recovery',  label: '❤️ Recovery',          autoTrack: 'wellness_recovery' },
  { value: 'mindset',   label: '🧠 Mindset',           autoTrack: 'wellness_mood' },
  { value: 'other',     label: '📌 Other',             autoTrack: null },
];

const COMMON_PEPTIDES = [
  'BPC-157', 'TB-500', 'Ipamorelin', 'CJC-1295', 'Semaglutide',
  'PT-141', 'Semax', 'Selank', 'DSIP', 'Epithalon', 'GHK-Cu', 'SS-31'
];

const defaultActions = [
  { id: '1', label: 'Log peptide dose', category: 'peptide', auto_track_from: 'peptide_log' },
  { id: '2', label: 'Log recovery score', category: 'recovery', auto_track_from: 'wellness_recovery' },
  { id: '3', label: 'Log sleep quality', category: 'sleep', auto_track_from: 'wellness_sleep' },
];

function ProtocolForm({ peptideOptions, onSave, isSaving, onCancel }) {
  const [name, setName] = useState('');
  const [anchor, setAnchor] = useState('');
  const [actions, setActions] = useState(defaultActions);

  const addAction = () => {
    const cfg = ACTION_CATEGORIES[1];
    setActions(prev => [...prev, { id: `${Date.now()}`, label: cfg.label.split(' ').slice(1).join(' '), category: cfg.value, auto_track_from: cfg.autoTrack }]);
  };

  const updateAction = (id, field, value) =>
    setActions(prev => prev.map(a => a.id === id ? { ...a, [field]: value } : a));

  const removeAction = (id) =>
    setActions(prev => prev.filter(a => a.id !== id));

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!name || !anchor) { toast.error('Name and peptide anchor required'); return; }
    onSave({ name, peptide_anchor: anchor, actions, status: 'active' });
  };

  return (
    <form onSubmit={handleSubmit} className="px-5 pb-5 pt-4 space-y-4 border-t border-slate-800">
      <div className="space-y-1.5">
        <Label className="text-slate-300 text-sm">Protocol Name</Label>
        <Input value={name} onChange={e => setName(e.target.value)} placeholder="e.g. BPC-157 Recovery Stack"
          className="bg-slate-800 border-slate-700 text-white rounded-xl placeholder:text-slate-500" required />
      </div>

      <div className="space-y-1.5">
        <Label className="text-slate-300 text-sm">Peptide Anchor</Label>
        <Select value={anchor} onValueChange={setAnchor}>
          <SelectTrigger className="bg-slate-800 border-slate-700 text-white rounded-xl">
            <SelectValue placeholder="Select primary peptide" />
          </SelectTrigger>
          <SelectContent className="bg-slate-800 border-slate-700 text-white">
            {peptideOptions.map(p => <SelectItem key={p} value={p} className="focus:bg-slate-700">{p}</SelectItem>)}
          </SelectContent>
        </Select>
        <p className="text-xs text-slate-500">Compliance is anchored to this peptide's logs</p>
      </div>

      <div className="space-y-2">
        <Label className="text-slate-300 text-sm">Daily Actions</Label>
        {actions.map((action) => (
          <div key={action.id} className="flex gap-2 items-center">
            <Select value={action.category} onValueChange={(v) => {
              const cfg = ACTION_CATEGORIES.find(c => c.value === v);
              updateAction(action.id, 'category', v);
              updateAction(action.id, 'auto_track_from', cfg?.autoTrack || null);
            }}>
              <SelectTrigger className="h-9 w-32 rounded-xl text-xs bg-slate-800 border-slate-700 text-white shrink-0">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-slate-800 border-slate-700 text-white">
                {ACTION_CATEGORIES.map(c => <SelectItem key={c.value} value={c.value} className="focus:bg-slate-700">{c.label}</SelectItem>)}
              </SelectContent>
            </Select>
            <Input value={action.label} onChange={e => updateAction(action.id, 'label', e.target.value)}
              className="h-9 rounded-xl text-sm flex-1 bg-slate-800 border-slate-700 text-white" placeholder="Action label" />
            <button type="button" onClick={() => removeAction(action.id)} className="text-slate-600 hover:text-red-400 shrink-0">
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        ))}
        <Button type="button" variant="outline" size="sm" onClick={addAction}
          className="w-full rounded-xl border-slate-700 text-slate-400 hover:bg-slate-800 gap-1.5 text-xs mt-1">
          <Plus className="w-3.5 h-3.5" /> Add Action
        </Button>
        <p className="text-xs text-slate-600">Actions auto-complete when you log the matching data</p>
      </div>

      <div className="flex gap-2">
        {onCancel && (
          <Button type="button" variant="outline" onClick={onCancel}
            className="flex-1 rounded-xl border-slate-700 text-slate-400 hover:bg-slate-800">
            Cancel
          </Button>
        )}
        <Button type="submit" disabled={isSaving} className="flex-1 rounded-xl bg-gradient-to-r from-violet-500 to-purple-600">
          {isSaving ? 'Creating...' : 'Create Protocol'}
        </Button>
      </div>
    </form>
  );
}

function ProtocolCard({ protocol, peptideLogs, wellnessLogs, isPremium, onDelete, onToggle }) {
  const [expanded, setExpanded] = useState(false);
  const compliance = useProtocolCompliance({ protocol, peptideLogs, wellnessLogs });

  return (
    <div className={cn('bg-slate-800 border border-slate-700 rounded-2xl overflow-hidden', protocol.status === 'paused' && 'opacity-60')}>
      <div className="p-4">
        <div className="flex items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-violet-500 to-purple-600 flex items-center justify-center shrink-0">
              <Pill className="w-4 h-4 text-white" />
            </div>
            <div>
              <p className="font-semibold text-white text-sm">{protocol.name}</p>
              <p className="text-xs text-slate-400">{protocol.peptide_anchor}</p>
            </div>
          </div>
          <div className="flex items-center gap-1">
            <button onClick={() => onToggle(protocol)} className="p-1.5 text-slate-500 hover:text-amber-400 transition-colors">
              {protocol.status === 'paused' ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
            </button>
            <button onClick={() => onDelete(protocol.id)} className="p-1.5 text-slate-500 hover:text-red-400 transition-colors">
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <ComplianceRing score={compliance.complianceScore} size={80} strokeWidth={7} label="Today" />
          <div className="grid grid-cols-2 gap-2 flex-1">
            <div>
              <p className="text-[10px] text-slate-500">Actions</p>
              <p className="text-sm font-bold text-white">{compliance.completedCount}/{compliance.totalActions}</p>
            </div>
            <div>
              <p className="text-[10px] text-slate-500">7d Adherence</p>
              <p className="text-sm font-bold text-white">{compliance.adherence}%</p>
            </div>
          </div>
        </div>
      </div>

      <button onClick={() => setExpanded(!expanded)}
        className="w-full flex items-center justify-center gap-1 py-2 text-xs text-slate-500 hover:text-slate-300 border-t border-slate-700 transition-colors">
        {expanded ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
        {expanded ? 'Hide' : `Actions (${compliance.completedCount}/${compliance.totalActions} done)`}
      </button>

      {expanded && (
        <div className="px-4 pb-4 space-y-3 border-t border-slate-700 pt-3">
          <ActionList actionResults={compliance.actionResults} />
          <WeeklyOptimizationCard
            isPremium={isPremium}
            weeklyScore={compliance.weeklyScore}
            adherence={compliance.adherence}
            avgSleep={compliance.avgSleep}
            avgRecovery={compliance.avgRecovery}
            avgEnergy={compliance.avgEnergy}
            consistency={compliance.consistency}
          />
        </div>
      )}
    </div>
  );
}

export default function ProtocolMode({ peptideLogs = [], wellnessLogs = [] }) {
  const queryClient = useQueryClient();
  const { isPremium } = useSubscription();
  const [showForm, setShowForm] = useState(false);

  const { data: protocols } = useQuery({
    queryKey: ['protocols'],
    queryFn: () => base44.entities.Protocol.list('-created_date'),
    initialData: [],
  });

  const { data: wellnessData } = useQuery({
    queryKey: ['wellnessLogs'],
    queryFn: () => base44.entities.WellnessLog.list('-date', 30),
    initialData: [],
    staleTime: 30_000,
  });

  const peptideOptions = [...new Set([...COMMON_PEPTIDES, ...peptideLogs.map(l => l.peptide_name).filter(Boolean)])].sort();

  const createMutation = useMutation({
    mutationFn: (data) => base44.entities.Protocol.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['protocols'] });
      toast.success('Protocol created');
      setShowForm(false);
    }
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => base44.entities.Protocol.delete(id),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['protocols'] }); toast.success('Protocol removed'); }
  });

  const toggleMutation = useMutation({
    mutationFn: ({ id, status }) => base44.entities.Protocol.update(id, { status: status === 'paused' ? 'active' : 'paused' }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['protocols'] })
  });

  const active = protocols.filter(p => p.status !== 'completed');

  return (
    <div className="p-5 space-y-4">
      {/* Existing protocols */}
      {active.length > 0 && (
        <div className="space-y-3">
          {active.map(p => (
            <ProtocolCard
              key={p.id}
              protocol={p}
              peptideLogs={peptideLogs}
              wellnessLogs={wellnessData}
              isPremium={isPremium}
              onDelete={deleteMutation.mutate}
              onToggle={(protocol) => toggleMutation.mutate({ id: protocol.id, status: protocol.status })}
            />
          ))}
        </div>
      )}

      {/* Create new */}
      {!showForm ? (
        <button
          onClick={() => setShowForm(true)}
          className="w-full flex items-center justify-center gap-2 py-3 rounded-xl border border-dashed border-slate-700 text-slate-400 hover:border-violet-500/50 hover:text-violet-400 transition-colors text-sm"
        >
          <Plus className="w-4 h-4" /> Add New Protocol
        </button>
      ) : (
        <div className="bg-slate-800/50 rounded-2xl border border-slate-700 overflow-hidden">
          <p className="px-5 pt-4 text-sm font-semibold text-white">New Protocol</p>
          <ProtocolForm
            peptideOptions={peptideOptions}
            onSave={createMutation.mutate}
            isSaving={createMutation.isPending}
            onCancel={() => setShowForm(false)}
          />
        </div>
      )}

      {active.length === 0 && !showForm && (
        <p className="text-center text-xs text-slate-600 pb-2">
          Protocols track behavioral compliance from real logs — no placeholders
        </p>
      )}
    </div>
  );
}