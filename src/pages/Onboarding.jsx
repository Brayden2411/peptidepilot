import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { ChevronRight, ChevronLeft, Sparkles, ScrollText, ExternalLink } from 'lucide-react';
import { cn } from '@/lib/utils';

const experienceLevels = [
  {
    id: 'beginner',
    label: 'Beginner',
    emoji: '🌱',
    description: 'New to peptides — just getting started',
  },
  {
    id: 'intermediate',
    label: 'Intermediate',
    emoji: '⚗️',
    description: 'Some experience, familiar with a few peptides',
  },
  {
    id: 'advanced',
    label: 'Advanced',
    emoji: '🔬',
    description: 'Experienced with multiple protocols & cycles',
  },
];

const TERMS_SNIPPET = `PEPTIDEPILOT TERMS & CONDITIONS (SUMMARY)

Last updated: April 1, 2026

1. EDUCATIONAL PURPOSE ONLY
PeptidePilot is an informational and tracking platform. All content, AI-generated suggestions, and data displayed are for educational and personal tracking purposes only. Nothing on this platform constitutes medical advice, diagnosis, or treatment.

2. NOT A MEDICAL SERVICE
PeptidePilot is not a licensed medical provider. Always consult a qualified healthcare professional before starting, changing, or stopping any supplement, peptide, or health protocol.

3. AI CONTENT DISCLAIMER
AI-generated assessments and recommendations are based on general patterns and user-provided data. They are not personalized medical guidance. Results may vary and accuracy is not guaranteed.

4. USER RESPONSIBILITY
You are solely responsible for how you use information provided by PeptidePilot. The company is not liable for any health outcomes, adverse effects, or decisions made based on platform content.

5. SUBSCRIPTION & BILLING
Premium subscriptions are billed monthly or annually via Stripe. Cancellations take effect at the end of the billing period. No refunds are issued for partial periods.

6. PRIVACY & DATA
We collect account information, wellness logs, and usage data to power the platform. We do not sell your personal data. See our full Privacy Policy for details.

7. PROHIBITED CONDUCT
You may not use PeptidePilot to provide medical advice to others, distribute content, reverse-engineer the platform, or violate any applicable laws.

8. CHANGES TO TERMS
We may update these Terms at any time. Continued use of the platform after changes constitutes acceptance of the new Terms.

By checking the box below, you confirm you have read, understood, and agree to be bound by these Terms & Conditions and our Privacy Policy.`;

