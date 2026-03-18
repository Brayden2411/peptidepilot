import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { format } from 'date-fns';
import { Layers, Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import BlendSelector from './BlendSelector';
import { useBlendLibrary } from './useBlendLibrary';
import { logDoseUnified } from '@/components/core/logDoseUnified';
import { EventBus } from '@/components/core/eventBus';

export default function LogBlendForm({ activeCycles = [], userGoals = [], onSuccess, preselectedBlendId = null }) {
  const queryClient = useQueryClient();
  const { blends } = useBlendLibrary();
  const [selectedBlendId, setSelectedBlendId] = useState(preselectedBlendId);
  const [form, setForm] = useState({
    dosage: '',
    unit: 'mcg',
    date: format(new Date(), 'yyyy-MM-dd'),
    time: format(new Date(), 'HH:mm'),
    injection_site: '',
    notes: '',
  });

  const selectedBlend = blends.find(b => b.id === selectedBlendId) || null;

  // Pre-fill dosage/unit/time from blend defaults
  useEffect(() => {
    if (selectedBlend) {
      setForm(f => ({
        ...f,
        dosage: selectedBlend.default_dosage || f.dosage,
        unit: selectedBlend.unit || f.unit,
        time: selectedBlend.default_time || f.time,
      }));
    }
  }, [selectedBlendId]);

  const mutation = useMutation({
    mutationFn: async (data) => {
      const blend = blends.find(b => b.id === data.blend_id);
      if (!blend) throw new Error('Blend not found');

      // Log each peptide in the blend
      for (const peptide_name of blend.peptides) {
        await logDoseUnified({
          peptide_name,
          dosage: data.dosage,
          unit: data.unit,
          date: data.date,
          time: data.time,
          injection_site: data.injection_site || undefined,
          notes: data.notes ? `[Blend: ${blend.name}] ${data.notes}` : `[Blend: ${blend.name}]`,
          source: 'manual',
          activeCycles,
          userGoals,
        });
      }

      // Create a BlendLog record
      await base44.entities.BlendLog.create({
        blend_id: blend.id,
        blend_name: blend.name,
        peptides: blend.peptides,
        dosage: parseFloat(data.dosage),
        unit: data.unit,
        date: data.date,
        time: data.time,
        injection_site: data.injection_site || undefined,
        notes: data.notes,
        source: 'manual',
        status: 'logged',
      });

      // Bump use_count
      await base44.entities.Blend.update(blend.id, {
        use_count: (blend.use_count || 0) + 1,
      });

      EventBus.emit(EventBus.events.LOG_PEPTIDE, { source: 'blend', blend_name: blend.name });
      queryClient.invalidateQueries({ queryKey: ['blendLibrary'] });

      return blend;
    },
    onSuccess: (blend) => {
      onSuccess?.(blend);
    }
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!selectedBlendId) return;
    mutation.mutate({ blend_id: selectedBlendId, ...form });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div className="space-y-1.5">
        <Label className="text-slate-300">Select Blend</Label>
        <BlendSelector value={selectedBlendId} onChange={setSelectedBlendId} placeholder="Choose a blend..." />
        {selectedBlend && (
          <p className="text-xs text-slate-500 pt-1">
            Logs: {selectedBlend.peptides?.join(' • ')}
          </p>
        )}
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <Label className="text-slate-300">Dosage</Label>
          <Input
            type="number"
            step="0.1"
            value={form.dosage}
            onChange={e => setForm(f => ({ ...f, dosage: e.target.value }))}
            placeholder="Amount"
            required
            className="h-11 bg-slate-800 border-slate-700 text-slate-200 placeholder:text-slate-500 focus:border-teal-500 rounded-xl"
          />
        </div>
        <div className="space-y-1.5">
          <Label className="text-slate-300">Unit</Label>
          <Select value={form.unit} onValueChange={v => setForm(f => ({ ...f, unit: v }))}>
            <SelectTrigger className="h-11 bg-slate-800 border-slate-700 text-slate-200 rounded-xl">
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

      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <Label className="text-slate-300">Date</Label>
          <Input
            type="date"
            value={form.date}
            onChange={e => setForm(f => ({ ...f, date: e.target.value }))}
            required
            className="h-11 bg-slate-800 border-slate-700 text-slate-200 focus:border-teal-500 rounded-xl"
          />
        </div>
        <div className="space-y-1.5">
          <Label className="text-slate-300">Time</Label>
          <Input
            type="time"
            value={form.time}
            onChange={e => setForm(f => ({ ...f, time: e.target.value }))}
            className="h-11 bg-slate-800 border-slate-700 text-slate-200 focus:border-teal-500 rounded-xl"
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <Label className="text-slate-300">Injection Site (optional)</Label>
        <Select value={form.injection_site} onValueChange={v => setForm(f => ({ ...f, injection_site: v }))}>
          <SelectTrigger className="h-11 bg-slate-800 border-slate-700 text-slate-200 rounded-xl">
            <SelectValue placeholder="Select site..." />
          </SelectTrigger>
          <SelectContent className="bg-slate-800 border-slate-700 text-slate-200">
            <SelectItem value="abdomen">Abdomen</SelectItem>
            <SelectItem value="thigh">Thigh</SelectItem>
            <SelectItem value="deltoid">Deltoid</SelectItem>
            <SelectItem value="glute">Glute</SelectItem>
            <SelectItem value="subcutaneous">Subcutaneous</SelectItem>
            <SelectItem value="other">Other</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-1.5">
        <Label className="text-slate-300">Notes (optional)</Label>
        <Textarea
          value={form.notes}
          onChange={e => setForm(f => ({ ...f, notes: e.target.value }))}
          placeholder="Any observations..."
          rows={2}
          className="bg-slate-800 border-slate-700 text-slate-200 placeholder:text-slate-500 focus:border-teal-500 resize-none rounded-xl"
        />
      </div>

      <Button
        type="submit"
        disabled={mutation.isPending || !selectedBlendId}
        className="w-full h-12 bg-teal-500 text-slate-950 hover:bg-teal-400 font-semibold rounded-xl gap-2"
      >
        {mutation.isPending ? 'Logging...' : (
          <><Layers className="w-4 h-4" /> Log Blend</>
        )}
      </Button>
    </form>
  );
}