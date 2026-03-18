import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Layers, Plus, Pencil, Trash2, Zap } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import BlendFormModal from '@/components/blend/BlendFormModal';

const TAG_COLORS = {
  Recovery: 'bg-emerald-500/20 text-emerald-400',
  Sleep: 'bg-indigo-500/20 text-indigo-400',
  Performance: 'bg-orange-500/20 text-orange-400',
  Longevity: 'bg-pink-500/20 text-pink-400',
  'Fat Loss': 'bg-amber-500/20 text-amber-400',
  'Muscle Gain': 'bg-red-500/20 text-red-400',
};

const PRESET_TEMPLATES = [
  { name: 'Recovery Stack', peptides: ['BPC-157', 'TB-500'], tags: ['Recovery'], default_dosage: 500, unit: 'mcg', default_time: '08:00', notes: 'BPC-157 accelerates healing; TB-500 promotes tissue repair and flexibility.', is_template: true },
  { name: 'Sleep Stack', peptides: ['CJC-1295', 'Epitalon'], tags: ['Sleep'], default_dosage: 200, unit: 'mcg', default_time: '21:00', notes: 'CJC-1295 boosts GH release during sleep; Epitalon regulates circadian rhythm.', is_template: true },
  { name: 'Fat Loss Stack', peptides: ['AOD-9604', 'MOTS-C'], tags: ['Fat Loss'], default_dosage: 300, unit: 'mcg', default_time: '07:00', notes: 'AOD-9604 targets adipose tissue; MOTS-C improves metabolic flexibility.', is_template: true },
  { name: 'Longevity Stack', peptides: ['Epitalon', 'FOXO4-DRI'], tags: ['Longevity'], default_dosage: 200, unit: 'mcg', default_time: '08:00', notes: 'Epitalon extends telomeres; FOXO4-DRI clears senescent cells.', is_template: true },
  { name: 'Muscle Growth Stack', peptides: ['IGF-1 LR3', 'CJC-1295', 'Ipamorelin'], tags: ['Performance'], default_dosage: 400, unit: 'mcg', default_time: '07:30', notes: 'IGF-1 LR3 drives muscle hypertrophy; CJC-1295 + Ipamorelin maximize GH pulse.', is_template: true },
];

