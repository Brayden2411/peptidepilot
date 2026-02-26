import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { createPageUrl } from '@/utils';
import { format } from 'date-fns';
import { ArrowLeft, Check, Activity, Plus, Brain } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Link } from 'react-router-dom';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import WellnessSlider from '../components/ui/WellnessSlider';
import WellnessCategoryCard from '../components/wellness/WellnessCategoryCard';
import WellnessForecast from '../components/wellness/WellnessForecast';
import { useCategoryScore } from '../components/wellness/useCategoryScore';
import { useSubscription } from '../components/premium/useSubscription';
import { useAppSync } from '../components/core/useAppSync';
import { EventBus } from '../components/core/eventBus';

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
  useAppSync();

  const [checkInOpen, setCheckInOpen] = useState(false);
  const [formData, setFormData] = useState(emptyForm);
  const [showSuccess, setShowSuccess] = useState(false);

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
      // Invalidate all wellness-related queries so scores, correlations, and insights recalculate immediately
      queryClient.invalidateQueries({ queryKey: ['wellnessLogs'] });
      queryClient.invalidateQueries({ queryKey: ['goals'] });
      queryClient.invalidateQueries({ queryKey: ['userGoals'] });
      queryClient.invalidateQueries({ queryKey: ['peptideLogs'] });
      queryClient.invalidateQueries({ queryKey: ['peptideCycles'] });
      setCheckInOpen(false);
      setShowSuccess(true);
      setFormData(emptyForm);
      setTimeout(() => setShowSuccess(false), 2000);
    }
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    mutation.mutate(formData);
  };

  const loggedToday = wellnessLogs.some(l => l.date === format(new Date(), 'yyyy-MM-dd'));

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="max-w-2xl mx-auto px-4 py-8 space-y-6">
        {/* Header */}
        <div>
          <Link to={createPageUrl('Home')} className="inline-flex items-center gap-2 text-slate-600 hover:text-slate-900 mb-5">
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Dashboard</span>
          </Link>
          <div className="flex items-center justify-between flex-wrap gap-3">
            <div>
              <h1 className="text-2xl font-semibold text-slate-900">Your Wellness Today</h1>
              <p className="text-sm text-slate-500 mt-0.5">Updated daily based on your logs</p>
            </div>
            <Button
              onClick={() => setCheckInOpen(true)}
              className="rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 gap-2"
            >
              <Plus className="w-4 h-4" />
              {loggedToday ? 'Update Check-in' : 'Daily Check-in'}
            </Button>
          </div>
          {loggedToday && (
            <div className="mt-3 inline-flex items-center gap-2 bg-emerald-50 text-emerald-700 text-xs px-3 py-1.5 rounded-full">
              <Check className="w-3.5 h-3.5" /> Checked in today
            </div>
          )}
        </div>

        {/* Success toast */}
        {showSuccess && (
          <div className="bg-emerald-50 border border-emerald-100 rounded-2xl p-4 flex items-center gap-3">
            <div className="w-8 h-8 bg-emerald-100 rounded-full flex items-center justify-center shrink-0">
              <Check className="w-4 h-4 text-emerald-600" />
            </div>
            <p className="text-sm font-medium text-emerald-800">Check-in saved! Scores will update shortly.</p>
          </div>
        )}

        {/* Wellness Forecast */}
        <WellnessForecast wellnessLogs={wellnessLogs} isPremium={isPremium} />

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

        {/* Bottom CTA */}
        <div className="bg-gradient-to-br from-violet-50 to-purple-50 border border-violet-100 rounded-2xl p-6 text-center">
          <p className="text-sm font-semibold text-slate-800 mb-1">Want deeper insights?</p>
          <p className="text-xs text-slate-500 mb-4">Get an AI-powered assessment of your full wellness picture.</p>
          <Link to={createPageUrl('Assessment')}>
            <Button className="rounded-xl bg-gradient-to-r from-violet-500 to-purple-600 hover:from-violet-600 hover:to-purple-700 gap-2">
              <Brain className="w-4 h-4" />
              Take AI Assessment
            </Button>
          </Link>
        </div>
      </div>

      {/* Check-in Dialog */}
      <Dialog open={checkInOpen} onOpenChange={setCheckInOpen}>
        <DialogContent className="sm:max-w-md max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Activity className="w-5 h-5 text-emerald-500" />
              Daily Wellness Check-in
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-5 pt-2">
            <div className="space-y-1.5">
              <Label className="text-slate-700">Date</Label>
              <Input
                type="date"
                value={formData.date}
                onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                className="h-11 rounded-xl max-w-xs"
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
                <Label className="text-slate-700 flex items-center gap-2">🕐 Hours of Sleep</Label>
                <Input
                  type="number"
                  step="0.5"
                  min="0"
                  max="24"
                  value={formData.sleep_hours}
                  onChange={(e) => setFormData({ ...formData, sleep_hours: e.target.value })}
                  className="h-11 rounded-xl max-w-xs"
                  placeholder="e.g. 7.5"
                />
              </div>
              <WellnessSlider
                type="energy"
                label="Energy Level"
                value={formData.energy_level}
                onChange={(v) => setFormData({ ...formData, energy_level: v })}
              />
              <WellnessSlider
                type="mood"
                label="Mood"
                value={formData.mood}
                onChange={(v) => setFormData({ ...formData, mood: v })}
              />
              <WellnessSlider
                type="recovery"
                label="Recovery (muscle soreness, fatigue)"
                value={formData.recovery}
                onChange={(v) => setFormData({ ...formData, recovery: v })}
              />
              <WellnessSlider
                type="focus"
                label="Focus & Mental Clarity"
                value={formData.focus}
                onChange={(v) => setFormData({ ...formData, focus: v })}
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-slate-700">Notes (optional)</Label>
              <Textarea
                value={formData.notes}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                className="rounded-xl resize-none"
                rows={3}
                placeholder="Any additional observations..."
              />
            </div>

            <Button
              type="submit"
              className="w-full h-12 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 font-medium"
              disabled={mutation.isPending}
            >
              {mutation.isPending ? 'Saving...' : 'Save Check-in'}
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}