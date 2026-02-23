import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { createPageUrl } from '@/utils';
import { format } from 'date-fns';
import { ArrowLeft, Check, Activity, Plus } from 'lucide-react';

import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Link } from 'react-router-dom';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import WellnessSlider from '../components/ui/WellnessSlider';
import WellnessCategoryCard from '../components/wellness/WellnessCategoryCard';
import WeeklyWellnessSummary from '../components/wellness/WeeklyWellnessSummary';
import { useCategoryScore } from '../components/wellness/useCategoryScore';
import { useSubscription } from '../components/premium/useSubscription';

const CATEGORIES = ['sleep', 'recovery', 'mood', 'energy', 'performance'];

const emptyForm = {
  date: format(new Date(), 'yyyy-MM-dd'),
  sleep_quality: 5,
  sleep_hours: '',
  energy_level: 5,
  mood: 5,
  recovery: 5,
  focus: 5,
  notes: ''
};

export default function WellnessCheck() {
  const queryClient = useQueryClient();
  const { isPremium } = useSubscription();

  const [checkInOpen, setCheckInOpen]   = useState(false);
  const [formData, setFormData]         = useState(emptyForm);
  const [showSuccess, setShowSuccess]   = useState(false);

  const { data: wellnessLogs } = useQuery({
    queryKey: ['wellnessLogs'],
    queryFn: () => base44.entities.WellnessLog.list('-date', 30),
    initialData: []
  });

  const { data: goals } = useQuery({
    queryKey: ['goals'],
    queryFn: () => base44.entities.UserGoal.list(),
    initialData: []
  });

  const { data: peptideLogs } = useQuery({
    queryKey: ['peptideLogs'],
    queryFn: () => base44.entities.PeptideLog.list('-date', 200),
    initialData: []
  });

  const scores = useCategoryScore({ wellnessLogs, goals, peptideLogs });

  const CATEGORIES_LIST = ['sleep', 'recovery', 'mood', 'energy', 'performance'];
  const weakestCategory = CATEGORIES_LIST.reduce((a, b) => (scores[a] || 0) <= (scores[b] || 0) ? a : b);

  const mutation = useMutation({
    mutationFn: (data) => base44.entities.WellnessLog.create({
      ...data,
      sleep_hours: data.sleep_hours ? parseFloat(data.sleep_hours) : undefined
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['wellnessLogs'] });
      queryClient.invalidateQueries({ queryKey: ['goals'] });
      queryClient.invalidateQueries({ queryKey: ['peptideLogs'] });
      setCheckInOpen(false);
      setShowSuccess(true);
      setFormData(emptyForm);
      setTimeout(() => setShowSuccess(false), 2500);
    }
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    mutation.mutate(formData);
  };

  const loggedToday = wellnessLogs.some(l => l.date === format(new Date(), 'yyyy-MM-dd'));

  return (
    <div className="min-h-screen" style={{ background: '#0B0F19' }}>
      <div className="max-w-2xl mx-auto px-4 py-8 space-y-6">

        {/* Header */}
        <div>
          <Link to={createPageUrl('Home')}
            className="inline-flex items-center gap-2 text-sm mb-5 transition-colors hover:text-white"
            style={{ color: '#A7B0C0' }}>
            <ArrowLeft className="w-4 h-4" />
            Back to Dashboard
          </Link>

          <div className="flex items-center justify-between flex-wrap gap-3">
            <div>
              <h1 className="font-bold text-white" style={{ fontSize: 28 }}>Wellness</h1>
              <p className="text-sm mt-0.5" style={{ color: '#A7B0C0' }}>
                Scores update from your logs, goals &amp; cycles
              </p>
            </div>
            <button
              onClick={() => setCheckInOpen(true)}
              className="inline-flex items-center gap-2 h-11 px-5 rounded-xl font-semibold text-sm transition-opacity hover:opacity-90"
              style={{ background: 'linear-gradient(135deg, #00C2A8, #4DE2C1)', color: '#0B0F19' }}
            >
              <Plus className="w-4 h-4" />
              {loggedToday ? 'Update Check-in' : 'Daily Check-in'}
            </button>
          </div>

          {loggedToday && (
            <div className="mt-3 inline-flex items-center gap-2 text-xs px-3 py-1.5 rounded-full"
              style={{ background: 'rgba(77,226,193,0.12)', color: '#4DE2C1', border: '1px solid rgba(77,226,193,0.2)' }}>
              <Check className="w-3.5 h-3.5" /> Checked in today
            </div>
          )}
        </div>

        {/* Success */}
        {showSuccess && (
          <div className="rounded-2xl p-4 flex items-center gap-3 fade-in"
            style={{ background: 'rgba(77,226,193,0.08)', border: '1px solid rgba(77,226,193,0.2)' }}>
            <div className="w-8 h-8 rounded-full flex items-center justify-center shrink-0"
              style={{ background: 'rgba(77,226,193,0.2)' }}>
              <Check className="w-4 h-4" style={{ color: '#4DE2C1' }} />
            </div>
            <p className="text-sm font-medium" style={{ color: '#4DE2C1' }}>
              Check-in saved! Scores updating...
            </p>
          </div>
        )}

        {/* Category Cards */}
        <div className="space-y-3">
          {CATEGORIES.map(cat => (
            <WellnessCategoryCard
              key={cat}
              category={cat}
              score={scores[cat] || 0}
              wellnessLogs={wellnessLogs}
              goals={goals}
              peptideLogs={peptideLogs}
              isPremium={isPremium}
              isWeakest={cat === weakestCategory}
            />
          ))}
        </div>

        {/* Weekly Summary */}
        <WeeklyWellnessSummary
          isPremium={isPremium}
          wellnessLogs={wellnessLogs}
          goals={goals}
          peptideLogs={peptideLogs}
          scores={scores}
        />
      </div>

      {/* Check-in Dialog */}
      <Dialog open={checkInOpen} onOpenChange={setCheckInOpen}>
        <DialogContent className="sm:max-w-md max-h-[90vh] overflow-y-auto"
          style={{ background: '#121722', border: '1px solid #1E2430', color: '#FFFFFF' }}>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-white">
              <Activity className="w-5 h-5" style={{ color: '#00C2A8' }} />
              Daily Wellness Check-in
            </DialogTitle>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-5 pt-2">
            <div className="space-y-1.5">
              <Label className="text-sm font-medium" style={{ color: '#A7B0C0' }}>Date</Label>
              <Input
                type="date"
                value={formData.date}
                onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                className="h-11 rounded-xl max-w-xs"
                style={{ background: '#0B0F19', border: '1px solid #1E2430', color: '#FFFFFF' }}
                required
              />
            </div>

            <div className="space-y-5">
              <WellnessSlider
                type="sleep"
                label="Sleep Quality"
                value={formData.sleep_quality}
                onChange={(v) => setFormData({ ...formData, sleep_quality: v })}
              />
              <div className="space-y-2">
                <Label className="text-sm font-medium flex items-center gap-2" style={{ color: '#A7B0C0' }}>
                  🕐 Hours of Sleep
                </Label>
                <Input
                  type="number"
                  step="0.5"
                  min="0"
                  max="24"
                  value={formData.sleep_hours}
                  onChange={(e) => setFormData({ ...formData, sleep_hours: e.target.value })}
                  className="h-11 rounded-xl max-w-xs"
                  style={{ background: '#0B0F19', border: '1px solid #1E2430', color: '#FFFFFF' }}
                  placeholder="e.g. 7.5"
                />
              </div>
              <WellnessSlider type="energy" label="Energy Level"
                value={formData.energy_level} onChange={(v) => setFormData({ ...formData, energy_level: v })} />
              <WellnessSlider type="mood" label="Mood"
                value={formData.mood} onChange={(v) => setFormData({ ...formData, mood: v })} />
              <WellnessSlider type="recovery" label="Recovery (muscle soreness, fatigue)"
                value={formData.recovery} onChange={(v) => setFormData({ ...formData, recovery: v })} />
              <WellnessSlider type="focus" label="Focus &amp; Mental Clarity"
                value={formData.focus} onChange={(v) => setFormData({ ...formData, focus: v })} />
            </div>

            <div className="space-y-1.5">
              <Label className="text-sm font-medium" style={{ color: '#A7B0C0' }}>Notes (optional)</Label>
              <Textarea
                value={formData.notes}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                className="rounded-xl resize-none"
                style={{ background: '#0B0F19', border: '1px solid #1E2430', color: '#FFFFFF' }}
                rows={3}
                placeholder="Any additional observations..."
              />
            </div>

            <button
              type="submit"
              disabled={mutation.isPending}
              className="w-full h-12 rounded-xl font-semibold transition-opacity hover:opacity-90 disabled:opacity-50"
              style={{ background: 'linear-gradient(135deg, #00C2A8, #4DE2C1)', color: '#0B0F19' }}
            >
              {mutation.isPending ? 'Saving...' : 'Save Check-in'}
            </button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}