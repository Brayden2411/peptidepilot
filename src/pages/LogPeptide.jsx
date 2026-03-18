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
import BlendLibraryTab from '@/components/blend/BlendLibraryTab';

export default function LogPeptide() {
  const navigate = useNavigate();
  useAppSync();

  const urlParams = new URLSearchParams(window.location.search);
  const preselectedBlendId = urlParams.get('blend');

  const [activeTab, setActiveTab] = useState(preselectedBlendId ? 'blends' : 'peptides');
  const [showSuccess, setShowSuccess] = useState(false);
  const [cycleSuggestion, setCycleSuggestion] = useState(null);
  const [blendSuccess, setBlendSuccess] = useState(null);
  // When user taps "Log Now" from blend library, pre-select that blend in the log form
  const [logBlendId, setLogBlendId] = useState(preselectedBlendId || null);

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
    onSuccess: ({ data, hasActiveCycle }) => {
      if (!hasActiveCycle) {
        setCycleSuggestion({ peptide_name: data.peptide_name, dosage: data.dosage, unit: data.unit, time: data.time });
        setShowSuccess(true);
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

  // "Log Now" tapped in blend library → switch to blend log form with pre-selected blend
  const handleLogBlend = (blend) => {
    setLogBlendId(blend.id);
    setActiveTab('blends');
    // scroll to top of blend form
    setTimeout(() => window.scrollTo({ top: 0, behavior: 'smooth' }), 50);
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
              onDismiss={() => { setCycleSuggestion(null); navigate(createPageUrl('Home')); }}
            />
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950">
      <div className="max-w-2xl mx-auto px-4 py-8">
        <Link to={createPageUrl('Home')} className="inline-flex items-center gap-2 text-slate-500 hover:text-slate-200 mb-6 transition-colors text-sm">
          <ArrowLeft className="w-4 h-4" />
          Back to Dashboard
        </Link>

        {/* ── Tab switcher ── */}
        <div className="flex gap-2 bg-slate-900 border border-slate-800 rounded-xl p-1 mb-6">
          <button
            onClick={() => setActiveTab('peptides')}
            className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-medium transition-colors ${
              activeTab === 'peptides' ? 'bg-violet-600 text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            <Pill className="w-4 h-4" /> Peptides
          </button>
          <button
            onClick={() => setActiveTab('blends')}
            className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-medium transition-colors ${
              activeTab === 'blends' ? 'bg-teal-500 text-slate-950' : 'text-slate-400 hover:text-white'
            }`}
          >
            <Layers className="w-4 h-4" /> Blends
          </button>
        </div>

        {/* ══════════════════════════════════════════
            PEPTIDES TAB
        ══════════════════════════════════════════ */}
        {activeTab === 'peptides' && (
          <div className="space-y-6">
            {/* Scheduled quick log cards (PRO) */}
            <ScheduledQuickLog
              isPremium={isPremium}
              activeCycles={activeCycles}
              userGoals={userGoals}
            />

            {/* Manual log form */}
            <div className="bg-slate-900 rounded-3xl shadow-sm border border-slate-800 overflow-hidden">
              <div className="bg-gradient-to-br from-violet-500 to-purple-600 p-7 text-white">
                <div className="flex items-center gap-3 mb-1">
                  <Pill className="w-5 h-5" />
                  <h1 className="text-xl font-semibold">Log a Peptide</h1>
                </div>
                <p className="text-violet-100 text-sm">Record your peptide administration</p>
              </div>

              <form onSubmit={handleSubmit} className="p-6 space-y-5">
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
                      type="number" step="0.1"
                      value={formData.dosage}
                      onChange={(e) => setFormData({ ...formData, dosage: e.target.value })}
                      className="h-11 rounded-xl bg-slate-800 border-slate-700 text-slate-200 placeholder:text-slate-500 focus:border-teal-500"
                      placeholder="Amount" required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-slate-300">Unit</Label>
                    <Select value={formData.unit} onValueChange={(v) => setFormData({ ...formData, unit: v })}>
                      <SelectTrigger className="h-11 rounded-xl bg-slate-800 border-slate-700 text-slate-200">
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

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label className="text-slate-300 flex items-center gap-2"><Clock className="w-4 h-4" /> Date</Label>
                    <Input type="date" value={formData.date}
                      onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                      className="h-11 rounded-xl bg-slate-800 border-slate-700 text-slate-200" required />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-slate-300">Time</Label>
                    <Input type="time" value={formData.time}
                      onChange={(e) => setFormData({ ...formData, time: e.target.value })}
                      className="h-11 rounded-xl bg-slate-800 border-slate-700 text-slate-200" />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label className="text-slate-300 flex items-center gap-2"><MapPin className="w-4 h-4" /> Injection Site</Label>
                  <Select value={formData.injection_site} onValueChange={(v) => setFormData({ ...formData, injection_site: v })}>
                    <SelectTrigger className="h-11 rounded-xl bg-slate-800 border-slate-700 text-slate-200">
                      <SelectValue placeholder="Select site (optional)" />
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

                <div className="space-y-2">
                  <Label className="text-slate-300">Notes (optional)</Label>
                  <Textarea
                    value={formData.notes}
                    onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                    className="rounded-xl resize-none bg-slate-800 border-slate-700 text-slate-200 placeholder:text-slate-500"
                    rows={3} placeholder="Any observations or notes..."
                  />
                </div>

                <Button
                  type="submit"
                  className="w-full h-12 rounded-xl bg-gradient-to-r from-violet-500 to-purple-600 hover:from-violet-600 hover:to-purple-700 text-base font-medium"
                  disabled={mutation.isPending}
                >
                  {mutation.isPending ? 'Saving...' : 'Log Peptide'}
                </Button>
              </form>
            </div>
          </div>
        )}

        {/* ══════════════════════════════════════════
            BLENDS TAB
        ══════════════════════════════════════════ */}
        {activeTab === 'blends' && (
          <div className="space-y-5">
            {/* Blend success banner */}
            {blendSuccess && (
              <div className="bg-teal-500/10 border border-teal-500/30 rounded-2xl p-5 text-center">
                <div className="w-12 h-12 bg-teal-500/20 rounded-full flex items-center justify-center mx-auto mb-3">
                  <Check className="w-6 h-6 text-teal-400" />
                </div>
                <p className="text-teal-300 font-semibold">Blend Logged!</p>
                <p className="text-slate-400 text-sm mt-1">{blendSuccess.name} — all peptides recorded.</p>
                <button onClick={() => setBlendSuccess(null)} className="text-xs text-slate-500 hover:text-teal-400 mt-3 transition-colors">Log another</button>
              </div>
            )}

            {/* Log blend form */}
            {!blendSuccess && (
              <div className="bg-slate-900 rounded-3xl shadow-sm border border-slate-800 overflow-hidden">
                <div className="bg-gradient-to-br from-teal-500 to-cyan-600 p-7 text-white">
                  <div className="flex items-center gap-3 mb-1">
                    <Layers className="w-5 h-5" />
                    <h1 className="text-xl font-semibold">Log a Blend</h1>
                  </div>
                  <p className="text-teal-100 text-sm">Log a multi-peptide combination</p>
                </div>
                <div className="p-6">
                  <LogBlendForm
                    activeCycles={activeCycles}
                    userGoals={userGoals}
                    preselectedBlendId={logBlendId}
                    onSuccess={(blend) => {
                      setBlendSuccess(blend);
                      setLogBlendId(null);
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                  />
                </div>
              </div>
            )}

            {/* Full blend library */}
            <div className="bg-slate-900 rounded-2xl border border-slate-800 p-5">
              <div className="flex items-center gap-2 mb-1">
                <Layers className="w-4 h-4 text-teal-400" />
                <h2 className="text-slate-200 font-semibold text-sm">Blend Library</h2>
              </div>
              <BlendLibraryTab onLogBlend={handleLogBlend} />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}