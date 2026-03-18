/**
 * BlendLibraryTab — full blend library UI embedded inside the Log Page's Blends tab.
 * Supports: list blends, create/edit/delete, log now, schedule a cycle.
 */
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Layers, Plus, Pencil, Trash2, Zap, Calendar, ChevronDown, ChevronUp } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import BlendFormModal from './BlendFormModal';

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

function BlendCard({ blend, onEdit, onDelete, onLog, onSchedule, isTemplate }) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
      <div className="p-4">
        <div className="flex items-start justify-between">
          <button
            onClick={() => setExpanded(e => !e)}
            className="flex items-start gap-2.5 flex-1 text-left"
          >
            <div className="w-8 h-8 rounded-lg bg-teal-500/10 border border-teal-500/20 flex items-center justify-center shrink-0 mt-0.5">
              <Layers className="w-4 h-4 text-teal-400" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-semibold text-slate-200">{blend.name}</span>
                {isTemplate && <span className="text-xs bg-slate-700 text-slate-400 px-2 py-0.5 rounded-full">Template</span>}
                {blend.tags?.map(tag => (
                  <span key={tag} className={cn('text-xs px-2 py-0.5 rounded-full', TAG_COLORS[tag] || 'bg-slate-700 text-slate-400')}>{tag}</span>
                ))}
              </div>
              {/* Always-visible peptide list in small print */}
              <p className="text-xs text-slate-500 mt-0.5">{blend.peptides?.join(' • ')}</p>
              {blend.default_dosage > 0 && (
                <p className="text-xs text-slate-600 mt-0.5">{blend.default_dosage} {blend.unit}{blend.default_time ? ` · ${blend.default_time}` : ''}</p>
              )}
            </div>
            <div className="ml-2 text-slate-600">
              {expanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </div>
          </button>
          <div className="flex gap-1 ml-2">
            <button onClick={onEdit} className="p-1.5 text-slate-500 hover:text-teal-400 transition-colors">
              <Pencil className="w-3.5 h-3.5" />
            </button>
            <button onClick={onDelete} className="p-1.5 text-slate-500 hover:text-red-400 transition-colors">
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Expanded details */}
        {expanded && blend.notes && (
          <p className="text-xs text-slate-500 mt-3 pl-10 leading-relaxed">{blend.notes}</p>
        )}

        {/* Action buttons */}
        <div className="flex gap-2 mt-3 pl-10">
          <button
            onClick={onLog}
            className="flex items-center gap-1.5 bg-teal-500 text-slate-950 rounded-lg px-3 py-1.5 text-xs font-semibold hover:bg-teal-400 transition-colors shadow-[0_0_8px_rgba(45,212,191,0.35)]"
          >
            <Zap className="w-3 h-3" /> Log Now
          </button>
          <button
            onClick={onSchedule}
            className="flex items-center gap-1.5 bg-slate-800 text-teal-400 border border-teal-500/30 rounded-lg px-3 py-1.5 text-xs font-medium hover:bg-slate-700 transition-colors"
          >
            <Calendar className="w-3 h-3" /> Schedule
          </button>
          {blend.use_count > 0 && (
            <span className="ml-auto text-xs text-slate-600 self-center">Used {blend.use_count}×</span>
          )}
        </div>
      </div>
    </div>
  );
}

