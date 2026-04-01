import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { ArrowLeft, Brain, Sparkles, ChevronRight, Loader2, Crown } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import ReactMarkdown from 'react-markdown';
import { useSubscription } from '../components/premium/useSubscription';
import PremiumBadge from '../components/premium/PremiumBadge';
import MedicalDisclaimer from '../components/legal/MedicalDisclaimer';
import LegalFooter from '../components/legal/LegalFooter';

const goalOptions = [
  { id: 'sleep', label: 'Better Sleep', icon: '🌙', description: 'Deeper, more restorative sleep' },
  { id: 'recovery', label: 'Faster Recovery', icon: '💪', description: 'Reduce muscle soreness & fatigue' },
  { id: 'energy', label: 'More Energy', icon: '⚡', description: 'Feel more energized throughout the day' },
  { id: 'focus', label: 'Mental Clarity', icon: '🎯', description: 'Sharper focus and cognition' },
  { id: 'anti_aging', label: 'Anti-Aging', icon: '✨', description: 'Support longevity and vitality' },
  { id: 'performance', label: 'Athletic Performance', icon: '🏃', description: 'Enhance physical capabilities' },
  { id: 'immune', label: 'Immune Support', icon: '🛡️', description: 'Strengthen immune function' },
  { id: 'body_composition', label: 'Body Composition', icon: '📊', description: 'Optimize fat loss and muscle' }
];

const experienceLevels = [
  { id: 'new', label: 'New to peptides', description: 'Just starting to learn' },
  { id: 'beginner', label: 'Beginner', description: '0-6 months experience' },
  { id: 'intermediate', label: 'Intermediate', description: '6+ months experience' },
  { id: 'advanced', label: 'Advanced', description: '2+ years experience' }
];

