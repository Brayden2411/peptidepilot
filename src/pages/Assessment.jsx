import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { ArrowLeft, Brain, Sparkles, ChevronRight, Loader2, Crown, Lock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import ReactMarkdown from 'react-markdown';
import { useSubscription } from '../components/premium/useSubscription';
import PremiumBadge from '../components/premium/PremiumBadge';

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

  const { data: wellnessLogs } = useQuery({
    queryKey: ['wellnessLogs'],
    queryFn: () => base44.entities.WellnessLog.list('-date', 7),
    initialData: []
  });

  const { data: peptideLogs } = useQuery({
    queryKey: ['peptideLogs'],
    queryFn: () => base44.entities.PeptideLog.list('-date', 30),
    initialData: []
  });

  const toggleGoal = (goalId) => {
    setSelectedGoals(prev => 
      prev.includes(goalId) 
        ? prev.filter(g => g !== goalId)
        : [...prev, goalId]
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

    const result = await base44.integrations.Core.InvokeLLM({
      prompt,
      add_context_from_internet: true
    });

    setInsights(result);
    setLoading(false);
    setStep(4);
  };

  if (!subLoading && !isPremium) {
    return (
      <div className="min-h-screen bg-slate-950">
        <div className="max-w-2xl mx-auto px-4 py-16 text-center">
          <Link to={createPageUrl('Home')} className="inline-flex items-center gap-2 text-slate-600 hover:text-slate-900 mb-8">
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Dashboard</span>
          </Link>
          <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-amber-500 to-orange-600 flex items-center justify-center mx-auto mb-6 shadow-lg shadow-amber-500/30">
            <Brain className="w-10 h-10 text-white" />
          </div>
          <h1 className="text-3xl font-bold text-slate-900 mb-3">AI Wellness Assessment</h1>
          <p className="text-slate-500 mb-10 max-w-md mx-auto">
            Get personalized, research-backed peptide insights tailored to your goals and wellness data.
          </p>
          <div className="bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 rounded-2xl p-8 text-left">
            <div className="flex items-center gap-3 mb-5">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-500 to-orange-500 flex items-center justify-center">
                <Crown className="w-5 h-5 text-white" />
              </div>
              <div>
                <h2 className="text-white font-semibold">Unlock Your True Potential</h2>
                <p className="text-slate-400 text-sm">$5.99/month · Cancel anytime</p>
              </div>
            </div>
            <p className="text-slate-400 text-sm mb-6">
              Get the edge with deeper insights, smarter analytics, and seamless health integrations.
            </p>
            <ul className="space-y-2 mb-6 text-sm text-slate-300">
              {[
                'AI-powered personalized wellness assessment',
                'Research-backed peptide recommendations',
                'Advanced analytics & weekly reports',
                'Cycle Schedule peptide reminders',
                'Apple Health, Samsung & Garmin sync',
              ].map((f, i) => (
                <li key={i} className="flex items-center gap-2">
                  <Sparkles className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                  {f}
                </li>
              ))}
            </ul>
            <Link to={createPageUrl('Premium')}>
              <Button className="w-full h-12 bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 rounded-xl text-base font-medium">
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
        <Link to={createPageUrl('Home')} className="inline-flex items-center gap-2 text-slate-600 hover:text-slate-900 mb-6">
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Dashboard</span>
        </Link>

        <div className="bg-white rounded-3xl shadow-sm border border-slate-100 overflow-hidden">
          <div className="bg-gradient-to-br from-amber-500 to-orange-600 p-8 text-white">
            <div className="flex items-center gap-3 mb-2">
              <Brain className="w-6 h-6" />
              <h1 className="text-2xl font-semibold">AI Wellness Assessment</h1>
            </div>
            <div className="flex items-center gap-2">
              <p className="text-amber-100">Get personalized insights based on your goals</p>
              {isPremium && <PremiumBadge size="sm" />}
            </div>
            
            {step < 4 && (
              <div className="flex gap-2 mt-6">
                {[1, 2, 3].map(s => (
                  <div
                    key={s}
                    className={cn(
                      "h-1 flex-1 rounded-full transition-all",
                      s <= step ? "bg-white" : "bg-white/30"
                    )}
                  />
                ))}
              </div>
            )}
          </div>

          <div className="p-8">
            {step === 1 && (
              <div className="space-y-6">
                <div>
                  <h2 className="text-xl font-semibold text-slate-900 mb-2">What are your primary goals?</h2>
                  <p className="text-slate-500">Select all that apply</p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {goalOptions.map(goal => (
                    <button
                      key={goal.id}
                      onClick={() => toggleGoal(goal.id)}
                      className={cn(
                        "p-4 rounded-xl border-2 text-left transition-all",
                        selectedGoals.includes(goal.id)
                          ? "border-amber-500 bg-amber-50"
                          : "border-slate-200 hover:border-slate-300"
                      )}
                    >
                      <div className="flex items-center gap-3">
                        <span className="text-2xl">{goal.icon}</span>
                        <div>
                          <p className="font-medium text-slate-900">{goal.label}</p>
                          <p className="text-sm text-slate-500">{goal.description}</p>
                        </div>
                      </div>
                    </button>
                  ))}
                </div>

                <Button
                  onClick={() => setStep(2)}
                  disabled={selectedGoals.length === 0}
                  className="w-full h-14 rounded-xl bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-600 hover:to-orange-700 text-lg"
                >
                  Continue <ChevronRight className="ml-2 w-5 h-5" />
                </Button>
              </div>
            )}

            {step === 2 && (
              <div className="space-y-6">
                <div>
                  <h2 className="text-xl font-semibold text-slate-900 mb-2">What's your experience level?</h2>
                  <p className="text-slate-500">This helps us tailor recommendations</p>
                </div>

                <div className="space-y-3">
                  {experienceLevels.map(level => (
                    <button
                      key={level.id}
                      onClick={() => setExperience(level.id)}
                      className={cn(
                        "w-full p-4 rounded-xl border-2 text-left transition-all",
                        experience === level.id
                          ? "border-amber-500 bg-amber-50"
                          : "border-slate-200 hover:border-slate-300"
                      )}
                    >
                      <p className="font-medium text-slate-900">{level.label}</p>
                      <p className="text-sm text-slate-500">{level.description}</p>
                    </button>
                  ))}
                </div>

                <div className="flex gap-3">
                  <Button
                    variant="outline"
                    onClick={() => setStep(1)}
                    className="h-12 rounded-xl"
                  >
                    Back
                  </Button>
                  <Button
                    onClick={() => setStep(3)}
                    disabled={!experience}
                    className="flex-1 h-14 rounded-xl bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-600 hover:to-orange-700 text-lg"
                  >
                    Continue <ChevronRight className="ml-2 w-5 h-5" />
                  </Button>
                </div>
              </div>
            )}

            {step === 3 && (
              <div className="space-y-6">
                <div>
                  <h2 className="text-xl font-semibold text-slate-900 mb-2">Any specific concerns?</h2>
                  <p className="text-slate-500">Optional - share anything you'd like addressed</p>
                </div>

                <textarea
                  value={concerns}
                  onChange={(e) => setConcerns(e.target.value)}
                  className="w-full h-32 p-4 rounded-xl border border-slate-200 focus:ring-2 focus:ring-amber-500 focus:border-transparent resize-none"
                  placeholder="e.g., I've been struggling with poor sleep quality and slow recovery after workouts..."
                />

                <div className="flex gap-3">
                  <Button
                    variant="outline"
                    onClick={() => setStep(2)}
                    className="h-12 rounded-xl"
                  >
                    Back
                  </Button>
                  <Button
                    onClick={generateInsights}
                    disabled={loading}
                    className="flex-1 h-14 rounded-xl bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-600 hover:to-orange-700 text-lg"
                  >
                    {loading ? (
                      <>
                        <Loader2 className="mr-2 w-5 h-5 animate-spin" />
                        Analyzing...
                      </>
                    ) : (
                      <>
                        <Sparkles className="mr-2 w-5 h-5" />
                        Get Insights
                      </>
                    )}
                  </Button>
                </div>
              </div>
            )}

            {step === 4 && insights && (
              <div className="space-y-6">
                <div className="flex items-center gap-2 text-amber-600">
                  <Sparkles className="w-5 h-5" />
                  <span className="font-medium">Your Personalized Assessment</span>
                </div>

                <div className="prose prose-slate max-w-none">
                  <ReactMarkdown>{insights}</ReactMarkdown>
                </div>

                {!isPremium && (
                  <div className="bg-gradient-to-br from-amber-50 to-orange-50 rounded-xl p-6 border border-amber-200">
                    <div className="flex items-start gap-4">
                      <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-amber-500 to-orange-500 flex items-center justify-center flex-shrink-0">
                        <Crown className="w-6 h-6 text-white" />
                      </div>
                      <div>
                        <h4 className="font-semibold text-slate-900 mb-1">Unlock Your True Potential</h4>
                        <p className="text-sm text-slate-600 mb-3">
                          Get the edge with advanced AI insights, weekly wellness reports, analytics, and health integrations — all for $5.99/month.
                        </p>
                        <Link to={createPageUrl('Premium')}>
                          <Button size="sm" className="bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 rounded-lg">
                            <Crown className="w-4 h-4 mr-1" />
                            Get the edge. Upgrade for $5.99/month.
                          </Button>
                        </Link>
                      </div>
                    </div>
                  </div>
                )}

                <div className="pt-6 border-t border-slate-100">
                  <p className="text-sm text-slate-500 mb-4">
                    <strong>Disclaimer:</strong> This information is for educational purposes only and is not medical advice. 
                    Always consult with a healthcare provider before starting any new supplement or peptide protocol.
                  </p>
                  <Button
                    onClick={() => {
                      setStep(1);
                      setSelectedGoals([]);
                      setExperience('');
                      setConcerns('');
                      setInsights(null);
                    }}
                    variant="outline"
                    className="rounded-xl"
                  >
                    Start New Assessment
                  </Button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}