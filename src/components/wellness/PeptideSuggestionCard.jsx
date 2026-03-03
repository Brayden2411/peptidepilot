import React from 'react';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { Pill, Lock } from 'lucide-react';

const SUGGESTIONS = {
  sleep: {
    label: 'Sleep',
    peptides: ['Ipamorelin', 'DSIP'],
    explanation: 'These peptides support natural GH release and deeper sleep cycles — helpful on low-sleep nights.',
    filter: 'sleep',
  },
  recovery: {
    label: 'Recovery',
    peptides: ['BPC-157', 'TB-500'],
    explanation: 'Known for tissue repair and reducing inflammation — great support when recovery is lagging.',
    filter: 'recovery',
  },
  energy: {
    label: 'Energy',
    peptides: ['Tesamorelin', 'CJC-1295'],
    explanation: 'Support metabolism and GH optimization — often linked to improved daily energy levels.',
    filter: 'performance',
  },
  mood: {
    label: 'Mood',
    peptides: ['Selank', 'Semax'],
    explanation: 'Associated with reduced stress response and mental clarity — may help lift mood naturally.',
    filter: 'cognition',
  },
  metabolism: {
    label: 'Metabolism',
    peptides: ['Tesamorelin', 'AOD-9604'],
    explanation: 'These peptides are associated with body composition and metabolic support.',
    filter: 'metabolism',
  },
};

function SuggestionItem({ category, isPremium }) {
  const s = SUGGESTIONS[category];
  if (!s) return null;

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
      <div className="flex items-start justify-between gap-3 mb-2">
        <div>
          <p className="text-xs text-slate-500 font-semibold uppercase tracking-wider mb-1">{s.label} is low</p>
          <div className="flex items-center gap-1.5 flex-wrap">
            {s.peptides.map(p => (
              <span key={p} className="text-sm font-semibold text-teal-400">{p}</span>
            ))}
            <Pill className="w-3.5 h-3.5 text-teal-400" />
          </div>
        </div>
      </div>
      <p className="text-sm text-slate-400 mb-3 leading-relaxed">{s.explanation}</p>
      <Link
        to={`${createPageUrl('PeptideLibrary')}?category=${s.filter}`}
        className="inline-flex items-center gap-1.5 bg-teal-500 hover:bg-teal-400 text-slate-950 font-semibold text-sm rounded-lg px-4 py-2 transition-colors"
      >
        Explore Peptides →
      </Link>
    </div>
  );
}

export default function PeptideSuggestionCard({ todayLog, isPremium }) {
  if (!todayLog) return null;

  const lowCategories = [];
  if ((todayLog.sleep_quality || 0) > 0 && todayLog.sleep_quality < 6) lowCategories.push('sleep');
  if ((todayLog.recovery || 0) > 0 && todayLog.recovery < 6) lowCategories.push('recovery');
  if ((todayLog.energy_level || 0) > 0 && todayLog.energy_level < 6) lowCategories.push('energy');
  if ((todayLog.mood || 0) > 0 && todayLog.mood < 6) lowCategories.push('mood');
  if ((todayLog.metabolism || 0) > 0 && todayLog.metabolism < 6) lowCategories.push('metabolism');

  if (lowCategories.length === 0) return null;

  const visible = lowCategories.slice(0, 2);

  return (
    <div>
      <p className="text-sm font-semibold text-slate-300 mb-3">Peptide Suggestions for You</p>

      {isPremium ? (
        <div className="space-y-3">
          {visible.map(cat => (
            <SuggestionItem key={cat} category={cat} isPremium />
          ))}
        </div>
      ) : (
        <div className="relative bg-slate-900 border border-slate-800 rounded-xl shadow-[0_0_12px_rgba(45,212,191,0.35)] overflow-hidden">
          <div className="space-y-3 p-4 blur-sm select-none pointer-events-none opacity-40">
            {visible.map(cat => (
              <SuggestionItem key={cat} category={cat} isPremium={false} />
            ))}
          </div>
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-slate-950/75 backdrop-blur-sm p-6 text-center">
            <div className="w-10 h-10 rounded-xl bg-slate-800 border border-slate-700 flex items-center justify-center shadow-[0_0_12px_rgba(45,212,191,0.35)]">
              <Lock className="w-5 h-5 text-teal-400" />
            </div>
            <p className="text-slate-200 font-semibold text-sm">Peptide Suggestions</p>
            <p className="text-slate-400 text-xs">Unlock AI-powered suggestions based on your wellness data</p>
            <Link to={createPageUrl('Premium')}>
              <button className="bg-teal-500 text-slate-950 rounded-xl px-4 py-2.5 font-semibold text-sm shadow-[0_0_12px_rgba(45,212,191,0.35)] hover:bg-teal-400 transition-colors">
                Unlock with Pro
              </button>
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}