import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Zap, Plus, Lock, Crown, Pencil, Trash2, Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';
import { EventBus } from '@/components/core/eventBus';

const emptyTemplate = { peptide_name: '', dosage: '', unit: 'mcg', notes: '', cycle_association: '' };

export default function QuickLogSection({ isPremium, peptideNames = [] }) {
  const queryClient = useQueryClient();
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null); // null = add new, object = edit
  const [form, setForm] = useState(emptyTemplate);
  const [loggedId, setLoggedId] = useState(null); // id of last tapped card (for brief success state)

  const { data: templates } = useQuery({
    queryKey: ['quickLogTemplates'],
    queryFn: () => base44.entities.QuickLogTemplate.list('-created_date', 20),
    initialData: [],
    enabled: isPremium
  });

  const saveMutation = useMutation({
    mutationFn: (data) => editing
      ? base44.entities.QuickLogTemplate.update(editing.id, data)
      : base44.entities.QuickLogTemplate.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['quickLogTemplates'] });
      setModalOpen(false);
      setEditing(null);
      setForm(emptyTemplate);
    }
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => base44.entities.QuickLogTemplate.delete(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['quickLogTemplates'] })
  });

  const logMutation = useMutation({
    mutationFn: async (template) => {
      const now = new Date();
      const logEntry = {
        peptide_name: template.peptide_name,
        dosage: parseFloat(template.dosage),
        unit: template.unit,
        notes: template.notes || '',
        date: format(now, 'yyyy-MM-dd'),
        time: format(now, 'HH:mm'),
      };
      console.log('[QuickLog] Creating PeptideLog:', logEntry);
      await base44.entities.PeptideLog.create(logEntry);
      // increment use_count
      await base44.entities.QuickLogTemplate.update(template.id, {
        use_count: (template.use_count || 0) + 1
      });
      return template.id;
    },
    onSuccess: (id) => {
      // Invalidate AND refetch so Goals tracker picks it up immediately
      queryClient.invalidateQueries({ queryKey: ['peptideLogs'] });
      queryClient.refetchQueries({ queryKey: ['peptideLogs'] });
      queryClient.invalidateQueries({ queryKey: ['quickLogTemplates'] });
      console.log('[QuickLog] Logged — invalidated peptideLogs cache');
      setLoggedId(id);
      setTimeout(() => setLoggedId(null), 2000);
    }
  });

  const openAdd = () => { setEditing(null); setForm(emptyTemplate); setModalOpen(true); };
  const openEdit = (t) => { setEditing(t); setForm({ peptide_name: t.peptide_name, dosage: t.dosage, unit: t.unit, notes: t.notes || '', cycle_association: t.cycle_association || '' }); setModalOpen(true); };

  const handleSubmit = (e) => {
    e.preventDefault();
    saveMutation.mutate({ ...form, dosage: parseFloat(form.dosage) });
  };

  // ── Premium gate ──────────────────────────────────────────────────────────
  if (!isPremium) {
    return (
      <div className="mb-8">
        <div className="flex items-center gap-2 mb-3">
          <Zap className="w-4 h-4 text-amber-500" />
          <span className="font-semibold text-slate-700">Quick Log</span>
          <span className="text-xs bg-amber-100 text-amber-600 px-2 py-0.5 rounded-full font-medium">PRO</span>
        </div>
        <div className="relative rounded-2xl overflow-hidden border border-slate-200">
          {/* blurred preview */}
          <div className="flex gap-3 p-4 overflow-hidden blur-sm pointer-events-none select-none">
            {['BPC-157', 'Ipamorelin', 'TB-500'].map(name => (
              <div key={name} className="shrink-0 w-36 bg-white border border-slate-100 rounded-xl p-3 shadow-sm">
                <p className="font-semibold text-slate-800 text-sm truncate">{name}</p>
                <p className="text-xs text-slate-400 mt-1">500 mcg</p>
              </div>
            ))}
          </div>
          {/* overlay */}
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-white/80 backdrop-blur-sm gap-3">
            <div className="w-10 h-10 rounded-full bg-amber-100 flex items-center justify-center">
              <Lock className="w-5 h-5 text-amber-500" />
            </div>
            <p className="text-sm font-medium text-slate-700">Quick Log is a Premium feature</p>
            <Link to={createPageUrl('Premium')}>
              <Button size="sm" className="bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 rounded-xl gap-1.5">
                <Crown className="w-3.5 h-3.5" /> Upgrade
              </Button>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // ── Premium UI ────────────────────────────────────────────────────────────
  return (
    <div className="mb-8">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <Zap className="w-4 h-4 text-violet-500" />
          <span className="font-semibold text-slate-700">Quick Log</span>
        </div>
        <Button size="sm" variant="outline" onClick={openAdd} className="rounded-xl gap-1.5 text-xs">
          <Plus className="w-3.5 h-3.5" /> Add Quick Log
        </Button>
      </div>

      {templates.length === 0 ? (
        <button
          onClick={openAdd}
          className="w-full border-2 border-dashed border-slate-200 rounded-2xl p-6 text-center text-slate-400 hover:border-violet-300 hover:text-violet-500 transition-colors"
        >
          <Plus className="w-6 h-6 mx-auto mb-1" />
          <p className="text-sm">Create your first Quick Log template</p>
        </button>
      ) : (
        <div className="flex gap-3 overflow-x-auto pb-2 -mx-1 px-1">
          {templates.map(t => {
            const isLogged = loggedId === t.id;
            return (
              <div
                key={t.id}
                className={cn(
                  "shrink-0 w-40 bg-white border rounded-2xl p-4 shadow-sm relative group transition-all",
                  isLogged ? "border-emerald-300 bg-emerald-50" : "border-slate-100 hover:border-violet-300 hover:shadow-md"
                )}
              >
                {/* Tap area */}
                <button
                  className="w-full text-left"
                  onClick={() => !isLogged && logMutation.mutate(t)}
                  disabled={logMutation.isPending}
                >
                  <p className="font-semibold text-slate-800 text-sm truncate pr-6">{t.peptide_name}</p>
                  <p className="text-xs text-slate-500 mt-1">{t.dosage} {t.unit}</p>
                  {t.notes && <p className="text-xs text-slate-400 mt-1 truncate">{t.notes}</p>}
                  <div className={cn(
                    "mt-3 flex items-center justify-center gap-1 rounded-lg py-1.5 text-xs font-medium transition-all",
                    isLogged
                      ? "bg-emerald-100 text-emerald-700"
                      : "bg-violet-50 text-violet-600 group-hover:bg-violet-100"
                  )}>
                    {isLogged ? <><Check className="w-3 h-3" /> Logged!</> : <><Zap className="w-3 h-3" /> Quick Log</>}
                  </div>
                </button>

                {/* Edit & delete actions */}
                <div className="absolute top-2 right-2 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button onClick={() => openEdit(t)} className="p-1 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-700">
                    <Pencil className="w-3 h-3" />
                  </button>
                  <button onClick={() => deleteMutation.mutate(t.id)} className="p-1 rounded-lg hover:bg-red-50 text-slate-400 hover:text-red-500">
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add / Edit Modal */}
      <Dialog open={modalOpen} onOpenChange={(v) => { setModalOpen(v); if (!v) { setEditing(null); setForm(emptyTemplate); } }}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>{editing ? 'Edit Quick Log' : 'New Quick Log Template'}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4 pt-2">
            <div className="space-y-1.5">
              <Label>Peptide</Label>
              <Select value={form.peptide_name} onValueChange={(v) => setForm({ ...form, peptide_name: v })}>
                <SelectTrigger className="rounded-xl h-11">
                  <SelectValue placeholder="Select peptide" />
                </SelectTrigger>
                <SelectContent className="max-h-60">
                  {peptideNames.map(name => <SelectItem key={name} value={name}>{name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Dosage</Label>
                <Input type="number" step="0.1" value={form.dosage} onChange={(e) => setForm({ ...form, dosage: e.target.value })} className="h-11 rounded-xl" required />
              </div>
              <div className="space-y-1.5">
                <Label>Unit</Label>
                <Select value={form.unit} onValueChange={(v) => setForm({ ...form, unit: v })}>
                  <SelectTrigger className="h-11 rounded-xl"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="mcg">mcg</SelectItem>
                    <SelectItem value="mg">mg</SelectItem>
                    <SelectItem value="IU">IU</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Notes <span className="text-slate-400 font-normal">(optional)</span></Label>
              <Textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} className="rounded-xl resize-none" rows={2} />
            </div>
            <div className="space-y-1.5">
              <Label>Cycle Association <span className="text-slate-400 font-normal">(optional)</span></Label>
              <Input value={form.cycle_association} onChange={(e) => setForm({ ...form, cycle_association: e.target.value })} className="h-11 rounded-xl" placeholder="e.g. Morning protocol" />
            </div>
            <Button type="submit" className="w-full rounded-xl bg-gradient-to-r from-violet-500 to-purple-600 hover:from-violet-600 hover:to-purple-700" disabled={saveMutation.isPending || !form.peptide_name}>
              {saveMutation.isPending ? 'Saving...' : editing ? 'Save Changes' : 'Create Template'}
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}