export default function Onboarding({ onComplete }) {
  const [step, setStep] = useState(1);
  const [firstName, setFirstName] = useState('');
  const [firstNameError, setFirstNameError] = useState('');
  const [experienceLevel, setExperienceLevel] = useState('');
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [saving, setSaving] = useState(false);

  const totalSteps = 3;

  const validateFirstName = (value) => {
    if (!value || value.trim().length < 2) return 'First name must be at least 2 characters.';
    if (!/^[a-zA-Z\s'-]+$/.test(value.trim())) return 'First name can only contain letters.';
    return '';
  };

  const handleStep1Continue = () => {
    const error = validateFirstName(firstName);
    if (error) { setFirstNameError(error); return; }
    setFirstNameError('');
    setStep(2);
  };

  const handleFinish = async () => {
    if (!acceptedTerms) return;
    setSaving(true);
    await base44.auth.updateMe({
      firstName: firstName.trim(),
      experienceLevel,
      onboarding_completed: true,
      acceptedTerms: true,
    });
    setSaving(false);
    onComplete?.();
  };

  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center px-4">
      <div className="w-full max-w-md">

        {/* Logo */}
        <div className="flex justify-center mb-8">
          <img
            src="https://media.base44.com/images/public/69953fda96e0a3dc9b22d9a0/3eada1df1_copilot_image_17726519604811.jpeg"
            alt="PeptidePilot"
            className="w-16 h-16 rounded-2xl object-cover"
          />
        </div>

        {/* Progress dots */}
        <div className="flex justify-center gap-2 mb-8">
          {Array.from({ length: totalSteps }, (_, i) => i + 1).map(s => (
            <div
              key={s}
              className={cn(
                'h-1.5 rounded-full transition-all duration-300',
                s === step ? 'w-8 bg-teal-400' : s < step ? 'w-4 bg-teal-600' : 'w-4 bg-slate-700'
              )}
            />
          ))}
        </div>

        <AnimatePresence mode="wait">

          {/* Step 1: First Name */}
          {step === 1 && (
            <motion.div
              key="step1"
              initial={{ opacity: 0, x: 30 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -30 }}
              transition={{ duration: 0.25 }}
              className="bg-slate-900 border border-slate-800 rounded-3xl p-8 shadow-xl"
            >
              <h1 className="text-2xl font-bold text-white mb-1">Welcome to PeptidePilot</h1>
              <p className="text-slate-400 text-sm mb-8">Let's personalize your experience. What should we call you?</p>

              <div className="space-y-2 mb-6">
                <label className="text-sm font-medium text-slate-300">First Name</label>
                <input
                  type="text"
                  value={firstName}
                  onChange={e => { setFirstName(e.target.value); setFirstNameError(''); }}
                  onKeyDown={e => e.key === 'Enter' && handleStep1Continue()}
                  placeholder="e.g. Alex"
                  autoFocus
                  className={cn(
                    'w-full px-4 py-3.5 rounded-xl bg-slate-800 border text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-teal-500 transition-all text-base',
                    firstNameError ? 'border-red-500' : 'border-slate-700'
                  )}
                />
                {firstNameError && (
                  <p className="text-xs text-red-400">{firstNameError}</p>
                )}
              </div>

              <Button
                onClick={handleStep1Continue}
                className="w-full h-12 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-semibold text-base"
              >
                Continue <ChevronRight className="ml-1 w-4 h-4" />
              </Button>
            </motion.div>
          )}

          {/* Step 2: Experience Level */}
          {step === 2 && (
            <motion.div
              key="step2"
              initial={{ opacity: 0, x: 30 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -30 }}
              transition={{ duration: 0.25 }}
              className="bg-slate-900 border border-slate-800 rounded-3xl p-8 shadow-xl"
            >
              <h1 className="text-2xl font-bold text-white mb-1">Hey, {firstName}! 👋</h1>
              <p className="text-slate-400 text-sm mb-8">What is your experience with peptides?</p>

              <div className="space-y-3 mb-8">
                {experienceLevels.map(level => (
                  <button
                    key={level.id}
                    onClick={() => setExperienceLevel(level.id)}
                    className={cn(
                      'w-full p-4 rounded-xl border text-left transition-all flex items-center gap-4',
                      experienceLevel === level.id
                        ? 'border-teal-500 bg-teal-500/10'
                        : 'border-slate-700 bg-slate-800 hover:border-slate-600'
                    )}
                  >
                    <span className="text-2xl">{level.emoji}</span>
                    <div>
                      <p className={cn('font-semibold text-sm', experienceLevel === level.id ? 'text-teal-300' : 'text-white')}>
                        {level.label}
                      </p>
                      <p className="text-xs text-slate-400">{level.description}</p>
                    </div>
                    {experienceLevel === level.id && (
                      <div className="ml-auto w-4 h-4 rounded-full bg-teal-500 flex items-center justify-center">
                        <div className="w-2 h-2 rounded-full bg-white" />
                      </div>
                    )}
                  </button>
                ))}
              </div>

              <div className="flex gap-3">
                <Button
                  variant="ghost"
                  onClick={() => setStep(1)}
                  className="h-12 px-5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800"
                >
                  <ChevronLeft className="w-4 h-4 mr-1" /> Back
                </Button>
                <Button
                  onClick={() => setStep(3)}
                  disabled={!experienceLevel}
                  className="flex-1 h-12 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-semibold text-base disabled:opacity-50"
                >
                  Continue <ChevronRight className="ml-1 w-4 h-4" />
                </Button>
              </div>
            </motion.div>
          )}

          {/* Step 3: Terms & Conditions */}
          {step === 3 && (
            <motion.div
              key="step3"
              initial={{ opacity: 0, x: 30 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -30 }}
              transition={{ duration: 0.25 }}
              className="bg-slate-900 border border-slate-800 rounded-3xl p-8 shadow-xl"
            >
              <div className="flex items-center gap-3 mb-1">
                <ScrollText className="w-5 h-5 text-teal-400 shrink-0" />
                <h1 className="text-2xl font-bold text-white">Review & Accept</h1>
              </div>
              <p className="text-slate-400 text-sm mb-5">Please review our Terms & Conditions and Privacy Policy before continuing.</p>

              {/* Scrollable terms preview */}
              <div className="bg-slate-800/60 border border-slate-700 rounded-2xl p-4 h-52 overflow-y-auto mb-4 scrollbar-thin scrollbar-thumb-slate-600">
                <pre className="text-xs text-slate-300 whitespace-pre-wrap font-sans leading-relaxed">
                  {TERMS_SNIPPET}
                </pre>
              </div>

              {/* Links */}
              <div className="flex flex-wrap gap-3 mb-5">
                <a
                  href="/TermsOfService"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs text-teal-400 hover:text-teal-300 font-medium transition-colors"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  Full Terms & Conditions
                </a>
                <a
                  href="/PrivacyPolicy"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs text-teal-400 hover:text-teal-300 font-medium transition-colors"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  Privacy Policy
                </a>
              </div>

              {/* Checkbox */}
              <label className={cn(
                'flex items-start gap-3 p-4 rounded-xl border cursor-pointer transition-all mb-6',
                acceptedTerms ? 'border-teal-500 bg-teal-500/10' : 'border-slate-700 bg-slate-800 hover:border-slate-600'
              )}>
                <div className="mt-0.5 shrink-0">
                  <input
                    type="checkbox"
                    checked={acceptedTerms}
                    onChange={e => setAcceptedTerms(e.target.checked)}
                    className="sr-only"
                  />
                  <div className={cn(
                    'w-5 h-5 rounded flex items-center justify-center border-2 transition-all',
                    acceptedTerms ? 'bg-teal-500 border-teal-500' : 'border-slate-500 bg-transparent'
                  )}>
                    {acceptedTerms && (
                      <svg className="w-3 h-3 text-slate-950" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                      </svg>
                    )}
                  </div>
                </div>
                <p className="text-sm text-slate-300 leading-relaxed">
                  I have read and agree to the{' '}
                  <a
                    href="/TermsOfService"
                    target="_blank"
                    rel="noreferrer"
                    onClick={e => e.stopPropagation()}
                    className="text-teal-400 underline hover:text-teal-300"
                  >
                    Terms & Conditions
                  </a>
                  {' '}and{' '}
                  <a
                    href="/PrivacyPolicy"
                    target="_blank"
                    rel="noreferrer"
                    onClick={e => e.stopPropagation()}
                    className="text-teal-400 underline hover:text-teal-300"
                  >
                    Privacy Policy
                  </a>.
                </p>
              </label>

              <div className="flex gap-3">
                <Button
                  variant="ghost"
                  onClick={() => setStep(2)}
                  className="h-12 px-5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800"
                >
                  <ChevronLeft className="w-4 h-4 mr-1" /> Back
                </Button>
                <Button
                  onClick={handleFinish}
                  disabled={!acceptedTerms || saving}
                  className="flex-1 h-12 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-semibold text-base disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {saving ? 'Saving...' : (
                    <><Sparkles className="w-4 h-4 mr-2" />Get Started</>
                  )}
                </Button>
              </div>
            </motion.div>
          )}

        </AnimatePresence>
      </div>
    </div>
  );
}