export default function Assessment() {
  const [step, setStep] = useState(1);
  const [selectedGoals, setSelectedGoals] = useState([]);
  const [experience, setExperience] = useState('');
  const [concerns, setConcerns] = useState('');
  const [loading, setLoading] = useState(false);
  const [insights, setInsights] = useState(null);
  const { isPremium, isLoading: subLoading } = useSubscription();

  const [user, setUser] = React.useState(null);

  React.useEffect(() => {
    base44.auth.me().then(u => {
      setUser(u);
      // Pre-populate experience from user profile
      if (u?.experienceLevel) {
        const map = { beginner: 'beginner', intermediate: 'intermediate', advanced: 'advanced' };
        if (map[u.experienceLevel]) setExperience(map[u.experienceLevel]);
      }
    }).catch(() => {});
  }, []);

  const { data: wellnessLogs } = useQuery({
    queryKey: ['wellnessLogs', user?.email],
    queryFn: () => user ? base44.entities.WellnessLog.filter({ created_by: user.email }, '-date', 7) : [],
    enabled: !!user,
    initialData: []
  });

  const { data: peptideLogs } = useQuery({
    queryKey: ['peptideLogs', user?.email],
    queryFn: () => user ? base44.entities.PeptideLog.filter({ created_by: user.email }, '-date', 30) : [],
    enabled: !!user,
    initialData: []
  });

  const toggleGoal = (goalId) => {
    setSelectedGoals(prev =>
      prev.includes(goalId) ? prev.filter(g => g !== goalId) : [...prev, goalId]
    );
  };

  const generateInsights = async () => {
    setLoading(true);
    const recentPeptides = [...new Set(peptideLogs.map(l => l.peptide_name))];
    const avgWellness = wellnessLogs.length > 0 ? {
      sleep: (wellnessLogs.reduce((a, b) => a + (b.sleep_quality || 0), 0) / wellnessLogs.length).toFixed(1),
      energy: (wellnessLogs.reduce((a, b) => a + (b.energy_level || 0), 0) / wellnessLogs.length).toFixed(1),
      mood: (wellnessLogs.reduce((a, b) => a + (b.mood || 0), 0) / wellnessLogs.length).toFixed(1),
      recovery: (wellnessLogs.reduce((a, b) => a + (b.recovery || 0), 0) / wellnessLogs.length).toFixed(1),
      focus: (wellnessLogs.reduce((a, b) => a + (b.focus || 0), 0) / wellnessLogs.length).toFixed(1)
    } : null;

    const prompt = `You are a knowledgeable wellness consultant specializing in peptide research and optimization. 
    
Based on the following user profile, provide personalized, research-backed insights and suggestions:

**User Goals:** ${selectedGoals.map(g => goalOptions.find(o => o.id === g)?.label).join(', ')}

**Experience Level:** ${experienceLevels.find(e => e.id === experience)?.label}

**Current Peptides Being Used:** ${recentPeptides.length > 0 ? recentPeptides.join(', ') : 'None logged yet'}

**Recent Wellness Metrics (7-day average):**
${avgWellness ? `
- Sleep Quality: ${avgWellness.sleep}/10
- Energy Level: ${avgWellness.energy}/10
- Mood: ${avgWellness.mood}/10
- Recovery: ${avgWellness.recovery}/10
- Focus: ${avgWellness.focus}/10
` : 'No wellness data logged yet'}

**User's Specific Concerns:** ${concerns || 'None specified'}

Please provide:
1. **Personalized Assessment** - A brief analysis of their current situation based on their goals and data
2. **Research-Backed Suggestions** - Specific peptides that may support their goals (include brief mechanism explanations)
3. **Lifestyle Tips** - Complementary lifestyle factors that could enhance results
4. **Important Considerations** - Any safety notes or things to discuss with a healthcare provider

Keep the response informative but accessible. Focus on education rather than medical advice. Use markdown formatting.`;

    const result = await base44.integrations.Core.InvokeLLM({ prompt, add_context_from_internet: true });
    setInsights(result);
    setLoading(false);
    setStep(4);
  };

  if (!subLoading && !isPremium) {
    return (
      <div className="min-h-screen bg-slate-950">
        <div className="max-w-2xl mx-auto px-4 py-16 text-center">
          <Link to={createPageUrl('Home')} className="inline-flex items-center gap-2 text-slate-500 hover:text-slate-300 mb-8 transition-colors">
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Dashboard</span>
          </Link>
          <div className="w-20 h-20 rounded-2xl bg-teal-500/10 border border-teal-500/30 flex items-center justify-center mx-auto mb-6">
            <Brain className="w-10 h-10 text-teal-400" />
          </div>
          <h1 className="text-3xl font-bold text-slate-200 mb-3">AI Wellness Assessment</h1>
          <p className="text-slate-400 mb-10 max-w-md mx-auto">
            Get personalized, research-backed peptide insights tailored to your goals and wellness data.
          </p>
          <div className="bg-slate-900 border border-teal-700/40 rounded-2xl p-8 text-left shadow-[0_0_12px_rgba(45,212,191,0.35)]">
            <div className="flex items-center gap-3 mb-5">
              <div className="w-10 h-10 rounded-xl bg-teal-500/10 border border-teal-500/20 flex items-center justify-center">
                <Crown className="w-5 h-5 text-teal-400" />
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <h2 className="text-slate-200 font-semibold">AI Wellness Assessment</h2>
                  <span className="bg-teal-500 text-slate-950 px-2 py-1 rounded-md text-xs font-semibold">PRO</span>
                </div>
                <p className="text-slate-400 text-sm">$5.99/month · Cancel anytime</p>
              </div>
            </div>
            <ul className="space-y-2 mb-6 text-sm text-slate-400">
              {[
                'AI-powered personalized wellness assessment',
                'Research-backed peptide recommendations',
                'Advanced analytics & weekly reports',
                'Cycle Schedule peptide reminders',
                'Apple Health, Samsung & Garmin sync',
              ].map((f, i) => (
                <li key={i} className="flex items-center gap-2">
                  <Sparkles className="w-3.5 h-3.5 text-teal-400 shrink-0" />
                  {f}
                </li>
              ))}
            </ul>
            <Link to={createPageUrl('Premium')}>
              <Button className="w-full h-12 bg-teal-500 hover:bg-teal-600 text-slate-950 rounded-xl text-base font-semibold shadow-[0_0_12px_rgba(45,212,191,0.35)]">
                <Crown className="w-5 h-5 mr-2" />
                Get the edge. Upgrade for $5.99/month.
              </Button>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950">
      <div className="max-w-3xl mx-auto px-4 py-8">
        <Link to={createPageUrl('Home')} className="inline-flex items-center gap-2 text-slate-500 hover:text-slate-300 mb-6 transition-colors text-sm">
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Dashboard</span>
        </Link>

        {/* Header card */}
        <MedicalDisclaimer />
        <div className="mt-4" />
        <div className="bg-slate-900 border border-teal-700/40 rounded-2xl overflow-hidden mb-6 shadow-[0_0_12px_rgba(45,212,191,0.35)]">
          <div className="p-6 border-b border-slate-800">
            <div className="flex items-center gap-3 mb-1">
              <div className="w-10 h-10 rounded-xl bg-teal-500/10 border border-teal-500/20 flex items-center justify-center">
                <Brain className="w-5 h-5 text-teal-400" />
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <h1 className="text-xl font-semibold text-slate-200">AI Wellness Assessment</h1>
                  <span className="bg-teal-500 text-slate-950 px-2 py-1 rounded-md text-xs font-semibold">PRO</span>
                </div>
                <p className="text-slate-400 text-sm">
          {user?.firstName ? `Hey ${user.firstName}! Get personalized insights based on your goals` : 'Get personalized insights based on your goals'}
        </p>
              </div>
            </div>
            {step < 4 && (
              <div className="flex gap-2 mt-4">
                {[1, 2, 3].map(s => (
                  <div key={s} className={cn("h-1 flex-1 rounded-full transition-all", s <= step ? "bg-teal-500" : "bg-slate-700")} />
                ))}
              </div>
            )}
          </div>

          <div className="p-6">
            {/* Step 1: Goals */}
            {step === 1 && (
              <div className="space-y-5">
                <div>
                  <h2 className="text-lg font-semibold text-slate-200 mb-1">What are your primary goals?</h2>
                  <p className="text-slate-400 text-sm">Select all that apply</p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {goalOptions.map(goal => (
                    <button
                      key={goal.id}
                      onClick={() => toggleGoal(goal.id)}
                      className={cn(
                        "p-4 rounded-xl border text-left transition-all",
                        selectedGoals.includes(goal.id)
                          ? "border-teal-500 bg-teal-500/10"
                          : "border-slate-700 bg-slate-800 hover:border-slate-600"
                      )}
                    >
                      <div className="flex items-center gap-3">
                        <span className="text-2xl">{goal.icon}</span>
                        <div>
                          <p className={cn("font-medium text-sm", selectedGoals.includes(goal.id) ? "text-teal-300" : "text-slate-200")}>{goal.label}</p>
                          <p className="text-xs text-slate-400">{goal.description}</p>
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
                <Button
                  onClick={() => setStep(2)}
                  disabled={selectedGoals.length === 0}
                  className="w-full h-12 rounded-xl bg-teal-500 hover:bg-teal-600 text-slate-950 font-semibold"
                >
                  Continue <ChevronRight className="ml-2 w-4 h-4" />
                </Button>
              </div>
            )}

            {/* Step 2: Experience */}
            {step === 2 && (
              <div className="space-y-5">
                <div>
                  <h2 className="text-lg font-semibold text-slate-200 mb-1">What's your experience level?</h2>
                  <p className="text-slate-400 text-sm">
                    {user?.experienceLevel && experience
                      ? 'Pre-filled from your profile — you can change it here'
                      : 'This helps us tailor recommendations'}
                  </p>
                </div>
                <div className="space-y-2.5">
                  {experienceLevels.map(level => (
                    <button
                      key={level.id}
                      onClick={() => setExperience(level.id)}
                      className={cn(
                        "w-full p-4 rounded-xl border text-left transition-all",
                        experience === level.id
                          ? "border-teal-500 bg-teal-500/10"
                          : "border-slate-700 bg-slate-800 hover:border-slate-600"
                      )}
                    >
                      <p className={cn("font-medium text-sm", experience === level.id ? "text-teal-300" : "text-slate-200")}>{level.label}</p>
                      <p className="text-xs text-slate-400">{level.description}</p>
                    </button>
                  ))}
                </div>
                <div className="flex gap-3">
                  <Button variant="outline" onClick={() => setStep(1)} className="h-11 rounded-xl border-slate-700 text-slate-300 hover:bg-slate-800">Back</Button>
                  <Button onClick={() => setStep(3)} disabled={!experience} className="flex-1 h-12 rounded-xl bg-teal-500 hover:bg-teal-600 text-slate-950 font-semibold">
                    Continue <ChevronRight className="ml-2 w-4 h-4" />
                  </Button>
                </div>
              </div>
            )}

            {/* Step 3: Concerns */}
            {step === 3 && (
              <div className="space-y-5">
                <div>
                  <h2 className="text-lg font-semibold text-slate-200 mb-1">Any specific concerns?</h2>
                  <p className="text-slate-400 text-sm">Optional — share anything you'd like addressed</p>
                </div>
                <textarea
                  value={concerns}
                  onChange={(e) => setConcerns(e.target.value)}
                  className="w-full h-32 p-4 rounded-xl border border-slate-700 bg-slate-800 text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-teal-500 focus:ring-1 focus:ring-teal-500 resize-none"
                  placeholder="e.g., I've been struggling with poor sleep quality and slow recovery after workouts..."
                />
                <div className="flex gap-3">
                  <Button variant="outline" onClick={() => setStep(2)} className="h-11 rounded-xl border-slate-700 text-slate-300 hover:bg-slate-800">Back</Button>
                  <Button onClick={generateInsights} disabled={loading} className="flex-1 h-12 rounded-xl bg-teal-500 hover:bg-teal-600 text-slate-950 font-semibold">
                    {loading ? (
                      <><Loader2 className="mr-2 w-4 h-4 animate-spin" />Analyzing...</>
                    ) : (
                      <><Sparkles className="mr-2 w-4 h-4" />Get Insights</>
                    )}
                  </Button>
                </div>
              </div>
            )}

            {/* Step 4: Results */}
            {step === 4 && insights && (
              <div className="space-y-5">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-teal-400" />
                  <span className="font-semibold text-teal-400">Your Personalized Assessment</span>
                </div>

                <div className="prose prose-invert prose-sm max-w-none
                  [&_h1]:text-slate-200 [&_h2]:text-slate-200 [&_h3]:text-slate-200 [&_h4]:text-slate-200
                  [&_p]:text-slate-400 [&_li]:text-slate-400
                  [&_strong]:text-teal-400
                  [&_a]:text-teal-400
                  [&_blockquote]:border-teal-500/50 [&_blockquote]:text-slate-400
                  [&_code]:bg-slate-800 [&_code]:text-teal-300 [&_code]:rounded [&_code]:px-1">
                  <ReactMarkdown>{insights}</ReactMarkdown>
                </div>

                <div className="pt-4 border-t border-slate-800">
                  <p className="text-xs text-slate-500 mb-4">
                    <strong className="text-slate-400">Disclaimer:</strong> This information is for educational purposes only and is not medical advice.
                    Always consult with a healthcare provider before starting any new supplement or peptide protocol.
                  </p>
                  <div className="flex gap-3 flex-wrap">
                    <Button
                      onClick={() => { setStep(1); setSelectedGoals([]); setExperience(''); setConcerns(''); setInsights(null); }}
                      className="bg-slate-800 text-slate-200 border border-slate-700 hover:bg-slate-700 rounded-xl"
                    >
                      Start New Assessment
                    </Button>
                    <Link to={createPageUrl('PeptideLibrary')}>
                      <Button className="bg-teal-500 text-slate-950 hover:bg-teal-600 rounded-xl font-semibold">
                        View Peptide Library
                      </Button>
                    </Link>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
        <LegalFooter />
      </div>
    </div>
  );
}