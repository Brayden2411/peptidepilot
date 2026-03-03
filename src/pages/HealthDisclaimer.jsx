import React from 'react';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { ArrowLeft, AlertTriangle } from 'lucide-react';

export default function HealthDisclaimer() {
  return (
    <div className="min-h-screen bg-slate-950">
      <div className="max-w-3xl mx-auto px-4 py-8">
        <Link to={createPageUrl('Home')} className="inline-flex items-center gap-2 text-slate-500 hover:text-slate-200 mb-6 text-sm">
          <ArrowLeft className="w-4 h-4" />
          Back
        </Link>

        <div className="flex items-center gap-3 mb-8">
          <div className="p-2 bg-amber-500/10 rounded-lg">
            <AlertTriangle className="w-5 h-5 text-amber-400" />
          </div>
          <div>
            <h1 className="text-2xl font-semibold text-slate-200">Health & Wellness Disclaimer</h1>
            <p className="text-slate-500 text-sm">Last updated: March 2026</p>
          </div>
        </div>

        <div className="bg-slate-900 border border-amber-500/30 rounded-xl p-5 mb-8">
          <p className="text-amber-300 font-medium text-base leading-relaxed">
            This platform provides educational and behavioral wellness insights only. It does not provide medical advice, diagnosis, or treatment. Consult a licensed healthcare professional before making health decisions.
          </p>
        </div>

        <div className="prose prose-invert prose-sm max-w-none space-y-6 text-slate-400 [&_h2]:text-slate-200 [&_h2]:text-lg [&_h2]:font-semibold [&_h2]:mt-8 [&_h2]:mb-3 [&_strong]:text-slate-300">

          <h2>Not Medical Advice</h2>
          <p>PeptideTrack is a personal wellness tracking and education platform. <strong>Nothing on this platform constitutes medical advice, diagnosis, or treatment.</strong> All content — including AI-generated insights, wellness scores, peptide information, cycle recommendations, and analytics — is provided for informational and educational purposes only.</p>

          <h2>Consult a Healthcare Professional</h2>
          <p>Before making any decision regarding your health, including starting, modifying, or discontinuing any peptide or supplement protocol, you should consult a licensed healthcare professional who is familiar with your personal health history, medical conditions, and current medications.</p>
          <p>This is especially important if you have or suspect you have any medical condition, are pregnant or nursing, are under the age of 18, or are taking prescription medications.</p>

          <h2>AI-Generated Content</h2>
          <p>PeptideTrack uses AI to generate personalized wellness assessments and insights. <strong>AI-generated content is not a substitute for professional medical evaluation.</strong> It is based on patterns in your self-reported data and publicly available research, and may be incomplete, inaccurate, or not applicable to your individual circumstances.</p>

          <h2>Peptide Information</h2>
          <p>Peptides are a diverse class of compounds. Research on many peptides is ongoing, limited, or based primarily on animal studies. Information presented on this platform reflects currently available educational resources and does not constitute endorsement, approval, or recommendation of any specific compound, dosage, or use.</p>
          <p>The legal status of peptides varies significantly by country and jurisdiction. <strong>You are solely responsible for complying with all applicable laws and regulations in your area.</strong></p>

          <h2>Individual Results Vary</h2>
          <p>Wellness outcomes are highly individual and depend on many factors including genetics, lifestyle, diet, stress, sleep, and more. PeptideTrack makes no guarantees or representations about any specific health outcomes or results from using the platform or its recommendations.</p>

          <h2>Emergency Situations</h2>
          <p>If you are experiencing a medical emergency, <strong>call 911 or your local emergency services immediately.</strong> Do not rely on this platform for emergency health guidance.</p>

          <h2>User Responsibility</h2>
          <p>By using PeptideTrack, you acknowledge that you are using the platform at your own risk and take full responsibility for any health decisions made based on information provided by the platform. PeptideTrack, its operators, and affiliates accept no liability for adverse health outcomes.</p>

        </div>

        <div className="mt-8 flex flex-wrap gap-3">
          <Link to={createPageUrl('TermsOfService')} className="text-sm text-slate-400 hover:text-teal-400 transition-colors">Terms of Service</Link>
          <span className="text-slate-600">·</span>
          <Link to={createPageUrl('PrivacyPolicy')} className="text-sm text-slate-400 hover:text-teal-400 transition-colors">Privacy Policy</Link>
        </div>
      </div>
    </div>
  );
}