/**
 * ScheduledQuickLog — shown on the Log Peptide page (Premium only).
 * Displays Quick Log cards for:
 *  1. Active peptide cycles
 *  2. Scheduled blend logs (blend_id present on PeptideLog or PeptideCycle)
 */
import React, { useState } from 'react';
import { format } from 'date-fns';
import { Zap, Check, Calendar, Crown, Layers } from 'lucide-react';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { cn } from '@/lib/utils';
import { logDoseUnified } from '@/components/core/logDoseUnified';
import { base44 } from '@/api/base44Client';
import { useQuery } from '@tanstack/react-query';

export default function ScheduledQuickLog({ isPremium, activeCycles, userGoals }) {
  const [loggedIds, setLoggedIds] = useState({});

  // Fetch saved blends so we can resolve blend_id -> peptides
  const { data: blends = [] } = useQuery({
    queryKey: ['blendLibrary'],
    queryFn: () => base44.entities.Blend.list('name', 200),
    staleTime: 60_000,
    enabled: isPremium,
  });

  // Active single-peptide cycles
  const readyCycles = (activeCycles || []).filter(c => c.status === 'active' && !c.blend_id);

  // Active blend cycles (cycle has a blend_id field)
  const blendCycles = (activeCycles || []).filter(c => c.status === 'active' && !!c.blend_id);

  if (!isPremium) {
    return (
      <div className="mt-4 bg-slate-900 border border-slate-800 rounded-xl p-4 shadow-[0_0_12px_rgba(45,212,191,0.35)]">
        <div className="flex items-center gap-2 mb-2">
          <Zap className="w-4 h-4 text-teal-400" />
          <span className="font-semibold text-slate-200 text-sm">Quick Log from Schedule</span>
          <span className="bg-teal-500 text-slate-950 px-2 py-0.5 rounded-md text-xs font-semibold">PRO</span>
        </div>
        <p className="text-slate-400 text-xs mb-3">Log your scheduled doses instantly — no forms, no fuss.</p>
        <Link to={createPageUrl('Premium')}>
          <button className="flex items-center gap-2 bg-teal-500 text-slate-950 rounded-xl px-4 py-2.5 font-semibold text-sm shadow-[0_0_12px_rgba(45,212,191,0.35)] hover:bg-teal-400 transition-colors w-full justify-center">
            <Crown className="w-4 h-4" /> Unlock with Pro
          </button>
        </Link>
      </div>
    );
  }

  if (readyCycles.length === 0 && blendCycles.length === 0) return null;

  const handleQuickLog = async (cycle) => {
    if (loggedIds[cycle.id]) return;
    const today = format(new Date(), 'yyyy-MM-dd');
    const now = format(new Date(), 'HH:mm');
    await logDoseUnified({
      peptide_name: cycle.peptide_name,
      dosage: cycle.dosage,
      unit: cycle.unit || 'mcg',
      date: today,
      time: cycle.time || now,
      notes: '',
      source: 'cycleSchedule',
      cycle_id: cycle.id,
      activeCycles: [cycle],
      userGoals: userGoals || [],
    });
    setLoggedIds(prev => ({ ...prev, [cycle.id]: true }));
  };

  const handleBlendQuickLog = async (cycle) => {
    if (loggedIds[cycle.id]) return;
    const blend = blends.find(b => b.id === cycle.blend_id);
    if (!blend) return;
    const today = format(new Date(), 'yyyy-MM-dd');
    const now = format(new Date(), 'HH:mm');

    // Log each peptide in the blend individually (so analytics counts each one)
    for (const peptide_name of (blend.peptides || [])) {
      await logDoseUnified({
        peptide_name,
        dosage: cycle.dosage,
        unit: cycle.unit || 'mcg',
        date: today,
        time: cycle.time || now,
        notes: '',
        source: 'blend',
        cycle_id: cycle.id,
        activeCycles: [cycle],
        userGoals: userGoals || [],
      });
    }

    // Create BlendLog
    await base44.entities.BlendLog.create({
      blend_id: blend.id,
      blend_name: blend.name,
      peptides: blend.peptides,
      dosage: cycle.dosage,
      unit: cycle.unit || 'mcg',
      date: today,
      time: cycle.time || now,
      source: 'blendSchedule',
      cycle_id: cycle.id,
      status: 'logged',
    });

    // Bump use_count
    await base44.entities.Blend.update(blend.id, {
      use_count: (blend.use_count || 0) + 1,
    });

    setLoggedIds(prev => ({ ...prev, [cycle.id]: true }));
  };

  return (
    <div className="mt-4">
      <div className="flex items-center gap-2 mb-3">
        <Zap className="w-4 h-4 text-teal-400" />
        <span className="font-semibold text-slate-200 text-sm">Quick Log from Schedule</span>
      </div>
      <div className="space-y-3">
        {/* Single peptide cycles */}
        {readyCycles.map(cycle => {
          const isLogged = !!loggedIds[cycle.id];
          return (
            <div key={cycle.id} className="bg-slate-900 border border-teal-500 rounded-xl p-4 shadow-[0_0_12px_rgba(45,212,191,0.35)]">
              <div className="flex items-start justify-between mb-1">
                <p className="text-teal-400 font-semibold text-sm">{cycle.peptide_name}</p>
                <div className="flex items-center gap-1 text-xs text-slate-400">
                  <Calendar className="w-3 h-3" />
                  {cycle.time || 'Anytime'}
                </div>
              </div>
              <p className="text-slate-400 text-sm mb-3">
                {cycle.dosage} {cycle.unit || 'mcg'}
                {cycle.cycle_name ? <span className="text-slate-500"> · {cycle.cycle_name}</span> : null}
              </p>
              <button
                onClick={() => handleQuickLog(cycle)}
                disabled={isLogged}
                className={cn(
                  "bg-teal-500 text-slate-950 rounded-xl px-4 py-3 font-semibold w-full text-center transition-all",
                  isLogged
                    ? "bg-teal-500/30 text-teal-300 cursor-default"
                    : "hover:bg-teal-400 shadow-[0_0_12px_rgba(45,212,191,0.35)]"
                )}
              >
                {isLogged
                  ? <span className="flex items-center justify-center gap-2"><Check className="w-4 h-4" /> Logged!</span>
                  : <span className="flex items-center justify-center gap-2"><Zap className="w-4 h-4" /> Quick Log</span>
                }
              </button>
            </div>
          );
        })}

        {/* Blend cycles */}
        {blendCycles.map(cycle => {
          const blend = blends.find(b => b.id === cycle.blend_id);
          const isLogged = !!loggedIds[cycle.id];
          return (
            <div key={cycle.id} className="bg-slate-900 border border-teal-500 rounded-xl p-4 shadow-[0_0_12px_rgba(45,212,191,0.35)]">
              <div className="flex items-start justify-between mb-1">
                <div className="flex items-center gap-2">
                  <Layers className="w-3.5 h-3.5 text-teal-400" />
                  <p className="text-teal-400 font-semibold text-sm">{blend?.name || cycle.cycle_name || 'Blend'}</p>
                </div>
                <div className="flex items-center gap-1 text-xs text-slate-400">
                  <Calendar className="w-3 h-3" />
                  {cycle.time || 'Anytime'}
                </div>
              </div>
              {blend?.peptides && (
                <p className="text-xs text-slate-500 mb-1">{blend.peptides.join(' • ')}</p>
              )}
              <p className="text-slate-400 text-sm mb-3">
                {cycle.dosage} {cycle.unit || 'mcg'}
              </p>
              <button
                onClick={() => handleBlendQuickLog(cycle)}
                disabled={isLogged || !blend}
                className={cn(
                  "bg-teal-500 text-slate-950 rounded-xl px-4 py-3 font-semibold w-full text-center transition-all",
                  isLogged
                    ? "bg-teal-500/30 text-teal-300 cursor-default"
                    : "hover:bg-teal-400 shadow-[0_0_12px_rgba(45,212,191,0.35)]"
                )}
              >
                {isLogged
                  ? <span className="flex items-center justify-center gap-2"><Check className="w-4 h-4" /> Blend Logged!</span>
                  : <span className="flex items-center justify-center gap-2"><Zap className="w-4 h-4" /> Quick Log Blend</span>
                }
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}