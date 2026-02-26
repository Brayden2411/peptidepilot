import React, { useState, useMemo } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { format } from 'date-fns';
import { ArrowLeft, Check, Pill, Clock, MapPin, Zap } from 'lucide-react';
import { cancelDoseNotification } from '@/components/schedule/useNotificationScheduler';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Link } from 'react-router-dom';
import { useSubscription } from '@/components/premium/useSubscription';
import { useAppSync } from '@/components/core/useAppSync';
import { EventBus } from '@/components/core/eventBus';
import QuickLogSection from '@/components/logpeptide/QuickLogSection';

const commonPeptides = [
  "CJC-1295", "CJC-1295 (DAC)", "Modified GRF 1-29", "Sermorelin", "Ipamorelin",
  "GHRP-2", "GHRP-6", "Hexarelin", "AOD-9604", "MOTS-c", "5-Amino-1MQ",
  "Semaglutide (GLP-1 analog)", "Liraglutide (GLP-1 analog)", "Tirzepatide (GIP/GLP-1 dual agonist)",
  "BPC-157", "TB-500 (Thymosin Beta-4 fragment)", "Thymosin Alpha-1", "LL-37", "KPV", "P21",
  "Semax", "Selank", "N-Acetyl Semax Amidate (NAS)", "Dihexa", "Cerebrolysin",
  "IGF-1 LR3", "IGF-1 DES", "Follistatin 344", "Follistatin 315", "PEG-MGF",
  "PT-141 (Bremelanotide)", "Kisspeptin-10", "Gonadorelin", "Triptorelin",
  "Epitalon", "Humanin", "SS-31 (Elamipretide)", "FOXO4-DRI", "GHK-Cu",
  "Acetyl Hexapeptide-8 (Argireline)", "Palmitoyl Tripeptide-1", "Palmitoyl Tetrapeptide-7",
  "Matrixyl 3000", "SNAP-8", "Defensins", "Cathelicidins",
  "DSIP (Delta Sleep-Inducing Peptide)", "Melanotan II", "Melanotan I",
  "Thymulin", "Thymopentin", "Oxytocin (peptide hormone)",
  "Vasoactive Intestinal Peptide (VIP)", "Neuropeptide Y", "Substance P",
  "Beta-endorphin", "Alpha-MSH", "Beta-MSH", "Delta-opioid peptides",
  "Enkephalins", "Dynorphins", "Gastrin-releasing peptide", "Neurotensin", "Bombesin",
  "Bradykinin", "Angiotensin fragments", "Calcitonin gene-related peptide (CGRP)",
  "Adrenomedullin", "Pancreatic polypeptide", "Peptide YY",
  "Neuropeptide FF", "Neuropeptide W", "Urocortin", "Galanin", "Somatostatin",
  "Vasopressin", "Oxytocin analogs", "Prolactin-releasing peptide", "Endothelin peptides",
  "Neuropeptide S", "CNP (C-type natriuretic peptide)", "ANP (atrial natriuretic peptide)",
  "BNP (brain natriuretic peptide)", "Thyrotropin-releasing hormone (TRH)",
  "Gonadotropin-releasing hormone (GnRH)", "Growth hormone–releasing hormone (GHRH)",
  "Insulin (peptide hormone)", "Glucagon", "Amylin", "Calcitonin",
  "Parathyroid hormone fragments", "Orexin A", "Orexin B",
  "Neuropeptide B", "Neuropeptide Y fragments", "VIP analogs",
  "PACAP (pituitary adenylate cyclase-activating polypeptide)",
  "Substance P analogs", "Neurokinin A", "Neurokinin B",
  "Kisspeptin analogs", "Urotensin II", "Endothelin-1", "Endothelin-2", "Endothelin-3"
];

