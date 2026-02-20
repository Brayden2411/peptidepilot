import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Brain, Crown, Lock, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import ReactMarkdown from 'react-markdown';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';

export default function GoalAIInsights({ isPremium, goals, peptideLogs, wellnessLogs }) {
  const [insights, setInsights] = useState(null);
  const [loading, setLoading] = useState(false);

  if (!isPremium) {
    return (
      <div className="relative rounded-2xl overflow-hidden border border-slate-200 bg-white">
        <div className="p-5 blur-sm pointer-events-none select-none">
          <div className="flex items-center gap-2 mb-3">
            <Brain className="w-4 h-4 text-violet-500" />
            <span className="font-semibold text-slate-700">AI Goal Insights</span>
          </div>
          <div className="space-y-2">
            <div className="h-3 bg-slate-100 rounded-full w-full" />
            <div className="h-3 bg-slate-100 rounded-full w-3/4" />
            <div className="h-3 bg-slate-100 rounded-full w-5/6" />
          </div>
        </div>
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-white/85 backdrop-blur-sm gap-3">
          <Lock className="w-5 h-5 text-amber-500" />
          <p className="text-sm font-medium text-slate-700">AI Insights are Premium</p>
          <Link to={createPageUrl('Premium')}>
            <Button size="sm" className="bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 rounded-xl gap-1.5">
              <Crown className="w-3.5 h-3.5" /> Upgrade
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  const generate = async () => {
    setLoading(true);
    const activeGoals = goals.filter(g => g.status === 'active');
    const recentLogs = peptideLogs.slice(0, 30);
    const avgSleep = wellnessLogs.length ? (wellnessLogs.reduce((a, b) => a + (b.sleep_quality || 0), 0) / wellnessLogs.length).toFixed(1) : 'N/A';
    const avgEnergy = wellnessLogs.length ? (wellnessLogs.reduce((a, b) => a + (b.energy_level || 0), 0) / wellnessLogs.length).toFixed(1) : 'N/A';

    const prompt = `You are a wellness coach analyzing peptide usage and health goal progress. Based on the data below, provide 3-4 short, specific, non-medical insights about the user's progress and consistency. Focus on behavioral patterns, adherence, and motivational observations. Do NOT give medical advice.

Active Goals: ${activeGoals.map(g => `${g.goal_type} (${g.current_value || 0}/${g.target_value})`).join(', ')}
Recent peptide logs (last 30): ${recentLogs.map(l => `${l.peptide_name} ${l.dosage}${l.unit} on ${l.date}`).join(', ')}
Avg sleep quality: ${avgSleep}/10
Avg energy: ${avgEnergy}/10
Days with logs (last 30 days): ${new Set(recentLogs.map(l => l.date)).size}

Return bullet points only, keep each under 2 sentences.`;

    try {
      const res = await base44.integrations.Core.InvokeLLM({ prompt });
      setInsights(res);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-100 p-5">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Brain className="w-4 h-4 text-violet-500" />
          <span className="font-semibold text-slate-700">AI Goal Insights</span>
        </div>
        <Button size="sm" variant="outline" onClick={generate} disabled={loading} className="rounded-xl gap-1.5 text-xs">
          <Sparkles className="w-3.5 h-3.5 text-violet-400" />
          {loading ? 'Analyzing...' : insights ? 'Refresh' : 'Generate Insights'}
        </Button>
      </div>
      {!insights && !loading && (
        <p className="text-sm text-slate-400 text-center py-4">Click "Generate Insights" to get personalized observations about your goal progress.</p>
      )}
      {loading && (
        <div className="space-y-2 animate-pulse">
          <div className="h-3 bg-slate-100 rounded-full w-full" />
          <div className="h-3 bg-slate-100 rounded-full w-3/4" />
          <div className="h-3 bg-slate-100 rounded-full w-5/6" />
        </div>
      )}
      {insights && (
        <ReactMarkdown className="prose prose-sm prose-slate max-w-none text-slate-700 [&>ul]:space-y-2 [&>ul>li]:text-sm">
          {insights}
        </ReactMarkdown>
      )}
      <p className="text-xs text-slate-400 mt-3 italic">For informational purposes only. Not medical advice.</p>
    </div>
  );
}