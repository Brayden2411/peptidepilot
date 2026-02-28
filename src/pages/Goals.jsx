import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { ArrowLeft, Plus, Settings2, Pill, Pause, Play, Trash2, ChevronDown, ChevronUp } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { useSubscription } from '@/components/premium/useSubscription';
import { useAppSync } from '@/components/core/useAppSync';
import { toast } from 'sonner';
import { useProtocolCompliance } from '@/components/protocol/useProtocolCompliance';
import ComplianceRing from '@/components/protocol/ComplianceRing';
import ActionList from '@/components/protocol/ActionList';
import WeeklyOptimizationCard from '@/components/protocol/WeeklyOptimizationCard';
import ProtocolBuilder from '@/components/protocol/ProtocolBuilder';

// Single protocol card with compliance derived from real logs
function ProtocolCard({ protocol, peptideLogs, wellnessLogs, isPremium, onEdit, onDelete, onToggle }) {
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
              <p className="text-xs text-slate-400 mt-0.5">Anchored to <span className="text-violet-600 font-medium">{protocol.peptide_anchor}</span></p>
            </div>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <button onClick={() => onEdit(protocol)} className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors">
              <Settings2 className="w-4 h-4" />
            </button>
            <button onClick={() => onToggle(protocol)} className="p-1.5 rounded-lg text-slate-400 hover:text-amber-500 hover:bg-amber-50 transition-colors">
              {protocol.status === 'paused' ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
            </button>
            <button onClick={() => onDelete(protocol.id)} className="p-1.5 rounded-lg text-slate-400 hover:text-red-500 hover:bg-red-50 transition-colors">
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Compliance ring + stats */}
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

      {/* Expand/collapse actions */}
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full flex items-center justify-center gap-1 py-2 text-xs text-slate-400 hover:text-slate-600 border-t border-slate-100 transition-colors"
      >
        {expanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
        {expanded ? "Hide actions" : `Today's actions (${compliance.completedCount}/${compliance.totalActions} done)`}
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

export default function Goals() {
  const queryClient = useQueryClient();
  const { isPremium } = useSubscription();
  const [builderOpen, setBuilderOpen] = useState(false);
  const [editingProtocol, setEditingProtocol] = useState(null);
  useAppSync();

  const { data: protocols, isLoading } = useQuery({
    queryKey: ['protocols'],
    queryFn: () => base44.entities.Protocol.list('-created_date'),
    initialData: [],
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

  const deleteMutation = useMutation({
    mutationFn: (id) => base44.entities.Protocol.delete(id),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['protocols'] }); toast.success('Protocol removed'); }
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.Protocol.update(id, data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['protocols'] })
  });

  const handleToggle = (protocol) => {
    updateMutation.mutate({ id: protocol.id, data: { status: protocol.status === 'paused' ? 'active' : 'paused' } });
  };

  const handleEdit = (protocol) => {
    setEditingProtocol(protocol);
    setBuilderOpen(true);
  };

  const handleBuilderClose = () => {
    setBuilderOpen(false);
    setEditingProtocol(null);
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
            <h1 className="text-2xl font-semibold text-slate-900">Protocol Builder</h1>
            <p className="text-sm text-slate-500 mt-0.5">Compliance driven by real logs — no placeholders</p>
          </div>
          <Button
            className="rounded-xl bg-gradient-to-r from-violet-500 to-purple-600 hover:from-violet-600 hover:to-purple-700 gap-1.5"
            onClick={() => { setEditingProtocol(null); setBuilderOpen(true); }}
          >
            <Plus className="w-4 h-4" /> New Protocol
          </Button>
        </div>

        {/* Content */}
        {isLoading ? (
          <div className="text-center py-16 text-slate-400">Loading protocols...</div>
        ) : activeProtocols.length === 0 ? (
          <div className="bg-white rounded-2xl p-14 border border-slate-100 text-center">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-violet-100 to-purple-100 flex items-center justify-center mx-auto mb-4">
              <Pill className="w-7 h-7 text-violet-400" />
            </div>
            <h3 className="font-semibold text-slate-700 mb-2">No protocols yet</h3>
            <p className="text-sm text-slate-400 mb-5 max-w-xs mx-auto">
              Build a protocol anchored to your peptide cycle. Compliance is calculated automatically from your logs.
            </p>
            <Button
              className="rounded-xl bg-gradient-to-r from-violet-500 to-purple-600 gap-1.5"
              onClick={() => setBuilderOpen(true)}
            >
              <Plus className="w-4 h-4" /> Build Your First Protocol
            </Button>
          </div>
        ) : (
          <div className="space-y-6">
            {activeProtocols.map(protocol => (
              <ProtocolCard
                key={protocol.id}
                protocol={protocol}
                peptideLogs={peptideLogs}
                wellnessLogs={wellnessLogs}
                isPremium={isPremium}
                onEdit={handleEdit}
                onDelete={deleteMutation.mutate}
                onToggle={handleToggle}
              />
            ))}
          </div>
        )}
      </div>

      <ProtocolBuilder
        open={builderOpen}
        onClose={handleBuilderClose}
        peptideLogs={peptideLogs}
        existingProtocol={editingProtocol}
      />
    </div>
  );
}