export default function BlendLibrary() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [showForm, setShowForm] = useState(false);
  const [editingBlend, setEditingBlend] = useState(null);
  const [deleteConfirm, setDeleteConfirm] = useState(null);

  const { data: blends = [], isLoading } = useQuery({
    queryKey: ['blendLibrary'],
    queryFn: () => base44.entities.Blend.list('name', 200),
    staleTime: 30_000,
  });

  const createMutation = useMutation({
    mutationFn: (data) => base44.entities.Blend.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['blendLibrary'] });
      setShowForm(false);
    }
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.Blend.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['blendLibrary'] });
      setEditingBlend(null);
    }
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => base44.entities.Blend.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['blendLibrary'] });
      setDeleteConfirm(null);
    }
  });

  const handleSave = (data) => {
    if (editingBlend) {
      updateMutation.mutate({ id: editingBlend.id, data });
    } else {
      createMutation.mutate(data);
    }
  };

  const addTemplate = (template) => {
    createMutation.mutate({ ...template, use_count: 0 });
  };

  const userBlends = blends.filter(b => !b.is_template);
  const templateBlends = blends.filter(b => b.is_template);
  const savedTemplateNames = new Set(templateBlends.map(b => b.name));
  const availablePresets = PRESET_TEMPLATES.filter(t => !savedTemplateNames.has(t.name));

  return (
    <div className="min-h-screen bg-slate-950">
      <div className="max-w-3xl mx-auto px-4 py-8 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <Link to={createPageUrl('Home')} className="inline-flex items-center gap-2 text-slate-500 hover:text-slate-200 mb-3 text-sm">
              <ArrowLeft className="w-4 h-4" /> Back
            </Link>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-teal-500/10 border border-teal-500/20 flex items-center justify-center">
                <Layers className="w-5 h-5 text-teal-400" />
              </div>
              <div>
                <h1 className="text-2xl font-semibold text-slate-200">Blend Library</h1>
                <p className="text-sm text-slate-400">Multi-peptide combinations</p>
              </div>
            </div>
          </div>
          <Button
            onClick={() => { setEditingBlend(null); setShowForm(true); }}
            className="bg-teal-500 text-slate-950 hover:bg-teal-400 font-semibold gap-2"
          >
            <Plus className="w-4 h-4" /> New Blend
          </Button>
        </div>

        {/* User Blends */}
        {isLoading ? (
          <div className="bg-slate-900 rounded-2xl border border-slate-800 p-8 text-center">
            <p className="text-slate-500">Loading blends...</p>
          </div>
        ) : userBlends.length === 0 ? (
          <div className="bg-slate-900 rounded-2xl border border-slate-800 p-8 text-center">
            <Layers className="w-10 h-10 text-slate-700 mx-auto mb-3" />
            <p className="text-slate-400 font-medium mb-1">No blends yet</p>
            <p className="text-slate-500 text-sm mb-4">Create a custom blend or add a preset template below.</p>
            <Button onClick={() => setShowForm(true)} className="bg-teal-500 text-slate-950 hover:bg-teal-400 font-semibold gap-2">
              <Plus className="w-4 h-4" /> Create Blend
            </Button>
          </div>
        ) : (
          <div className="space-y-3">
            <h2 className="text-sm font-semibold text-slate-400 uppercase tracking-wide">Your Blends</h2>
            {userBlends.map(blend => (
              <BlendCard
                key={blend.id}
                blend={blend}
                onEdit={() => { setEditingBlend(blend); setShowForm(true); }}
                onDelete={() => setDeleteConfirm(blend.id)}
                onLog={() => navigate(createPageUrl('LogPeptide') + '?blend=' + blend.id)}
              />
            ))}
          </div>
        )}

        {/* Template Blends */}
        {templateBlends.length > 0 && (
          <div className="space-y-3">
            <h2 className="text-sm font-semibold text-slate-400 uppercase tracking-wide">Template Blends</h2>
            {templateBlends.map(blend => (
              <BlendCard
                key={blend.id}
                blend={blend}
                onEdit={() => { setEditingBlend(blend); setShowForm(true); }}
                onDelete={() => setDeleteConfirm(blend.id)}
                onLog={() => navigate(createPageUrl('LogPeptide') + '?blend=' + blend.id)}
                isTemplate
              />
            ))}
          </div>
        )}

        {/* Preset Templates */}
        {availablePresets.length > 0 && (
          <div className="space-y-3">
            <h2 className="text-sm font-semibold text-slate-400 uppercase tracking-wide">Preset Templates</h2>
            <p className="text-xs text-slate-500">Add these pre-built stacks to your library.</p>
            <div className="grid sm:grid-cols-2 gap-3">
              {availablePresets.map(preset => (
                <div key={preset.name} className="bg-slate-900 border border-slate-800 rounded-xl p-4 opacity-75">
                  <div className="flex items-start justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <Layers className="w-4 h-4 text-slate-500" />
                      <span className="text-slate-300 font-medium text-sm">{preset.name}</span>
                    </div>
                    {preset.tags?.[0] && (
                      <span className={cn('text-xs px-2 py-0.5 rounded-full', TAG_COLORS[preset.tags[0]] || 'bg-slate-700 text-slate-400')}>
                        {preset.tags[0]}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500 mb-3">{preset.peptides.join(' • ')}</p>
                  <Button
                    size="sm"
                    onClick={() => addTemplate(preset)}
                    disabled={createMutation.isPending}
                    className="w-full bg-slate-800 text-teal-400 hover:bg-slate-700 text-xs h-8"
                  >
                    <Plus className="w-3 h-3 mr-1" /> Add to Library
                  </Button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Form Modal */}
      {(showForm || editingBlend) && (
        <BlendFormModal
          blend={editingBlend}
          onSave={handleSave}
          onClose={() => { setShowForm(false); setEditingBlend(null); }}
          isSaving={createMutation.isPending || updateMutation.isPending}
        />
      )}

      {/* Delete Confirm */}
      {deleteConfirm && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="bg-slate-900 rounded-2xl border border-slate-800 p-6 max-w-sm w-full">
            <h3 className="text-slate-200 font-semibold mb-2">Delete Blend?</h3>
            <p className="text-slate-400 text-sm mb-4">This won't delete existing blend logs.</p>
            <div className="flex gap-3">
              <Button variant="ghost" onClick={() => setDeleteConfirm(null)} className="flex-1 text-slate-400 hover:bg-slate-800">Cancel</Button>
              <Button onClick={() => deleteMutation.mutate(deleteConfirm)} disabled={deleteMutation.isPending} className="flex-1 bg-red-500/20 text-red-400 hover:bg-red-500/30 border border-red-500/30">
                {deleteMutation.isPending ? 'Deleting...' : 'Delete'}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function BlendCard({ blend, onEdit, onDelete, onLog, isTemplate }) {
  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-2.5 mb-2">
          <div className="w-8 h-8 rounded-lg bg-teal-500/10 border border-teal-500/20 flex items-center justify-center shrink-0">
            <Layers className="w-4 h-4 text-teal-400" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-semibold text-slate-200">{blend.name}</span>
              {isTemplate && (
                <span className="text-xs bg-slate-700 text-slate-400 px-2 py-0.5 rounded-full">Template</span>
              )}
            </div>
            {blend.default_dosage > 0 && (
              <p className="text-xs text-slate-500">{blend.default_dosage} {blend.unit}{blend.default_time ? ` · ${blend.default_time}` : ''}</p>
            )}
          </div>
        </div>
        <div className="flex gap-2">
          <button onClick={onEdit} className="p-1.5 text-slate-500 hover:text-teal-400 transition-colors">
            <Pencil className="w-3.5 h-3.5" />
          </button>
          <button onClick={onDelete} className="p-1.5 text-slate-500 hover:text-red-400 transition-colors">
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
      <p className="text-sm text-slate-400 mb-2 pl-10">{blend.peptides?.join(' • ')}</p>
      {blend.tags?.length > 0 && (
        <div className="flex flex-wrap gap-1.5 pl-10">
          {blend.tags.map(tag => (
            <span key={tag} className={cn('text-xs px-2 py-0.5 rounded-full', TAG_COLORS[tag] || 'bg-slate-700 text-slate-400')}>
              {tag}
            </span>
          ))}
        </div>
      )}
      {blend.notes && <p className="text-xs text-slate-500 mt-2 pl-10">{blend.notes}</p>}
      <div className="flex items-center justify-between mt-3 pl-10">
        {blend.use_count > 0 && (
          <p className="text-xs text-slate-600">Used {blend.use_count}×</p>
        )}
        <button
          onClick={onLog}
          className="ml-auto flex items-center gap-1.5 bg-teal-500 text-slate-950 rounded-lg px-3 py-1.5 text-xs font-semibold hover:bg-teal-400 transition-colors shadow-[0_0_8px_rgba(45,212,191,0.35)]"
        >
          <Zap className="w-3 h-3" /> Log Now
        </button>
      </div>
    </div>
  );
}