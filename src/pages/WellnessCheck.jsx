import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { format } from 'date-fns';
import { ArrowLeft, Check, Activity } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Link } from 'react-router-dom';
import WellnessSlider from '../components/ui/WellnessSlider';

export default function WellnessCheck() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [showSuccess, setShowSuccess] = useState(false);

  const [formData, setFormData] = useState({
    date: format(new Date(), 'yyyy-MM-dd'),
    sleep_quality: 5,
    sleep_hours: '',
    energy_level: 5,
    mood: 5,
    recovery: 5,
    focus: 5,
    notes: ''
  });

  const mutation = useMutation({
    mutationFn: (data) => base44.entities.WellnessLog.create({
      ...data,
      sleep_hours: data.sleep_hours ? parseFloat(data.sleep_hours) : undefined
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['wellnessLogs'] });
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
          <h2 className="text-2xl font-semibold text-slate-900 mb-2">Check-in Complete!</h2>
          <p className="text-slate-500">Your wellness metrics have been recorded.</p>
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
          <div className="bg-gradient-to-br from-emerald-500 to-teal-600 p-8 text-white">
            <div className="flex items-center gap-3 mb-2">
              <Activity className="w-6 h-6" />
              <h1 className="text-2xl font-semibold">Wellness Check</h1>
            </div>
            <p className="text-emerald-100">Track how you're feeling today</p>
          </div>

          <form onSubmit={handleSubmit} className="p-8 space-y-8">
            <div className="space-y-2">
              <Label className="text-slate-700">Date</Label>
              <Input
                type="date"
                value={formData.date}
                onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                className="h-12 rounded-xl max-w-xs"
                required
              />
            </div>

            <div className="space-y-6">
              <WellnessSlider
                type="sleep"
                label="Sleep Quality"
                value={formData.sleep_quality}
                onChange={(v) => setFormData({ ...formData, sleep_quality: v })}
              />

              <div className="space-y-2">
                <Label className="text-slate-700 flex items-center gap-2">
                  🕐 Hours of Sleep
                </Label>
                <Input
                  type="number"
                  step="0.5"
                  min="0"
                  max="24"
                  value={formData.sleep_hours}
                  onChange={(e) => setFormData({ ...formData, sleep_hours: e.target.value })}
                  className="h-12 rounded-xl max-w-xs"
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

            <div className="space-y-2">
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
              className="w-full h-14 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-lg font-medium"
              disabled={mutation.isPending}
            >
              {mutation.isPending ? 'Saving...' : 'Save Check-in'}
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}