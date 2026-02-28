import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Plus, Trash2, Pill } from 'lucide-react';
import { toast } from 'sonner';

const ACTION_CATEGORIES = [
  { value: 'peptide',   label: '💊 Peptide dose',     autoTrack: 'peptide_log' },
  { value: 'hydration', label: '💧 Hydration',         autoTrack: 'wellness_energy' },
  { value: 'sleep',     label: '🌙 Sleep',             autoTrack: 'wellness_sleep' },
  { value: 'nutrition', label: '🥗 Nutrition/Macros',  autoTrack: 'wellness_energy' },
  { value: 'movement',  label: '🏃 Movement/Steps',    autoTrack: 'wellness_recovery' },
  { value: 'recovery',  label: '❤️ Recovery',          autoTrack: 'wellness_recovery' },
  { value: 'mindset',   label: '🧠 Mindset/Mood',      autoTrack: 'wellness_mood' },
  { value: 'other',     label: '📌 Other',             autoTrack: null },
];

const COMMON_PEPTIDES = ['BPC-157', 'TB-500', 'Ipamorelin', 'CJC-1295', 'Semaglutide', 'PT-141', 'Semax', 'Selank', 'DSIP', 'Epithalon', 'GHK-Cu', 'SS-31'];

const newAction = (category) => {
  const cfg = ACTION_CATEGORIES.find(c => c.value === category) || ACTION_CATEGORIES[0];
  return {
    id: `${Date.now()}-${Math.random()}`,
    label: cfg.label.split(' ').slice(1).join(' '),
    category: cfg.value,
    auto_track_from: cfg.autoTrack,
  };
};

export default function ProtocolBuilder({ open, onClose, peptideLogs = [], existingProtocol = null }) {
  const queryClient = useQueryClient();
  const [name, setName] = useState(existingProtocol?.name || '');
  const [peptideAnchor, setPeptideAnchor] = useState(existingProtocol?.peptide_anchor || '');
  const [actions, setActions] = useState(existingProtocol?.actions || [
    { id: '1', label: 'Log peptide dose', category: 'peptide', auto_track_from: 'peptide_log' },
    { id: '2', label: 'Log recovery score', category: 'recovery', auto_track_from: 'wellness_recovery' },
    { id: '3', label: 'Log sleep quality', category: 'sleep', auto_track_from: 'wellness_sleep' },
  ]);

  // Unique peptide names from logs
  const peptideOptions = [...new Set([...COMMON_PEPTIDES, ...peptideLogs.map(l => l.peptide_name).filter(Boolean)])].sort();

  const saveMutation = useMutation({
    mutationFn: (data) => existingProtocol
      ? base44.entities.Protocol.update(existingProtocol.id, data)
      : base44.entities.Protocol.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['protocols'] });
      toast.success(existingProtocol ? 'Protocol updated' : 'Protocol created');
      onClose();
    }
  });

  const addAction = () => setActions(prev => [...prev, newAction('recovery')]);

  const updateAction = (id, field, value) =>
    setActions(prev => prev.map(a => a.id === id ? { ...a, [field]: value } : a));

  const removeAction = (id) =>
    setActions(prev => prev.filter(a => a.id !== id));

  const handleSave = (e) => {
    e.preventDefault();
    if (!name || !peptideAnchor) { toast.error('Name and peptide anchor required'); return; }
    saveMutation.mutate({ name, peptide_anchor: peptideAnchor, actions, status: 'active' });
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{existingProtocol ? 'Edit Protocol' : 'Build New Protocol'}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSave} className="space-y-5 pt-2">
          {/* Name */}
          <div className="space-y-1.5">
            <Label>Protocol Name</Label>
            <Input value={name} onChange={e => setName(e.target.value)} placeholder="e.g. BPC-157 Recovery Stack" className="h-10 rounded-xl" required />
          </div>

          {/* Peptide anchor */}
          <div className="space-y-1.5">
            <Label>Peptide Anchor</Label>
            <Select value={peptideAnchor} onValueChange={setPeptideAnchor}>
              <SelectTrigger className="h-10 rounded-xl">
                <SelectValue placeholder="Select primary peptide" />
              </SelectTrigger>
              <SelectContent>
                {peptideOptions.map(p => <SelectItem key={p} value={p}>{p}</SelectItem>)}
              </SelectContent>
            </Select>
            <p className="text-xs text-slate-400">All compliance is anchored to this peptide's logs</p>
          </div>

          {/* Daily actions */}
          <div className="space-y-2">
            <Label>Daily Actions</Label>
            <div className="space-y-2">
              {actions.map((action) => (
                <div key={action.id} className="flex gap-2 items-center">
                  <Select
                    value={action.category}
                    onValueChange={(v) => {
                      const cfg = ACTION_CATEGORIES.find(c => c.value === v);
                      updateAction(action.id, 'category', v);
                      updateAction(action.id, 'auto_track_from', cfg?.autoTrack || null);
                    }}
                  >
                    <SelectTrigger className="h-9 w-36 rounded-xl text-xs shrink-0">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {ACTION_CATEGORIES.map(c => <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>)}
                    </SelectContent>
                  </Select>
                  <Input
                    value={action.label}
                    onChange={e => updateAction(action.id, 'label', e.target.value)}
                    className="h-9 rounded-xl text-sm flex-1"
                    placeholder="Action label"
                  />
                  <button type="button" onClick={() => removeAction(action.id)} className="text-slate-300 hover:text-red-500 shrink-0">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
            <Button type="button" variant="outline" size="sm" className="w-full rounded-xl gap-1.5 text-xs mt-1" onClick={addAction}>
              <Plus className="w-3.5 h-3.5" /> Add Action
            </Button>
            <p className="text-xs text-slate-400">Actions auto-complete when you log the matching data (no manual tapping needed)</p>
          </div>

          <Button type="submit" className="w-full rounded-xl bg-gradient-to-r from-violet-500 to-purple-600" disabled={saveMutation.isPending}>
            {saveMutation.isPending ? 'Saving...' : existingProtocol ? 'Update Protocol' : 'Create Protocol'}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}