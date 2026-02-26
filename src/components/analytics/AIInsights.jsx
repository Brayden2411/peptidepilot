import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Brain, Sparkles, Loader2 } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { base44 } from '@/api/base44Client';
import { subDays, format, differenceInDays, parseISO } from 'date-fns';

export default function AIInsights({ peptideLogs, reminders, wellnessLogs }) {
  const [loading, setLoading] = useState(false);
  const [report, setReport] = useState(null);

  const generate = async () => {
    setLoading(true);

    const thirtyDaysAgo = subDays(new Date(), 30);
    const recentLogs = peptideLogs.filter(l => new Date(l.date) >= thirtyDaysAgo && l.status === 'logged');

    // Freq map
    const freqMap = {};
    recentLogs.forEach(l => { freqMap[l.peptide_name] = (freqMap[l.peptide_name] || 0) + 1; });

    // Consistency
    let consistencyNote = 'No cycle schedule data.';
    if (reminders.length > 0 && recentLogs.length > 0) {
      const expected = reminders.filter(r => r.is_active).length * 30;
      const pct = expected > 0 ? Math.round((recentLogs.length / expected) * 100) : 0;
      consistencyNote = `~${pct}% adherence based on ${recentLogs.length} logged doses vs ~${expected} expected.`;
    }

    // Wellness summary
    const wAvg = wellnessLogs.slice(0, 14);
    const avgMetric = (key) => wAvg.length > 0
      ? (wAvg.reduce((a, b) => a + (b[key] || 0), 0) / wAvg.length).toFixed(1)
      : null;

    const prompt = `You are a non-medical wellness tracking assistant. Based on the user's peptide tracking data, generate helpful, educational insights.

IMPORTANT: Do NOT provide medical advice. Focus only on patterns, frequency, and consistency observations.

**Peptide Usage (last 30 days):**
${Object.entries(freqMap).map(([n, c]) => `- ${n}: ${c} doses`).join('\n') || 'None logged'}

**Consistency:** ${consistencyNote}

**Wellness Metrics (last 14 entries):**
${avgMetric('sleep_quality') ? `Sleep: ${avgMetric('sleep_quality')}/10, Energy: ${avgMetric('energy_level')}/10, Mood: ${avgMetric('mood')}/10, Recovery: ${avgMetric('recovery')}/10, Focus: ${avgMetric('focus')}/10` : 'No wellness data'}

**Active Reminders:** ${reminders.filter(r => r.is_active).map(r => `${r.peptide_name} at ${r.time}`).join(', ') || 'None'}

Please generate:
1. **Usage Patterns** - Observations on frequency and consistency
2. **Trend Summary** - What's trending in their protocol
3. **Consistency Observation** - How well they're sticking to their schedule
4. **Cycle Progress Note** - General observations on cycle adherence
5. **Suggestions** - 2-3 non-medical, general suggestions (e.g. logging more, staying consistent)

Keep it supportive, brief, and educational. Use markdown. Do not diagnose or prescribe.`;

    const result = await base44.integrations.Core.InvokeLLM({ prompt });
    setReport(result);
    setLoading(false);
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between flex-wrap gap-2">
          <CardTitle className="flex items-center gap-2">
            <Brain className="w-5 h-5 text-amber-500" />
            AI-Generated Insights
          </CardTitle>
          <Button
            onClick={generate}
            disabled={loading}
            className="bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 rounded-xl"
          >
            {loading ? (
              <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Analyzing...</>
            ) : (
              <><Sparkles className="w-4 h-4 mr-2" />{report ? 'Regenerate' : 'Generate Insights'}</>
            )}
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        {report ? (
          <div className="prose prose-slate prose-sm max-w-none">
            <ReactMarkdown>{report}</ReactMarkdown>
          </div>
        ) : (
          <div className="text-center py-10 text-slate-400">
            <Brain className="w-10 h-10 mx-auto mb-3 opacity-40" />
            <p className="text-sm">Click "Generate Insights" for AI-powered observations on your peptide usage patterns.</p>
            <p className="text-xs mt-1 text-slate-300">Non-medical educational insights only.</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}