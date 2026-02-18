import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { format } from 'date-fns';
import { ArrowLeft, Check, Pill, Clock, MapPin } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Link } from 'react-router-dom';

const commonPeptides = [
  "BPC-157", "TB-500", "Ipamorelin", "CJC-1295", "Sermorelin", 
  "Tesamorelin", "GHK-Cu", "Epithalon", "DSIP", "Selank",
  "Semax", "Thymosin Alpha-1", "PT-141", "Kisspeptin", "AOD-9604"
];

export default function LogPeptide() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [showSuccess, setShowSuccess] = useState(false);

  const [formData, setFormData] = useState({
    peptide_name: '',
    dosage: '',
    unit: 'mcg',
    date: format(new Date(), 'yyyy-MM-dd'),
    time: format(new Date(), 'HH:mm'),
    injection_site: '',
    notes: ''
  });

  const { data: peptides } = useQuery({
    queryKey: ['peptides'],
    queryFn: () => base44.entities.Peptide.list(),
    initialData: []
  });

  const allPeptideNames = [...new Set([
    ...commonPeptides,
    ...peptides.map(p => p.name)
  ])].sort();

  const mutation = useMutation({
    mutationFn: (data) => base44.entities.PeptideLog.create({
      ...data,
      dosage: parseFloat(data.dosage)
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['peptideLogs'] });
      setShowSuccess(true);
      setTimeout(() => navigate(createPageUrl('Home')), 1500);
    }
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    mutation.mutate(formData);
  };

  if (showSuccess) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-3xl p-12 shadow-lg text-center max-w-md w-full">
          <div className="w-20 h-20 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-6">
            <Check className="w-10 h-10 text-emerald-600" />
          </div>
          <h2 className="text-2xl font-semibold text-slate-900 mb-2">Logged Successfully!</h2>
          <p className="text-slate-500">Your peptide dose has been recorded.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="max-w-2xl mx-auto px-4 py-8">
        <Link to={createPageUrl('Home')} className="inline-flex items-center gap-2 text-slate-600 hover:text-slate-900 mb-6">
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Dashboard</span>
        </Link>

        <div className="bg-white rounded-3xl shadow-sm border border-slate-100 overflow-hidden">
          <div className="bg-gradient-to-br from-violet-500 to-purple-600 p-8 text-white">
            <div className="flex items-center gap-3 mb-2">
              <Pill className="w-6 h-6" />
              <h1 className="text-2xl font-semibold">Log Peptide</h1>
            </div>
            <p className="text-violet-100">Record your peptide administration</p>
          </div>

          <form onSubmit={handleSubmit} className="p-8 space-y-6">
            <div className="space-y-2">
              <Label className="text-slate-700">Peptide Name</Label>
              <Select
                value={formData.peptide_name}
                onValueChange={(v) => setFormData({ ...formData, peptide_name: v })}
              >
                <SelectTrigger className="h-12 rounded-xl">
                  <SelectValue placeholder="Select peptide" />
                </SelectTrigger>
                <SelectContent>
                  {allPeptideNames.map(name => (
                    <SelectItem key={name} value={name}>{name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label className="text-slate-700">Dosage</Label>
                <Input
                  type="number"
                  step="0.1"
                  value={formData.dosage}
                  onChange={(e) => setFormData({ ...formData, dosage: e.target.value })}
                  className="h-12 rounded-xl"
                  placeholder="Amount"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label className="text-slate-700">Unit</Label>
                <Select
                  value={formData.unit}
                  onValueChange={(v) => setFormData({ ...formData, unit: v })}
                >
                  <SelectTrigger className="h-12 rounded-xl">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="mcg">mcg</SelectItem>
                    <SelectItem value="mg">mg</SelectItem>
                    <SelectItem value="IU">IU</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label className="text-slate-700 flex items-center gap-2">
                  <Clock className="w-4 h-4" /> Date
                </Label>
                <Input
                  type="date"
                  value={formData.date}
                  onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                  className="h-12 rounded-xl"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label className="text-slate-700">Time</Label>
                <Input
                  type="time"
                  value={formData.time}
                  onChange={(e) => setFormData({ ...formData, time: e.target.value })}
                  className="h-12 rounded-xl"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label className="text-slate-700 flex items-center gap-2">
                <MapPin className="w-4 h-4" /> Injection Site
              </Label>
              <Select
                value={formData.injection_site}
                onValueChange={(v) => setFormData({ ...formData, injection_site: v })}
              >
                <SelectTrigger className="h-12 rounded-xl">
                  <SelectValue placeholder="Select site (optional)" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="abdomen">Abdomen</SelectItem>
                  <SelectItem value="thigh">Thigh</SelectItem>
                  <SelectItem value="deltoid">Deltoid</SelectItem>
                  <SelectItem value="glute">Glute</SelectItem>
                  <SelectItem value="subcutaneous">Subcutaneous</SelectItem>
                  <SelectItem value="other">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label className="text-slate-700">Notes (optional)</Label>
              <Textarea
                value={formData.notes}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                className="rounded-xl resize-none"
                rows={3}
                placeholder="Any observations or notes..."
              />
            </div>

            <Button
              type="submit"
              className="w-full h-14 rounded-xl bg-gradient-to-r from-violet-500 to-purple-600 hover:from-violet-600 hover:to-purple-700 text-lg font-medium"
              disabled={mutation.isPending}
            >
              {mutation.isPending ? 'Saving...' : 'Log Peptide'}
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}