export default function BlendLibraryTab({ onLogBlend }) {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [showForm, setShowForm] = useState(false);
  const [editingBlend, setEditingBlend] = useState(null);
  const [deleteConfirm, setDeleteConfirm] = useState(null);
  const [showPresets, setShowPresets] = useState(false);

  const { data: blends = [], isLoading } = useQuery({
    queryKey: ['blendLibrary'],
    queryFn: () => base44.entities.Blend.list('name', 200),
    staleTime: 30_000,
  });

  const createMutation = useMutation({
    mutationFn: (data) => base44.entities.Blend.create(data),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['blendLibrary'] }); setShowForm(false); setEditingBlend(null); }
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.Blend.update(id, data),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['blendLibrary'] }); setEditingBlend(null); setShowForm(false); }
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => base44.entities.Blend.delete(id),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['blendLibrary'] }); setDeleteConfirm(null); }
  });

  const handleSave = (data) => {
    if (editingBlend) updateMutation.mutate({ id: editingBlend.id, data });
    else createMutation.mutate(data);
  };

  const addTemplate = (template) => {
    createMutation.mutate({ ...template, use_count: 0 });
  };

  const userBlends = blends.filter(b => !b.is_template);
  const templateBlends = blends.filter(b => b.is_template);
  const savedTemplateNames = new Set(templateBlends.map(b => b.name));
  const availablePresets = PRESET_TEMPLATES.filter(t => !savedTemplateNames.has(t.name));

  const openSchedule = (blend) => {
    navigate(createPageUrl('Schedule') + '?blend=' + blend.id);
  };

  if (isLoading) {
    return <div className="py-8 text-center text-slate-500 text-sm">Loading blends...</div>;
  }

  return (
    <div className="space-y-4 mt-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <p className="text-sm text-slate-400">Your multi-peptide stacks</p>
        <Button
          onClick={() => { setEditingBlend(null); setShowForm(true); }}
          size="sm"
          className="bg-teal-500 text-slate-950 hover:bg-teal-400 font-semibold gap-1.5 h-8 text-xs"
        >
          <Plus className="w-3.5 h-3.5" /> New Blend
        </Button>
      </div>

      {/* User blends */}
      {userBlends.length === 0 && templateBlends.length === 0 ? (
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-8 text-center">
          <Layers className="w-10 h-10 text-slate-700 mx-auto mb-3" />
          <p className="text-slate-400 font-medium mb-1">No blends yet</p>
          <p className="text-slate-500 text-sm mb-4">Create a custom blend or add a preset template below.</p>
          <Button onClick={() => setShowForm(true)} size="sm" className="bg-teal-500 text-slate-950 hover:bg-teal-400 font-semibold gap-2">
            <Plus className="w-3.5 h-3.5" /> Create Blend
          </Button>
        </div>
      ) : (
        <>
          {userBlends.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Your Blends</p>
              {userBlends.map(blend => (
                <BlendCard
                  key={blend.id}
                  blend={blend}
                  onEdit={() => { setEditingBlend(blend); setShowForm(true); }}
                  onDelete={() => setDeleteConfirm(blend.id)}
                  onLog={() => onLogBlend(blend)}
                  onSchedule={() => openSchedule(blend)}
                />
              ))}
            </div>
          )}

          {templateBlends.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Template Blends</p>
              {templateBlends.map(blend => (
                <BlendCard
                  key={blend.id}
                  blend={blend}
                  isTemplate
                  onEdit={() => { setEditingBlend(blend); setShowForm(true); }}
                  onDelete={() => setDeleteConfirm(blend.id)}
                  onLog={() => onLogBlend(blend)}
                  onSchedule={() => openSchedule(blend)}
                />
              ))}
            </div>
          )}
        </>
      )}

      {/* Preset templates section */}
      {availablePresets.length > 0 && (
        <div>
          <button
            onClick={() => setShowPresets(s => !s)}
            className="flex items-center gap-2 text-xs font-semibold text-slate-500 uppercase tracking-wide hover:text-teal-400 transition-colors"
          >
            {showPresets ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            Preset Templates ({availablePresets.length} available)
          </button>
          {showPresets && (
            <div className="grid sm:grid-cols-2 gap-2 mt-3">
              {availablePresets.map(preset => (
                <div key={preset.name} className="bg-slate-900 border border-slate-800 rounded-xl p-3 opacity-80">
                  <div className="flex items-start justify-between mb-1">
                    <div>
                      <span className="text-slate-300 font-medium text-sm">{preset.name}</span>
                      {preset.tags?.[0] && (
                        <span className={cn('ml-2 text-xs px-2 py-0.5 rounded-full', TAG_COLORS[preset.tags[0]] || 'bg-slate-700 text-slate-400')}>
                          {preset.tags[0]}
                        </span>
                      )}
                    </div>
                  </div>
                  <p className="text-xs text-slate-500 mb-2">{preset.peptides.join(' • ')}</p>
                  <Button
                    size="sm"
                    onClick={() => addTemplate(preset)}
                    disabled={createMutation.isPending}
                    className="w-full bg-slate-800 text-teal-400 hover:bg-slate-700 text-xs h-7"
                  >
                    <Plus className="w-3 h-3 mr-1" /> Add to Library
                  </Button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Form Modal */}
      {(showForm || editingBlend) && (
        <BlendFormModal
          blend={editingBlend}
          onSave={handleSave}
          onClose={() => { setShowForm(false); setEditingBlend(null); }}
          isSaving={createMutation.isPending || updateMutation.isPending}
        />
      )}

      {/* Delete confirm */}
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