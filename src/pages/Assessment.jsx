import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { ArrowLeft, Brain, Sparkles, ChevronRight, Loader2, Crown, Check } from 'lucide-react';
import { cn } from '@/lib/utils';
import ReactMarkdown from 'react-markdown';
import { useSubscription } from '../components/premium/useSubscription';

const goalOptions = [
  { id: 'sleep',            label: 'Better Sleep',          icon: '🌙', description: 'Deeper, more restorative sleep' },
  { id: 'recovery',         label: 'Faster Recovery',       icon: '💪', description: 'Reduce muscle soreness & fatigue' },
  { id: 'energy',           label: 'More Energy',           icon: '⚡', description: 'Feel more energized throughout the day' },
  { id: 'focus',            label: 'Mental Clarity',        icon: '🎯', description: 'Sharper focus and cognition' },
  { id: 'anti_aging',       label: 'Anti-Aging',            icon: '✨', description: 'Support longevity and vitality' },
  { id: 'performance',      label: 'Athletic Performance',  icon: '🏃', description: 'Enhance physical capabilities' },
  { id: 'immune',           label: 'Immune Support',        icon: '🛡️', description: 'Strengthen immune function' },
  { id: 'body_composition', label: 'Body Composition',      icon: '📊', description: 'Optimize fat loss and muscle' },
];

const experienceLevels = [
  { id: 'new',          label: 'New to peptides',   description: 'Just starting to learn' },
  { id: 'beginner',     label: 'Beginner',          description: '0–6 months experience' },
  { id: 'intermediate', label: 'Intermediate',      description: '6+ months experience' },
  { id: 'advanced',     label: 'Advanced',          description: '2+ years experience' },
];

const STEPS = [
  { num: 1, label: 'Your Goals' },
  { num: 2, label: 'Experience' },
  { num: 3, label: 'Concerns' },
];

