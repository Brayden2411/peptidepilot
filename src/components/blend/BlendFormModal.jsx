import React, { useState } from 'react';
import { X, Plus, Layers } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import PeptideSelector from '@/components/peptide/PeptideSelector';

const BLEND_TAGS = ['Recovery', 'Sleep', 'Performance', 'Longevity', 'Fat Loss', 'Muscle Gain'];

const EMPTY = {
  name: '',
  peptides: [],
  default_dosage: '',
  unit: 'mcg',
  default_time: '',
  tags: [],
  notes: '',
};

export default function BlendFormModal({ blend, onSave, onClose, isSaving }) {
  const [form, setForm] = useState(blend ? {
    ...blend,
    default_dosage: blend.default_dosage || '',
    default_time: blend.default_time || '',
    tags: blend.tags || [],
    notes: blend.notes || '',
  } : { ...EMPTY });

  const toggleTag = (tag) => {
    setForm(f => ({
      ...f,
      tags: f.tags.includes(tag) ? f.tags.filter(t => t !== tag) : [...f.tags, tag]
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave({ ...form, default_dosage: parseFloat(form.default_dosage) || 0 });
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
      <div className="bg-slate-900 rounded-2xl border border-slate-800 w-full max-w-lg shadow-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-5 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <Layers className="w-5 h-5 text-teal-400" />
            <h2 className="text-lg font-semibold text-slate-200">{blend ? 'Edit Blend' : 'New Blend'}</h2>
          </div>
          <button onClick={onClose} className="text-slate-500 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div className="space-y-1.5">
            <Label className="text-slate-300">Blend Name</Label>
            <Input
              value={form.name}
              onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
              placeholder="e.g. Recovery Stack"
              required
              className="bg-slate-800 border-slate-700 text-slate-200 placeholder:text-slate-500 focus:border-teal-500"
            />
          </div>

          <div className="space-y-1.5">
            <Label className="text-slate-300">Peptides in this blend</Label>
            <PeptideSelector
              value={form.peptides}
              onChange={(v) => setForm(f => ({ ...f, peptides: v }))}
              multi
              placeholder="Add peptides..."
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-slate-300">Default Dosage</Label>
              <Input
                type="number"
                step="0.1"
                value={form.default_dosage}
                onChange={e => setForm(f => ({ ...f, default_dosage: e.target.value }))}
                placeholder="Amount"
                className="bg-slate-800 border-slate-700 text-slate-200 placeholder:text-slate-500 focus:border-teal-500"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-slate-300">Unit</Label>
              <Select value={form.unit} onValueChange={v => setForm(f => ({ ...f, unit: v }))}>
                <SelectTrigger className="bg-slate-800 border-slate-700 text-slate-200">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-slate-800 border-slate-700 text-slate-200">
                  <SelectItem value="mcg">mcg</SelectItem>
                  <SelectItem value="mg">mg</SelectItem>
                  <SelectItem value="IU">IU</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label className="text-slate-300">Default Time (optional)</Label>
            <Input
              type="time"
              value={form.default_time}
              onChange={e => setForm(f => ({ ...f, default_time: e.target.value }))}
              className="bg-slate-800 border-slate-700 text-slate-200 focus:border-teal-500"
            />
          </div>

          <div className="space-y-1.5">
            <Label className="text-slate-300">Tags</Label>
            <div className="flex flex-wrap gap-2">
              {BLEND_TAGS.map(tag => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => toggleTag(tag)}
                  className={`px-3 py-1 rounded-full text-xs font-medium transition-colors ${
                    form.tags.includes(tag)
                      ? 'bg-teal-500 text-slate-950'
                      : 'bg-slate-800 text-slate-400 hover:bg-slate-700'
                  }`}
                >
                  {tag}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label className="text-slate-300">Notes (optional)</Label>
            <Textarea
              value={form.notes}
              onChange={e => setForm(f => ({ ...f, notes: e.target.value }))}
              placeholder="Any notes about this blend..."
              rows={2}
              className="bg-slate-800 border-slate-700 text-slate-200 placeholder:text-slate-500 focus:border-teal-500 resize-none"
            />
          </div>

          <div className="flex gap-3 pt-2">
            <Button type="button" variant="ghost" onClick={onClose} className="flex-1 text-slate-400 hover:text-white hover:bg-slate-800">
              Cancel
            </Button>
            <Button type="submit" disabled={isSaving || form.peptides.length === 0} className="flex-1 bg-teal-500 text-slate-950 hover:bg-teal-400 font-semibold">
              {isSaving ? 'Saving...' : blend ? 'Save Changes' : 'Create Blend'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}