import React, { useState, useEffect } from 'react';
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
import { logDoseUnified } from '@/components/core/logDoseUnified';
import PeptideSelector from '@/components/peptide/PeptideSelector';

const emptyTemplate = { peptide_name: '', dosage: '', unit: 'mcg', notes: '', cycle_association: '' };

export default function QuickLogSection({ isPremium }) {
  const queryClient = useQueryClient();
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null); // null = add new, object = edit
  const [form, setForm] = useState(emptyTemplate);
  const [loggedId, setLoggedId] = useState(null); // id of last tapped card (for brief success state)
  const [user, setUser] = useState(null);

  useEffect(() => {
    base44.auth.me().then(setUser).catch(() => {});
  }, []);

  const { data: templates } = useQuery({
    queryKey: ['quickLogTemplates', user?.email],
    queryFn: () => user ? base44.entities.QuickLogTemplate.filter({ created_by: user.email }, '-created_date', 20) : [],
    initialData: [],
    enabled: isPremium && !!user
  });

  const saveMutation = useMutation({
    mutationFn: (data) => editing
      ? base44.entities.QuickLogTemplate.update(editing.id, data)
      : base44.entities.QuickLogTemplate.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['quickLogTemplates', user?.email] });
      setModalOpen(false);
      setEditing(null);
      setForm(emptyTemplate);
    }
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => base44.entities.QuickLogTemplate.delete(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['quickLogTemplates', user?.email] })
  });

  const logMutation = useMutation({
    mutationFn: async (template) => {
      const now = new Date();
      await logDoseUnified({
        peptide_name: template.peptide_name,
        dosage: template.dosage,
        unit: template.unit,
        notes: template.notes || '',
        date: format(now, 'yyyy-MM-dd'),
        time: format(now, 'HH:mm'),
        source: 'quickLog',
      });
      // increment use_count
      await base44.entities.QuickLogTemplate.update(template.id, {
        use_count: (template.use_count || 0) + 1,
      });
      return template.id;
    },
    onSuccess: (id) => {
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
          <Zap className="w-4 h-4 text-teal-400" />
          <span className="font-semibold text-slate-200">Quick Log</span>
          <span className="bg-teal-500 text-slate-950 px-2 py-0.5 rounded-md text-xs font-semibold">PRO</span>
        </div>
        <div className="relative bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-[0_0_12px_rgba(45,212,191,0.35)] opacity-90">
          {/* blurred preview */}
          <div className="flex gap-3 p-4 overflow-hidden blur-sm pointer-events-none select-none">
            {['BPC-157', 'Ipamorelin', 'TB-500'].map(name => (
              <div key={name} className="shrink-0 w-36 bg-slate-800 border border-slate-700 rounded-xl p-3">
                <p className="font-medium text-teal-400 text-sm truncate">{name}</p>
                <p className="text-xs text-slate-400 mt-1">500 mcg</p>
              </div>
            ))}
          </div>
          {/* overlay */}
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/75 backdrop-blur-sm gap-3">
            <div className="w-10 h-10 rounded-xl bg-slate-800 border border-slate-700 flex items-center justify-center shadow-[0_0_12px_rgba(45,212,191,0.35)]">
              <Lock className="w-5 h-5 text-teal-400" />
            </div>
            <p className="text-sm font-semibold text-slate-200">Quick Log is a Pro feature</p>
            <p className="text-xs text-slate-400">Save templates & log in one tap</p>
            <Link to={createPageUrl('Premium')}>
              <button className="bg-teal-500 text-slate-950 rounded-xl px-4 py-2.5 font-semibold text-sm shadow-[0_0_12px_rgba(45,212,191,0.35)] hover:bg-teal-400 transition-colors">
                Unlock with Pro
              </button>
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
          <Zap className="w-4 h-4 text-teal-400" />
          <span className="font-semibold text-slate-200">Quick Log</span>
        </div>
        <button
          onClick={openAdd}
          className="flex items-center gap-1.5 text-xs bg-slate-800 border border-slate-700 text-slate-200 rounded-lg px-3 py-2 hover:bg-slate-700 transition"
        >
          <Plus className="w-3.5 h-3.5" /> Add Template
        </button>
      </div>

      {templates.length === 0 ? (
        <button
          onClick={openAdd}
          className="w-full border-2 border-dashed border-slate-700 rounded-xl p-6 text-center text-slate-500 hover:border-teal-500/50 hover:text-teal-400 transition-colors"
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
                  "shrink-0 w-44 bg-slate-900 border rounded-xl p-4 relative group transition-all",
                  isLogged
                    ? "border-teal-500/50 shadow-[0_0_12px_rgba(45,212,191,0.35)]"
                    : "border-slate-800 hover:border-teal-500/40 hover:shadow-[0_0_12px_rgba(45,212,191,0.2)]"
                )}
              >
                {/* Edit & delete — top right */}
                <div className="absolute top-2 right-2 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button onClick={() => openEdit(t)} className="p-1 rounded-lg bg-slate-800 border border-slate-700 hover:bg-slate-700 text-slate-400 hover:text-slate-200 transition">
                    <Pencil className="w-3 h-3" />
                  </button>
                  <button onClick={() => deleteMutation.mutate(t.id)} className="p-1 rounded-lg bg-slate-800 border border-slate-700 hover:bg-red-500/10 text-slate-400 hover:text-red-400 transition">
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>

                {/* Content */}
                <p className="text-teal-400 font-medium text-sm truncate pr-10 mb-0.5">{t.peptide_name}</p>
                <p className="text-slate-400 text-sm">{t.dosage} {t.unit}</p>
                {t.notes && <p className="text-slate-500 text-xs mt-1 truncate">{t.notes}</p>}

                <div className="border-t border-slate-800 my-3" />

                {/* Quick Log button */}
                <button
                  className={cn(
                    "w-full flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-semibold transition-all",
                    isLogged
                      ? "bg-teal-500/20 text-teal-300 cursor-default"
                      : "bg-teal-500 text-slate-950 shadow-[0_0_12px_rgba(45,212,191,0.35)] hover:bg-teal-400"
                  )}
                  onClick={() => !isLogged && logMutation.mutate(t)}
                  disabled={logMutation.isPending || isLogged}
                >
                  {isLogged ? <><Check className="w-3 h-3" /> Logged!</> : <><Zap className="w-3 h-3" /> Quick Log</>}
                </button>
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
              <PeptideSelector
                value={form.peptide_name}
                onChange={(v) => setForm({ ...form, peptide_name: v })}
                placeholder="Search peptide..."
              />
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
            <Button type="submit" className="w-full rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-semibold shadow-[0_0_12px_rgba(45,212,191,0.35)]" disabled={saveMutation.isPending || !form.peptide_name}>
              {saveMutation.isPending ? 'Saving...' : editing ? 'Save Changes' : 'Create Template'}
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}