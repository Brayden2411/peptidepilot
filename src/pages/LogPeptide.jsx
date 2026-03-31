import React, { useState, useEffect } from 'react';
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
import { useSubscription } from '@/components/premium/useSubscription';
import { useAppSync } from '@/components/core/useAppSync';
import { logDoseUnified } from '@/components/core/logDoseUnified';
import PeptideSelector from '@/components/peptide/PeptideSelector';
import CycleSuggestionCard from '@/components/logpeptide/CycleSuggestionCard';
import BlendSection from '@/components/blend/BlendSection';

export default function LogPeptide() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  useAppSync();
  const [showSuccess, setShowSuccess] = useState(false);
  const [cycleSuggestion, setCycleSuggestion] = useState(null); // { peptide_name, dosage, unit, time }
  const [user, setUser] = useState(null);
  useSubscription(); // keep hook for potential future use

  useEffect(() => {
    base44.auth.me().then(setUser).catch(() => {});
  }, []);

  const [formData, setFormData] = useState({
    peptide_name: '',
    dosage: '',
    unit: 'mcg',
    date: format(new Date(), 'yyyy-MM-dd'),
    time: format(new Date(), 'HH:mm'),
    injection_site: '',
    notes: ''
  });

  const { data: recentLogs } = useQuery({
    queryKey: ['peptideLogs', 'recent', user?.email],
    queryFn: () => user ? base44.entities.PeptideLog.filter({ created_by: user.email }, '-date', 50) : [],
    enabled: !!user,
    initialData: []
  });

  const { data: activeCycles } = useQuery({
    queryKey: ['peptideCycles', user?.email],
    queryFn: () => user ? base44.entities.PeptideCycle.filter({ created_by: user.email }, '-start_date', 100) : [],
    enabled: !!user,
    initialData: []
  });

  const { data: userGoals } = useQuery({
    queryKey: ['userGoals', user?.email],
    queryFn: () => user ? base44.entities.UserGoal.filter({ created_by: user.email }) : [],
    enabled: !!user,
    initialData: []
  });



  const mutation = useMutation({
    mutationFn: async (data) => {
      const hasActiveCycle = activeCycles.some(
        c => (c.status === 'active' || c.status === 'paused') &&
             c.peptide_name?.toLowerCase() === data.peptide_name?.toLowerCase()
      );
      const priorLogs = recentLogs.filter(
        l => l.peptide_name?.toLowerCase() === data.peptide_name?.toLowerCase() && !l.cycle_id
      );
      const isFirstEverLog = priorLogs.length === 0;
      await logDoseUnified({ ...data, source: 'manual', activeCycles, userGoals });
      return { data, hasActiveCycle, isFirstEverLog };
    },
    onMutate: async (data) => {
      // Optimistic: immediately prepend the new log to the recent list
      await queryClient.cancelQueries({ queryKey: ['peptideLogs', 'recent'] });
      const previous = queryClient.getQueryData(['peptideLogs', 'recent']);
      const optimisticLog = {
        id: `optimistic-${Date.now()}`,
        peptide_name: data.peptide_name,
        dosage: data.dosage,
        unit: data.unit,
        date: data.date,
        time: data.time,
        injection_site: data.injection_site,
        notes: data.notes,
        status: 'logged',
      };
      queryClient.setQueryData(['peptideLogs', 'recent'], old => [optimisticLog, ...(old || [])]);
      return { previous };
    },
    onError: (_err, _data, context) => {
      if (context?.previous) {
        queryClient.setQueryData(['peptideLogs', 'recent'], context.previous);
      }
    },
    onSuccess: ({ data, hasActiveCycle, isFirstEverLog }) => {
      // Show cycle suggestion if: no active cycle AND (first log OR logged before without active cycle)
      if (!hasActiveCycle) {
        setCycleSuggestion({
          peptide_name: data.peptide_name,
          dosage: data.dosage,
          unit: data.unit,
          time: data.time,
        });
        setShowSuccess(true);
        // Don't auto-navigate — let user decide
      } else {
        setShowSuccess(true);
        setTimeout(() => navigate(createPageUrl('Home')), 1500);
      }
    }
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    mutation.mutate(formData);
  };

  if (showSuccess) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4">
        <div className="max-w-md w-full">
          <div className="bg-slate-900 rounded-3xl p-12 shadow-lg text-center border border-slate-800">
            <div className="w-20 h-20 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-6">
              <Check className="w-10 h-10 text-emerald-600" />
            </div>
            <h2 className="text-2xl font-semibold text-slate-100 mb-2">Logged Successfully!</h2>
            <p className="text-slate-400">Your peptide dose has been recorded.</p>
          </div>

          {cycleSuggestion && (
            <CycleSuggestionCard
              {...cycleSuggestion}
              onDismiss={() => {
                setCycleSuggestion(null);
                navigate(createPageUrl('Home'));
              }}
            />
          )}

          {!cycleSuggestion && null}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950">
      <div className="max-w-2xl mx-auto px-4 py-8">
        <Link to={createPageUrl('Home')} className="inline-flex items-center gap-2 text-slate-500 hover:text-slate-200 mb-6 transition-colors text-sm">
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Dashboard</span>
        </Link>

        <div className="bg-slate-900 rounded-3xl shadow-sm border border-slate-800 overflow-hidden">
          <div className="bg-gradient-to-br from-violet-500 to-purple-600 p-8 text-white">
            <div className="flex items-center gap-3 mb-2">
              <Pill className="w-6 h-6" />
              <h1 className="text-2xl font-semibold">Log Peptide</h1>
            </div>
            <p className="text-violet-100">Log a single peptide or tap a blend below</p>
          </div>

          <form onSubmit={handleSubmit} className="p-8 space-y-6">
            <div className="space-y-2">
              <Label className="text-slate-300">Peptide Name</Label>
              <PeptideSelector
                value={formData.peptide_name}
                onChange={(v) => setFormData({ ...formData, peptide_name: v })}
                placeholder="Search and select peptide..."
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label className="text-slate-300">Dosage</Label>
                <Input
                  type="number"
                  step="0.1"
                  value={formData.dosage}
                  onChange={(e) => setFormData({ ...formData, dosage: e.target.value })}
                  className="h-12 rounded-xl bg-slate-800 border-slate-700 text-slate-200 placeholder:text-slate-500 focus:border-teal-500 focus:ring-teal-500"
                  placeholder="Amount"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label className="text-slate-300">Unit</Label>
                <Select
                  value={formData.unit}
                  onValueChange={(v) => setFormData({ ...formData, unit: v })}
                >
                  <SelectTrigger className="h-12 rounded-xl bg-slate-800 border-slate-700 text-slate-200 focus:border-teal-500 focus:ring-teal-500">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-slate-800 border-slate-700 text-slate-200">
                    <SelectItem value="mcg" className="focus:bg-slate-700 text-slate-200">mcg</SelectItem>
                    <SelectItem value="mg" className="focus:bg-slate-700 text-slate-200">mg</SelectItem>
                    <SelectItem value="IU" className="focus:bg-slate-700 text-slate-200">IU</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label className="text-slate-300 flex items-center gap-2">
                  <Clock className="w-4 h-4" /> Date
                </Label>
                <Input
                  type="date"
                  value={formData.date}
                  onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                  className="h-12 rounded-xl bg-slate-800 border-slate-700 text-slate-200 focus:border-teal-500 focus:ring-teal-500"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label className="text-slate-300">Time</Label>
                <Input
                  type="time"
                  value={formData.time}
                  onChange={(e) => setFormData({ ...formData, time: e.target.value })}
                  className="h-12 rounded-xl bg-slate-800 border-slate-700 text-slate-200 focus:border-teal-500 focus:ring-teal-500"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label className="text-slate-300 flex items-center gap-2">
                <MapPin className="w-4 h-4" /> Injection Site
              </Label>
              <Select
                value={formData.injection_site}
                onValueChange={(v) => setFormData({ ...formData, injection_site: v })}
              >
                <SelectTrigger className="h-12 rounded-xl bg-slate-800 border-slate-700 text-slate-200 focus:border-teal-500 focus:ring-teal-500">
                  <SelectValue placeholder="Select site (optional)" />
                </SelectTrigger>
                <SelectContent className="bg-slate-800 border-slate-700 text-slate-200">
                  <SelectItem value="abdomen" className="focus:bg-slate-700 text-slate-200">Abdomen</SelectItem>
                  <SelectItem value="thigh" className="focus:bg-slate-700 text-slate-200">Thigh</SelectItem>
                  <SelectItem value="deltoid" className="focus:bg-slate-700 text-slate-200">Deltoid</SelectItem>
                  <SelectItem value="glute" className="focus:bg-slate-700 text-slate-200">Glute</SelectItem>
                  <SelectItem value="subcutaneous" className="focus:bg-slate-700 text-slate-200">Subcutaneous</SelectItem>
                  <SelectItem value="other" className="focus:bg-slate-700 text-slate-200">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label className="text-slate-300">Notes (optional)</Label>
              <Textarea
                value={formData.notes}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                className="rounded-xl resize-none bg-slate-800 border-slate-700 text-slate-200 placeholder:text-slate-500 focus:border-teal-500 focus:ring-teal-500"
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

          {/* ── Blends Section ── */}
          <div className="border-t border-slate-800 p-8 pt-6">
            <BlendSection
              date={formData.date}
              time={formData.time}
              activeCycles={activeCycles}
              userGoals={userGoals}
              onLogSuccess={() => {
                setShowSuccess(true);
                setTimeout(() => navigate(createPageUrl('Home')), 2000);
              }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}