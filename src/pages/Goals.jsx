import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import {
  ArrowLeft, Pill, Pause, Play, Trash2, ChevronDown, ChevronUp,
  Sparkles, RefreshCw, Plus
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { useSubscription } from '@/components/premium/useSubscription';
import { useAppSync } from '@/components/core/useAppSync';
import { toast } from 'sonner';
import { useProtocolCompliance } from '@/components/protocol/useProtocolCompliance';
import ComplianceRing from '@/components/protocol/ComplianceRing';
import ActionList from '@/components/protocol/ActionList';
import WeeklyOptimizationCard from '@/components/protocol/WeeklyOptimizationCard';
import { generateProtocolTemplate, FOCUS_AREAS } from '@/components/protocol/useAutoProtocol';

// ── Single protocol dashboard card ──────────────────────────────────────────
function ProtocolDashboardCard({ protocol, peptideLogs, wellnessLogs, isPremium, onDelete, onToggle, onToggleAction }) {
  const [expanded, setExpanded] = useState(true);
  const compliance = useProtocolCompliance({ protocol, peptideLogs, wellnessLogs });

  return (
    <div className={cn('bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden', protocol.status === 'paused' && 'opacity-60')}>
      {/* Header */}
      <div className="p-5 pb-3">
        <div className="flex items-start justify-between gap-3 mb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-violet-500 to-purple-600 flex items-center justify-center shrink-0">
              <Pill className="w-5 h-5 text-white" />
            </div>
            <div>
              <h3 className="font-semibold text-slate-900">{protocol.name}</h3>
              {protocol.peptide_anchor ? (
                <p className="text-xs text-slate-400 mt-0.5">Anchored to <span className="text-violet-600 font-medium">{protocol.peptide_anchor}</span></p>
              ) : (
                <p className="text-xs text-slate-400 mt-0.5">Focus protocol</p>
              )}
            </div>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <button
              onClick={() => onToggle(protocol)}
              className="p-1.5 rounded-lg text-slate-400 hover:text-amber-500 hover:bg-amber-50 transition-colors"
              title={protocol.status === 'paused' ? 'Resume' : 'Pause'}
            >
              {protocol.status === 'paused' ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
            </button>
            <button
              onClick={() => onDelete(protocol.id)}
              className="p-1.5 rounded-lg text-slate-400 hover:text-red-500 hover:bg-red-50 transition-colors"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Compliance metrics */}
        <div className="flex items-center gap-6">
          <ComplianceRing score={compliance.complianceScore} size={100} strokeWidth={9} label="Today" />
          <div className="grid grid-cols-2 gap-x-6 gap-y-2">
            <div>
              <p className="text-xs text-slate-400">Actions</p>
              <p className="text-sm font-semibold text-slate-900">{compliance.completedCount}/{compliance.totalActions}</p>
            </div>
            <div>
              <p className="text-xs text-slate-400">7d Adherence</p>
              <p className="text-sm font-semibold text-slate-900">{compliance.adherence}%</p>
            </div>
            <div>
              <p className="text-xs text-slate-400">Sleep Avg</p>
              <p className="text-sm font-semibold text-slate-900">{compliance.avgSleep}/10</p>
            </div>
            <div>
              <p className="text-xs text-slate-400">Recovery</p>
              <p className="text-sm font-semibold text-slate-900">{compliance.avgRecovery}/10</p>
            </div>
          </div>
        </div>
      </div>

      {/* Expand/collapse */}
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full flex items-center justify-center gap-1 py-2 text-xs text-slate-400 hover:text-slate-600 border-t border-slate-100 transition-colors"
      >
        {expanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
        {expanded ? 'Hide actions' : `Today's actions (${compliance.completedCount}/${compliance.totalActions} done)`}
      </button>

      {expanded && (
        <div className="px-5 pb-5 border-t border-slate-50 pt-3 space-y-4">
          <ActionList actionResults={compliance.actionResults} />
          <WeeklyOptimizationCard
            isPremium={isPremium}
            weeklyScore={compliance.weeklyScore}
            adherence={compliance.adherence}
            avgSleep={compliance.avgSleep}
            avgRecovery={compliance.avgRecovery}
            avgEnergy={compliance.avgEnergy}
            consistency={compliance.consistency}
          />
        </div>
      )}
    </div>
  );
}

// ── Auto-generate panel ──────────────────────────────────────────────────────
function AutoGeneratePanel({ cycles, onGenerate, isCreating }) {
  const [selectedFocus, setSelectedFocus] = useState('recovery');
  const [selectedCycle, setSelectedCycle] = useState('');

  const activeCycles = cycles.filter(c => c.status === 'active');

  const handleGenerate = () => {
    const cycle = activeCycles.find(c => c.id === selectedCycle) || null;
    const template = generateProtocolTemplate(cycle, selectedFocus);
    onGenerate(template);
  };

  return (
    <div className="bg-gradient-to-br from-violet-50 to-purple-50 border border-violet-100 rounded-2xl p-5 space-y-4">
      <div className="flex items-center gap-2">
        <Sparkles className="w-5 h-5 text-violet-500" />
        <h3 className="font-semibold text-slate-800">Auto-Generate Protocol</h3>
      </div>
      <p className="text-sm text-slate-500">Choose a focus area to generate a protocol template tailored to your logs.</p>

      {/* Focus area */}
      <div>
        <p className="text-xs font-medium text-slate-600 mb-2">Focus Area</p>
        <div className="flex flex-wrap gap-2">
          {FOCUS_AREAS.map(f => (
            <button
              key={f.value}
              onClick={() => setSelectedFocus(f.value)}
              className={cn(
                'px-3 py-1.5 rounded-xl text-sm font-medium border transition-all',
                selectedFocus === f.value
                  ? 'bg-violet-600 text-white border-violet-600 shadow-sm'
                  : 'bg-white text-slate-600 border-slate-200 hover:border-violet-300'
              )}
            >
              {f.emoji} {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Link to cycle (optional) */}
      {activeCycles.length > 0 && (
        <div>
          <p className="text-xs font-medium text-slate-600 mb-2">Link to Cycle (optional)</p>
          <select
            value={selectedCycle}
            onChange={e => setSelectedCycle(e.target.value)}
            className="w-full h-9 rounded-xl border border-slate-200 bg-white text-sm px-3 text-slate-700"
          >
            <option value="">No cycle — focus area only</option>
            {activeCycles.map(c => (
              <option key={c.id} value={c.id}>{c.peptide_name} {c.cycle_name ? `(${c.cycle_name})` : ''}</option>
            ))}
          </select>
        </div>
      )}

      <Button
        onClick={handleGenerate}
        disabled={isCreating}
        className="w-full rounded-xl bg-gradient-to-r from-violet-500 to-purple-600 hover:from-violet-600 hover:to-purple-700 gap-2"
      >
        {isCreating ? (
          <><RefreshCw className="w-4 h-4 animate-spin" /> Generating...</>
        ) : (
          <><Sparkles className="w-4 h-4" /> Generate Protocol</>
        )}
      </Button>
    </div>
  );
}

// ── Main page ────────────────────────────────────────────────────────────────
export default function Goals() {
  const queryClient = useQueryClient();
  const { isPremium } = useSubscription();
  const [showGenerator, setShowGenerator] = useState(false);
  useAppSync();

  const { data: protocols, isLoading } = useQuery({
    queryKey: ['protocols'],
    queryFn: () => base44.entities.Protocol.list('-created_date'),
    initialData: [],
  });

  const { data: cycles } = useQuery({
    queryKey: ['peptideCycles'],
    queryFn: () => base44.entities.PeptideCycle.list('-start_date', 50),
    initialData: [],
    staleTime: 30_000,
  });

  const { data: peptideLogs } = useQuery({
    queryKey: ['peptideLogs'],
    queryFn: () => base44.entities.PeptideLog.list('-date', 200),
    initialData: [],
    staleTime: 30_000,
  });

  const { data: wellnessLogs } = useQuery({
    queryKey: ['wellnessLogs'],
    queryFn: () => base44.entities.WellnessLog.list('-date', 30),
    initialData: [],
    staleTime: 30_000,
  });

  const createMutation = useMutation({
    mutationFn: (data) => base44.entities.Protocol.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['protocols'] });
      toast.success('Protocol generated');
      setShowGenerator(false);
    }
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => base44.entities.Protocol.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['protocols'] });
      toast.success('Protocol removed');
    }
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.Protocol.update(id, data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['protocols'] })
  });

  const handleToggle = (protocol) => {
    updateMutation.mutate({ id: protocol.id, data: { status: protocol.status === 'paused' ? 'active' : 'paused' } });
  };

  const handleToggleAction = (protocol, actionId) => {
    const actions = (protocol.actions || []).map(a =>
      a.id === actionId ? { ...a, disabled: !a.disabled } : a
    );
    updateMutation.mutate({ id: protocol.id, data: { actions } });
  };

  const activeProtocols = protocols.filter(p => p.status !== 'completed');

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="max-w-4xl mx-auto px-4 py-8">
        <Link to={createPageUrl('Home')} className="inline-flex items-center gap-2 text-slate-500 hover:text-slate-800 mb-6 text-sm">
          <ArrowLeft className="w-4 h-4" /> Back
        </Link>

        {/* Header */}
        <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
          <div>
            <h1 className="text-2xl font-semibold text-slate-900">Protocol Dashboard</h1>
            <p className="text-sm text-slate-500 mt-0.5">Compliance calculated from your real logs — no manual tracking needed</p>
          </div>
          <Button
            onClick={() => setShowGenerator(v => !v)}
            className="rounded-xl bg-gradient-to-r from-violet-500 to-purple-600 hover:from-violet-600 hover:to-purple-700 gap-1.5"
          >
            {showGenerator ? 'Cancel' : <><Plus className="w-4 h-4" /> New Protocol</>}
          </Button>
        </div>

        {/* Auto-generate panel */}
        {showGenerator && (
          <div className="mb-6">
            <AutoGeneratePanel
              cycles={cycles}
              onGenerate={createMutation.mutate}
              isCreating={createMutation.isPending}
            />
          </div>
        )}

        {/* Protocol cards */}
        {isLoading ? (
          <div className="text-center py-16 text-slate-400">Loading protocols...</div>
        ) : activeProtocols.length === 0 ? (
          <div className="bg-white rounded-2xl p-14 border border-slate-100 text-center">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-violet-100 to-purple-100 flex items-center justify-center mx-auto mb-4">
              <Sparkles className="w-7 h-7 text-violet-400" />
            </div>
            <h3 className="font-semibold text-slate-700 mb-2">No protocols yet</h3>
            <p className="text-sm text-slate-400 mb-5 max-w-xs mx-auto">
              Generate a protocol and compliance will be calculated automatically from your logs.
            </p>
            <Button
              onClick={() => setShowGenerator(true)}
              className="rounded-xl bg-gradient-to-r from-violet-500 to-purple-600 gap-1.5"
            >
              <Sparkles className="w-4 h-4" /> Generate Your First Protocol
            </Button>
          </div>
        ) : (
          <div className="space-y-6">
            {activeProtocols.map(protocol => (
              <ProtocolDashboardCard
                key={protocol.id}
                protocol={protocol}
                peptideLogs={peptideLogs}
                wellnessLogs={wellnessLogs}
                isPremium={isPremium}
                onDelete={deleteMutation.mutate}
                onToggle={handleToggle}
                onToggleAction={handleToggleAction}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}