export default function Assessment() {
  const [step, setStep]               = useState(1);
  const [selectedGoals, setSelectedGoals] = useState([]);
  const [experience, setExperience]   = useState('');
  const [concerns, setConcerns]       = useState('');
  const [loading, setLoading]         = useState(false);
  const [insights, setInsights]       = useState(null);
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
      prev.includes(goalId) ? prev.filter(g => g !== goalId) : [...prev, goalId]
    );
  };

  const generateInsights = async () => {
    setLoading(true);
    const recentPeptides = [...new Set(peptideLogs.map(l => l.peptide_name))];
    const avgWellness = wellnessLogs.length > 0 ? {
      sleep:    (wellnessLogs.reduce((a, b) => a + (b.sleep_quality || 0), 0) / wellnessLogs.length).toFixed(1),
      energy:   (wellnessLogs.reduce((a, b) => a + (b.energy_level  || 0), 0) / wellnessLogs.length).toFixed(1),
      mood:     (wellnessLogs.reduce((a, b) => a + (b.mood          || 0), 0) / wellnessLogs.length).toFixed(1),
      recovery: (wellnessLogs.reduce((a, b) => a + (b.recovery      || 0), 0) / wellnessLogs.length).toFixed(1),
      focus:    (wellnessLogs.reduce((a, b) => a + (b.focus         || 0), 0) / wellnessLogs.length).toFixed(1),
    } : null;

    const result = await base44.integrations.Core.InvokeLLM({
      prompt: `You are a knowledgeable wellness consultant specializing in peptide research and optimization. 
Based on the following user profile, provide personalized, research-backed insights and suggestions:
**User Goals:** ${selectedGoals.map(g => goalOptions.find(o => o.id === g)?.label).join(', ')}
**Experience Level:** ${experienceLevels.find(e => e.id === experience)?.label}
**Current Peptides Being Used:** ${recentPeptides.length > 0 ? recentPeptides.join(', ') : 'None logged yet'}
**Recent Wellness Metrics (7-day average):**
${avgWellness ? `Sleep: ${avgWellness.sleep}/10 | Energy: ${avgWellness.energy}/10 | Mood: ${avgWellness.mood}/10 | Recovery: ${avgWellness.recovery}/10 | Focus: ${avgWellness.focus}/10` : 'No wellness data logged yet'}
**User's Specific Concerns:** ${concerns || 'None specified'}
Please provide:
1. **Personalized Assessment** - A brief analysis of their current situation
2. **Research-Backed Suggestions** - Specific peptides that may support their goals
3. **Lifestyle Tips** - Complementary lifestyle factors
4. **Important Considerations** - Safety notes and healthcare provider discussions
Keep the response informative but accessible. Focus on education rather than medical advice. Use markdown formatting.`,
      add_context_from_internet: true
    });

    setInsights(result);
    setLoading(false);
    setStep(4);
  };

  // Non-premium gate
  if (!subLoading && !isPremium) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4" style={{ background: '#0B0F19' }}>
        <div className="max-w-md w-full text-center">
          <Link to={createPageUrl('Home')}
            className="inline-flex items-center gap-2 text-sm mb-8 transition-colors hover:text-white"
            style={{ color: '#A7B0C0' }}>
            <ArrowLeft className="w-4 h-4" /> Back to Dashboard
          </Link>

          <div className="w-20 h-20 rounded-2xl flex items-center justify-center mx-auto mb-6"
            style={{ background: 'linear-gradient(135deg, #F5C16C, #F59E0B)', boxShadow: '0 8px 32px rgba(245,193,108,0.25)' }}>
            <Brain className="w-10 h-10 text-white" />
          </div>

          <h1 className="font-bold text-white mb-2" style={{ fontSize: 28 }}>AI Wellness Assessment</h1>
          <p className="mb-8" style={{ color: '#A7B0C0' }}>
            Get personalized, research-backed peptide insights tailored to your goals and wellness data.
          </p>

          <div className="rounded-2xl p-8 text-left"
            style={{ background: '#121722', border: '1px solid #1E2430' }}>
            <div className="flex items-center gap-3 mb-5">
              <div className="w-10 h-10 rounded-xl flex items-center justify-center"
                style={{ background: 'linear-gradient(135deg, #F5C16C, #F59E0B)' }}>
                <Crown className="w-5 h-5 text-white" />
              </div>
              <div>
                <h2 className="text-white font-bold">Premium Feature</h2>
                <p className="text-sm" style={{ color: '#A7B0C0' }}>$5.99/month · Cancel anytime</p>
              </div>
            </div>
            <ul className="space-y-2 mb-6">
              {[
                'AI-powered personalized wellness assessment',
                'Research-backed peptide recommendations',
                'Advanced analytics & weekly reports',
                'Cycle Schedule peptide reminders',
                'Apple Health, Samsung & Garmin sync',
              ].map((f, i) => (
                <li key={i} className="flex items-center gap-2 text-sm" style={{ color: '#A7B0C0' }}>
                  <Sparkles className="w-3.5 h-3.5 shrink-0" style={{ color: '#F5C16C' }} />
                  {f}
                </li>
              ))}
            </ul>
            <Link to={createPageUrl('Premium')}>
              <button className="w-full h-12 rounded-xl font-semibold text-sm transition-opacity hover:opacity-90 flex items-center justify-center gap-2"
                style={{ background: 'linear-gradient(135deg, #00C2A8, #4DE2C1)', color: '#0B0F19' }}>
                <Crown className="w-5 h-5" />
                Get the edge — Upgrade for $5.99/month
              </button>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen" style={{ background: '#0B0F19' }}>
      <div className="max-w-3xl mx-auto px-4 py-8">
        <Link to={createPageUrl('Home')}
          className="inline-flex items-center gap-2 text-sm mb-6 transition-colors hover:text-white"
          style={{ color: '#A7B0C0' }}>
          <ArrowLeft className="w-4 h-4" /> Back to Dashboard
        </Link>

        <div className="rounded-2xl overflow-hidden fade-in-up"
          style={{ background: '#121722', border: '1px solid #1E2430' }}>

          {/* Hero header */}
          <div className="relative p-8 overflow-hidden"
            style={{ background: 'linear-gradient(135deg, #0F2A24 0%, #0B1F1C 100%)' }}>
            <div className="absolute top-0 right-0 w-48 h-48 rounded-full pointer-events-none"
              style={{ background: 'radial-gradient(circle, rgba(0,194,168,0.15) 0%, transparent 70%)', transform: 'translate(30%,-30%)' }} />
            <div className="relative z-10 flex items-center gap-3 mb-2">
              <Brain className="w-6 h-6" style={{ color: '#00C2A8' }} />
              <h1 className="font-bold text-white" style={{ fontSize: 22 }}>AI Wellness Assessment</h1>
            </div>
            <p style={{ color: '#A7B0C0', fontSize: 15 }}>Get personalized insights based on your goals</p>

            {/* Step indicators */}
            {step < 4 && (
              <div className="flex items-center gap-3 mt-6">
                {STEPS.map((s, i) => (
                  <React.Fragment key={s.num}>
                    <div className="flex items-center gap-2">
                      <div className="w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold transition-all"
                        style={{
                          background: s.num <= step ? '#00C2A8' : 'rgba(255,255,255,0.1)',
                          color: s.num <= step ? '#0B0F19' : '#A7B0C0',
                        }}>
                        {s.num < step ? <Check className="w-3 h-3" /> : s.num}
                      </div>
                      <span className="text-xs font-medium hidden sm:block"
                        style={{ color: s.num <= step ? '#00C2A8' : '#A7B0C0' }}>
                        {s.label}
                      </span>
                    </div>
                    {i < STEPS.length - 1 && (
                      <div className="flex-1 h-px" style={{ background: s.num < step ? '#00C2A8' : '#1E2430' }} />
                    )}
                  </React.Fragment>
                ))}
              </div>
            )}
          </div>

          {/* Content */}
          <div className="p-8">
            {/* Step 1 — Goals */}
            {step === 1 && (
              <div className="space-y-6 fade-in">
                <div>
                  <h2 className="font-bold text-white mb-1" style={{ fontSize: 20 }}>What are your primary goals?</h2>
                  <p style={{ color: '#A7B0C0', fontSize: 14 }}>Select all that apply</p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {goalOptions.map(goal => {
                    const isSelected = selectedGoals.includes(goal.id);
                    return (
                      <button
                        key={goal.id}
                        onClick={() => toggleGoal(goal.id)}
                        className="p-4 rounded-xl text-left transition-all"
                        style={{
                          background: isSelected ? 'rgba(0,194,168,0.08)' : '#0B0F19',
                          border: `2px solid ${isSelected ? '#00C2A8' : '#1E2430'}`,
                        }}
                      >
                        <div className="flex items-center gap-3">
                          <span className="text-2xl">{goal.icon}</span>
                          <div>
                            <p className="font-semibold text-white text-sm">{goal.label}</p>
                            <p className="text-xs mt-0.5" style={{ color: '#A7B0C0' }}>{goal.description}</p>
                          </div>
                          {isSelected && (
                            <div className="ml-auto w-5 h-5 rounded-full flex items-center justify-center"
                              style={{ background: '#00C2A8' }}>
                              <Check className="w-3 h-3 text-white" />
                            </div>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>

                <button
                  onClick={() => setStep(2)}
                  disabled={selectedGoals.length === 0}
                  className="w-full h-12 rounded-xl font-semibold text-sm transition-opacity hover:opacity-90 disabled:opacity-40 flex items-center justify-center gap-2"
                  style={{ background: 'linear-gradient(135deg, #00C2A8, #4DE2C1)', color: '#0B0F19' }}
                >
                  Continue <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}

            {/* Step 2 — Experience */}
            {step === 2 && (
              <div className="space-y-6 fade-in">
                <div>
                  <h2 className="font-bold text-white mb-1" style={{ fontSize: 20 }}>What's your experience level?</h2>
                  <p style={{ color: '#A7B0C0', fontSize: 14 }}>This helps us tailor recommendations</p>
                </div>

                <div className="space-y-3">
                  {experienceLevels.map(level => (
                    <button
                      key={level.id}
                      onClick={() => setExperience(level.id)}
                      className="w-full p-4 rounded-xl text-left transition-all"
                      style={{
                        background: experience === level.id ? 'rgba(0,194,168,0.08)' : '#0B0F19',
                        border: `2px solid ${experience === level.id ? '#00C2A8' : '#1E2430'}`,
                      }}
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="font-semibold text-white text-sm">{level.label}</p>
                          <p className="text-xs mt-0.5" style={{ color: '#A7B0C0' }}>{level.description}</p>
                        </div>
                        {experience === level.id && (
                          <div className="w-5 h-5 rounded-full flex items-center justify-center"
                            style={{ background: '#00C2A8' }}>
                            <Check className="w-3 h-3 text-white" />
                          </div>
                        )}
                      </div>
                    </button>
                  ))}
                </div>

                <div className="flex gap-3">
                  <button
                    onClick={() => setStep(1)}
                    className="h-12 px-6 rounded-xl font-semibold text-sm transition-colors"
                    style={{ background: '#0B0F19', border: '1px solid #1E2430', color: '#A7B0C0' }}
                  >
                    Back
                  </button>
                  <button
                    onClick={() => setStep(3)}
                    disabled={!experience}
                    className="flex-1 h-12 rounded-xl font-semibold text-sm transition-opacity hover:opacity-90 disabled:opacity-40 flex items-center justify-center gap-2"
                    style={{ background: 'linear-gradient(135deg, #00C2A8, #4DE2C1)', color: '#0B0F19' }}
                  >
                    Continue <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}

            {/* Step 3 — Concerns */}
            {step === 3 && (
              <div className="space-y-6 fade-in">
                <div>
                  <h2 className="font-bold text-white mb-1" style={{ fontSize: 20 }}>Any specific concerns?</h2>
                  <p style={{ color: '#A7B0C0', fontSize: 14 }}>Optional — share anything you'd like addressed</p>
                </div>

                <textarea
                  value={concerns}
                  onChange={(e) => setConcerns(e.target.value)}
                  className="w-full h-32 p-4 rounded-xl text-sm resize-none outline-none transition-all"
                  style={{
                    background: '#0B0F19',
                    border: '1px solid #1E2430',
                    color: '#FFFFFF',
                  }}
                  placeholder="e.g., I've been struggling with poor sleep quality and slow recovery..."
                  onFocus={e => { e.target.style.borderColor = '#00C2A8'; e.target.style.boxShadow = '0 0 0 2px rgba(0,194,168,0.15)'; }}
                  onBlur={e  => { e.target.style.borderColor = '#1E2430'; e.target.style.boxShadow = 'none'; }}
                />

                <div className="flex gap-3">
                  <button
                    onClick={() => setStep(2)}
                    className="h-12 px-6 rounded-xl font-semibold text-sm transition-colors"
                    style={{ background: '#0B0F19', border: '1px solid #1E2430', color: '#A7B0C0' }}
                  >
                    Back
                  </button>
                  <button
                    onClick={generateInsights}
                    disabled={loading}
                    className="flex-1 h-12 rounded-xl font-semibold text-sm transition-opacity hover:opacity-90 disabled:opacity-60 flex items-center justify-center gap-2"
                    style={{ background: 'linear-gradient(135deg, #00C2A8, #4DE2C1)', color: '#0B0F19' }}
                  >
                    {loading ? (
                      <><Loader2 className="w-4 h-4 animate-spin" /> Analyzing...</>
                    ) : (
                      <><Sparkles className="w-4 h-4" /> Get My Insights</>
                    )}
                  </button>
                </div>
              </div>
            )}

            {/* Step 4 — Results */}
            {step === 4 && insights && (
              <div className="space-y-6 fade-in">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-5 h-5" style={{ color: '#00C2A8' }} />
                  <span className="font-semibold text-white">Your Personalized Assessment</span>
                </div>

                <div className="prose prose-invert prose-sm max-w-none" style={{ color: '#A7B0C0' }}>
                  <ReactMarkdown>{insights}</ReactMarkdown>
                </div>

                <div className="p-5 rounded-xl"
                  style={{ background: 'rgba(245,193,108,0.08)', border: '1px solid rgba(245,193,108,0.2)' }}>
                  <p className="text-sm" style={{ color: '#A7B0C0' }}>
                    <strong className="text-white">Disclaimer:</strong> This information is for educational purposes only and is not medical advice.
                    Always consult with a healthcare provider before starting any new supplement or peptide protocol.
                  </p>
                </div>

                <div className="pt-4" style={{ borderTop: '1px solid #1E2430' }}>
                  <button
                    onClick={() => { setStep(1); setSelectedGoals([]); setExperience(''); setConcerns(''); setInsights(null); }}
                    className="h-10 px-5 rounded-xl text-sm font-medium transition-colors"
                    style={{ background: '#0B0F19', border: '1px solid #1E2430', color: '#A7B0C0' }}
                  >
                    Start New Assessment
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}