export default function LogPeptide() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  useAppSync();
  const [showSuccess, setShowSuccess] = useState(false);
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

  const { data: peptides } = useQuery({
    queryKey: ['peptides'],
    queryFn: () => base44.entities.Peptide.list(),
    initialData: []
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

  const { data: templates } = useQuery({
    queryKey: ['quickLogTemplates'],
    queryFn: () => base44.entities.QuickLogTemplate.list(),
    initialData: [],
    enabled: isPremium
  });

  const allPeptideNames = [...new Set([
    ...commonPeptides,
    ...peptides.map(p => p.name)
  ])].sort();

  // Auto-suggest: peptides logged 3+ times not yet a template
  const suggestedTemplates = React.useMemo(() => {
    if (!isPremium || recentLogs.length < 3) return [];
    const freq = {};
    recentLogs.forEach(l => {
      const key = `${l.peptide_name}|${l.dosage}|${l.unit}`;
      freq[key] = (freq[key] || { ...l, count: 0 });
      freq[key].count++;
    });
    const existingKeys = new Set(templates.map(t => `${t.peptide_name}|${t.dosage}|${t.unit}`));
    return Object.values(freq)
      .filter(e => e.count >= 3 && !existingKeys.has(`${e.peptide_name}|${e.dosage}|${e.unit}`))
      .slice(0, 2);
  }, [recentLogs, templates, isPremium]);

  const mutation = useMutation({
    mutationFn: async (data) => {
      const logData = { ...data, dosage: parseFloat(data.dosage), status: 'logged' };
      const newLog = await base44.entities.PeptideLog.create(logData);

      // 2. If peptide belongs to an active cycle → mark the matching scheduled dose as logged
      const runningCycles = activeCycles.filter(c => c.status === 'active' || c.status === 'paused');
      for (const cycle of runningCycles) {
        if (cycle.peptide_name?.toLowerCase() === data.peptide_name?.toLowerCase()) {
          // Find the scheduled PeptideLog for this date/cycle and mark it logged
          const scheduledLogs = await base44.entities.PeptideLog.filter({
            cycle_id: cycle.id,
            date: data.date,
            status: 'scheduled'
          });
          for (const sl of scheduledLogs) {
            await base44.entities.PeptideLog.update(sl.id, { status: 'logged' });
            // Cancel the notification for this dose
            const notif_id = `cycle-${cycle.id}-${sl.date}-${(sl.time || '08:00').replace(':', '')}`;
            cancelDoseNotification(notif_id);
          }
          // Update cycle total_doses_logged counter
          await base44.entities.PeptideCycle.update(cycle.id, {
            total_doses_logged: (cycle.total_doses_logged || 0) + 1
          });
        }
      }

      // 3. Update goal progress for linked goals
      const linkedGoals = userGoals.filter(g =>
        g.status === 'active' && g.linked_peptide?.toLowerCase() === data.peptide_name?.toLowerCase()
      );
      for (const goal of linkedGoals) {
        const newProgress = (goal.current_value || 0) + 1;
        const isAchieved = newProgress >= goal.target_value;
        await base44.entities.UserGoal.update(goal.id, {
          current_value: newProgress,
          last_logged_date: data.date,
          ...(isAchieved && goal.status !== 'achieved' ? { status: 'achieved', achieved_at: data.date } : {})
        });
      }

      return newLog;
    },
    onSuccess: () => {
      // Force full UI refresh across all dependent data
      queryClient.invalidateQueries({ queryKey: ['peptideLogs'] });
      queryClient.invalidateQueries({ queryKey: ['peptideCycles'] });
      queryClient.invalidateQueries({ queryKey: ['wellnessLogs'] });
      queryClient.invalidateQueries({ queryKey: ['userGoals'] });
      queryClient.invalidateQueries({ queryKey: ['goals'] });
      queryClient.invalidateQueries({ queryKey: ['reminders'] });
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

        {/* Auto-suggest banner */}
        {suggestedTemplates.length > 0 && (
          <div className="mb-5 bg-violet-50 border border-violet-100 rounded-2xl p-4">
            <p className="text-sm font-medium text-violet-700 mb-2 flex items-center gap-1.5">
              <Zap className="w-4 h-4" /> Save time — create Quick Log templates
            </p>
            <div className="flex flex-wrap gap-2">
              {suggestedTemplates.map(s => (
                <button
                  key={`${s.peptide_name}${s.dosage}`}
                  onClick={() => base44.entities.QuickLogTemplate.create({ peptide_name: s.peptide_name, dosage: s.dosage, unit: s.unit }).then(() => queryClient.invalidateQueries({ queryKey: ['quickLogTemplates'] }))}
                  className="text-xs bg-white border border-violet-200 text-violet-600 px-3 py-1.5 rounded-lg hover:bg-violet-100 transition-colors"
                >
                  + Save "{s.peptide_name} {s.dosage}{s.unit}" as Quick Log
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Quick Log Section */}
        <QuickLogSection isPremium={isPremium} peptideNames={allPeptideNames} />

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