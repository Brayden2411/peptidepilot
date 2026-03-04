import React from 'react';
import { Calendar, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { createPageUrl } from '@/utils';

/**
 * Shown after manually logging a peptide when:
 * - No active cycle exists for that peptide
 * - It's the first time logging this peptide, OR user had a cycle but deleted it
 *
 * Props:
 *  peptide_name, dosage, unit, time — pre-fill data for cycle builder
 *  onDismiss — callback to hide the card
 */
export default function CycleSuggestionCard({ peptide_name, dosage, unit, time, onDismiss }) {
  const navigate = useNavigate();

  const handleCreateCycle = () => {
    // Navigate to Schedule page with prefill params
    const params = new URLSearchParams({
      prefill_peptide: peptide_name,
      prefill_dosage: dosage,
      prefill_unit: unit,
      prefill_time: time || '',
      open_builder: '1',
    });
    navigate(`${createPageUrl('Schedule')}?${params.toString()}`);
  };

  return (
    <div className="bg-slate-900 border border-teal-500 rounded-xl p-4 shadow-[0_0_12px_rgba(45,212,191,0.35)] mt-4 relative">
      <button
        onClick={onDismiss}
        className="absolute top-3 right-3 p-1 rounded-lg text-slate-500 hover:text-slate-300 hover:bg-slate-800 transition"
        aria-label="Dismiss"
      >
        <X className="w-4 h-4" />
      </button>

      <div className="flex items-center gap-3 mb-2 pr-6">
        <div className="w-9 h-9 rounded-lg bg-teal-500/10 border border-teal-500/20 flex items-center justify-center shrink-0">
          <Calendar className="w-4 h-4 text-teal-400" />
        </div>
        <div>
          <p className="text-slate-200 font-semibold text-sm">Build a Cycle from This Peptide</p>
          <p className="text-slate-400 text-xs mt-0.5">Automate reminders and scheduling for better consistency.</p>
        </div>
      </div>

      <button
        onClick={handleCreateCycle}
        className="bg-teal-500 text-slate-950 rounded-xl px-4 py-3 font-semibold w-full text-center mt-3 text-sm shadow-[0_0_12px_rgba(45,212,191,0.35)] hover:bg-teal-400 transition-colors"
      >
        Create Cycle
      </button>
    </div>
  );
}