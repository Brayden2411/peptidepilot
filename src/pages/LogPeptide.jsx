import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { format } from 'date-fns';
import { ArrowLeft, Check, Pill, Clock, MapPin, Layers } from 'lucide-react';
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
import ScheduledQuickLog from '@/components/logpeptide/ScheduledQuickLog';
import LogBlendForm from '@/components/blend/LogBlendForm';

export default function LogPeptide() {
  const navigate = useNavigate();
  useAppSync();
  const urlParams = new URLSearchParams(window.location.search);
  const preselectedBlendId = urlParams.get('blend');

  const [showSuccess, setShowSuccess] = useState(false);
  const [cycleSuggestion, setCycleSuggestion] = useState(null);
  const [activeTab, setActiveTab] = useState(preselectedBlendId ? 'blend' : 'peptide');
  const [blendSuccess, setBlendSuccess] = useState(null);
  const { isPremium } = useSubscription();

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
    queryKey: ['peptideLogs', 'recent'],
    queryFn: () => base44.entities.PeptideLog.list('-date', 50),
    initialData: []
  });

  const { data: activeCycles } = useQuery({
    queryKey: ['peptideCycles'],
    queryFn: () => base44.entities.PeptideCycle.list('-start_date', 100),
    initialData: []
  });

  const { data: userGoals } = useQuery({
    queryKey: ['userGoals'],
    queryFn: () => base44.entities.UserGoal.list(),
    initialData: []
  });



  const mutation = useMutation({
    mutationFn: async (data) => {
      // Check if this peptide already has an active cycle
      const hasActiveCycle = activeCycles.some(
        c => (c.status === 'active' || c.status === 'paused') &&
             c.peptide_name?.toLowerCase() === data.peptide_name?.toLowerCase()
      );

      // Check prior logs for this peptide (before creating new log)
      const priorLogs = recentLogs.filter(
        l => l.peptide_name?.toLowerCase() === data.peptide_name?.toLowerCase() && !l.cycle_id
      );
      const isFirstEverLog = priorLogs.length === 0;

      await logDoseUnified({ ...data, source: 'manual', activeCycles, userGoals });

      return { data, hasActiveCycle, isFirstEverLog };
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

        {/* Schedule-driven Quick Log — only shows active cycle cards */}
        <ScheduledQuickLog
          isPremium={isPremium}
          activeCycles={activeCycles}
          userGoals={userGoals}
        />

        {/* Blend success state */}
        {blendSuccess && (
          <div className="bg-teal-500/10 border border-teal-500/30 rounded-2xl p-5 text-center mt-6">
            <div className="w-12 h-12 bg-teal-500/20 rounded-full flex items-center justify-center mx-auto mb-3">
              <Check className="w-6 h-6 text-teal-400" />
            </div>
            <p className="text-teal-300 font-semibold">Blend Logged!</p>
            <p className="text-slate-400 text-sm mt-1">{blendSuccess.name} — all peptides recorded.</p>
            <button onClick={() => setBlendSuccess(null)} className="text-xs text-slate-500 hover:text-teal-400 mt-3 transition-colors">Log another</button>
          </div>
        )}

        {/* Tab switcher */}
        <div className="flex gap-2 mt-6 bg-slate-900 border border-slate-800 rounded-xl p-1">
          <button
            onClick={() => setActiveTab('peptide')}
            className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-medium transition-colors ${
              activeTab === 'peptide' ? 'bg-violet-600 text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            <Pill className="w-4 h-4" /> Log Peptide
          </button>
          <button
            onClick={() => setActiveTab('blend')}
            className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-medium transition-colors ${
              activeTab === 'blend' ? 'bg-teal-500 text-slate-950' : 'text-slate-400 hover:text-white'
            }`}
          >
            <Layers className="w-4 h-4" /> Log Blend
          </button>
        </div>

        {activeTab === 'blend' && (
          <div className="bg-slate-900 rounded-3xl shadow-sm border border-slate-800 overflow-hidden mt-3">
            <div className="bg-gradient-to-br from-teal-500 to-cyan-600 p-8 text-white">
              <div className="flex items-center gap-3 mb-2">
                <Layers className="w-6 h-6" />
                <h1 className="text-2xl font-semibold">Log Blend</h1>
              </div>
              <p className="text-teal-100">Log a multi-peptide combination</p>
            </div>
            <div className="p-8">
              <LogBlendForm
                activeCycles={activeCycles}
                userGoals={userGoals}
                preselectedBlendId={preselectedBlendId}
                onSuccess={(blend) => {
                  setBlendSuccess(blend);
                  setActiveTab('peptide');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
              />
            </div>
          </div>
        )}

        {activeTab === 'peptide' && (
        <div className="bg-slate-900 rounded-3xl shadow-sm border border-slate-800 overflow-hidden mt-3">
          <div className="bg-gradient-to-br from-violet-500 to-purple-600 p-8 text-white">
            <div className="flex items-center gap-3 mb-2">
              <Pill className="w-6 h-6" />
              <h1 className="text-2xl font-semibold">Log Peptide</h1>
            </div>
            <p className="text-violet-100">Record your peptide administration</p>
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
        </div>
        )}
      </div>
    </div>
  );
}