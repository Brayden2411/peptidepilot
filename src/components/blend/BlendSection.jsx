import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Zap, Layers, X, Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { PRESET_BLENDS, formatBlendPeptides } from './blendUtils';
import { logBlendUnified } from './logBlendUnified';

const PEPTIDE_SUGGESTIONS = [
  'BPC-157','TB-500','Ipamorelin','CJC-1295','Sermorelin','Tesamorelin',
  'GHK-Cu','Epitalon','DSIP','Selank','AOD-9604','MOTS-C','IGF-1 LR3',
  'FOXO4-DRI','Hexarelin','GHRP-6','PT-141','Melanotan II',
];

// ── Seed presets once per device session ─────────────────────────────────────
async function seedPresetsIfNeeded() {
  const existing = await base44.entities.Blend.filter({ is_preset: true });
  const existingNames = new Set(existing.map(b => b.name));
  for (const preset of PRESET_BLENDS) {
    if (!existingNames.has(preset.name)) {
      await base44.entities.Blend.create({ ...preset, use_count: 0 });
    }
  }
}

// ── Blend Card ────────────────────────────────────────────────────────────────
function BlendCard({ blend, onLog, isLogging }) {
  return (
    <button
      disabled={isLogging}
      onClick={() => onLog(blend)}
      className="w-full text-left bg-slate-800 hover:bg-teal-500/10 border border-slate-700 hover:border-teal-500/40 rounded-xl px-4 py-3 transition-all group"
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-lg bg-teal-500/20 flex items-center justify-center shrink-0">
            <Layers className="w-4 h-4 text-teal-400" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-white group-hover:text-teal-300 transition-colors truncate">
              {blend.name}
            </p>
            <p className="text-xs text-slate-400 truncate">
              {formatBlendPeptides(blend)}
            </p>
            {blend.use_count > 0 && (
              <p className="text-xs text-slate-500 mt-0.5">{blend.use_count} use{blend.use_count !== 1 ? 's' : ''}</p>
            )}
          </div>
        </div>
        <div className="shrink-0">
          <span className="bg-teal-500 text-slate-950 rounded-lg px-3 py-1.5 text-xs font-semibold shadow-[0_0_8px_rgba(45,212,191,0.35)] group-hover:bg-teal-400 transition-colors">
            {isLogging ? '...' : 'Log'}
          </span>
        </div>
      </div>
    </button>
  );
}

// ── Create Blend Form ─────────────────────────────────────────────────────────
function CreateBlendForm({ onSave, onCancel }) {
  const [name, setName] = useState('');
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState([]);

  const filtered = PEPTIDE_SUGGESTIONS.filter(
    p => p.toLowerCase().includes(search.toLowerCase()) && !selected.includes(p)
  );

  const toggle = (peptide) => {
    setSelected(s => s.includes(peptide) ? s.filter(p => p !== peptide) : [...s, peptide]);
  };

  const canSave = name.trim() && selected.length >= 2;

  return (
    <div className="bg-slate-800 border border-teal-500/30 rounded-xl p-4 space-y-3">
      <p className="text-sm font-semibold text-teal-300">Create Blend</p>

      <Input
        value={name}
        onChange={e => setName(e.target.value)}
        placeholder="Blend name (e.g. My Recovery Stack)"
        className="bg-slate-900 border-slate-700 text-white rounded-xl placeholder:text-slate-500 h-9 text-sm"
      />

      <Input
        value={search}
        onChange={e => setSearch(e.target.value)}
        placeholder="Search peptides..."
        className="bg-slate-900 border-slate-700 text-white rounded-xl placeholder:text-slate-500 h-9 text-sm"
      />

      {/* Search results */}
      {search && filtered.length > 0 && (
        <div className="bg-slate-900 border border-slate-700 rounded-xl overflow-hidden max-h-36 overflow-y-auto">
          {filtered.slice(0, 8).map(p => (
            <button key={p} type="button"
              onClick={() => { toggle(p); setSearch(''); }}
              className="w-full text-left px-3 py-2 text-sm text-slate-300 hover:bg-slate-700 transition-colors flex items-center gap-2">
              <Plus className="w-3.5 h-3.5 text-teal-400" /> {p}
            </button>
          ))}
        </div>
      )}

      {/* Selected pills */}
      {selected.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {selected.map(p => (
            <span key={p} className="flex items-center gap-1 bg-teal-500/20 text-teal-300 border border-teal-500/30 px-2 py-0.5 rounded-full text-xs font-medium">
              {p}
              <button onClick={() => toggle(p)} className="hover:text-white">
                <X className="w-3 h-3" />
              </button>
            </span>
          ))}
        </div>
      )}

      {selected.length < 2 && (
        <p className="text-xs text-slate-500">Select at least 2 peptides</p>
      )}

      <div className="flex gap-2 pt-1">
        <Button onClick={onCancel} variant="ghost" size="sm"
          className="flex-1 text-slate-400 hover:text-white rounded-xl border border-slate-700 hover:bg-slate-700">
          Cancel
        </Button>
        <Button disabled={!canSave} onClick={() => onSave({ name: name.trim(), peptides: selected })} size="sm"
          className="flex-1 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-semibold">
          Save Blend
        </Button>
      </div>
    </div>
  );
}

// ── Main BlendSection ─────────────────────────────────────────────────────────
export default function BlendSection({ date, time, activeCycles, userGoals, onLogSuccess }) {
  const queryClient = useQueryClient();
  const [showCreate, setShowCreate] = useState(false);
  const [justLogged, setJustLogged] = useState(null);
  const [user, setUser] = useState(null);

  useEffect(() => {
    base44.auth.me().then(u => {
      setUser(u);
      // Seed presets for this user only
      base44.entities.Blend.filter({ is_preset: true, created_by: u.email }).then(existing => {
        const existingNames = new Set(existing.map(b => b.name));
        for (const preset of PRESET_BLENDS) {
          if (!existingNames.has(preset.name)) {
            base44.entities.Blend.create({ ...preset, use_count: 0 });
          }
        }
      });
    }).catch(() => {});
  }, []);

  const { data: blends = [] } = useQuery({
    queryKey: ['blends', user?.email],
    queryFn: () => user ? base44.entities.Blend.filter({ created_by: user.email }, '-created_date', 50) : [],
    enabled: !!user,
    staleTime: 30_000,
  });

  const createMutation = useMutation({
    mutationFn: (data) => base44.entities.Blend.create({ ...data, is_preset: false, use_count: 0 }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['blends', user?.email] });
      setShowCreate(false);
    },
  });

  const logMutation = useMutation({
    mutationFn: (blend) => logBlendUnified({ blend, date, time, activeCycles, userGoals }),
    onSuccess: (_, blend) => {
      setJustLogged(blend.name);
      queryClient.invalidateQueries({ queryKey: ['blends'] });
      queryClient.invalidateQueries({ queryKey: ['peptideLogs'] });
      setTimeout(() => {
        setJustLogged(null);
        onLogSuccess?.(blend);
      }, 1800);
    },
  });

  const presets = blends.filter(b => b.is_preset);
  const custom = blends.filter(b => !b.is_preset);

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Layers className="w-4 h-4 text-teal-400" />
          <span className="text-sm font-semibold text-slate-300">Blends</span>
        </div>
        <button
          onClick={() => setShowCreate(v => !v)}
          className="flex items-center gap-1 text-xs text-teal-400 hover:text-teal-300 transition-colors font-medium"
        >
          <Plus className="w-3.5 h-3.5" /> Create Blend
        </button>
      </div>

      {/* Success flash */}
      {justLogged && (
        <div className="flex items-center gap-2 bg-emerald-500/10 border border-emerald-500/30 rounded-xl px-4 py-3 text-sm text-emerald-300">
          <Check className="w-4 h-4 shrink-0" />
          <span><span className="font-semibold">{justLogged}</span> logged successfully!</span>
        </div>
      )}

      {/* Create form */}
      {showCreate && (
        <CreateBlendForm
          onSave={(data) => createMutation.mutate(data)}
          onCancel={() => setShowCreate(false)}
        />
      )}

      {/* Pre-built blends */}
      {presets.length > 0 && (
        <div className="space-y-2">
          <p className="text-xs text-slate-500 uppercase tracking-wider font-medium">Pre-built</p>
          {presets.map(blend => (
            <BlendCard key={blend.id} blend={blend}
              onLog={(b) => logMutation.mutate(b)}
              isLogging={logMutation.isPending && logMutation.variables?.id === blend.id}
            />
          ))}
        </div>
      )}

      {/* User blends */}
      {custom.length > 0 && (
        <div className="space-y-2">
          <p className="text-xs text-slate-500 uppercase tracking-wider font-medium">My Blends</p>
          {custom.map(blend => (
            <BlendCard key={blend.id} blend={blend}
              onLog={(b) => logMutation.mutate(b)}
              isLogging={logMutation.isPending && logMutation.variables?.id === blend.id}
            />
          ))}
        </div>
      )}

      {blends.length === 0 && !showCreate && (
        <p className="text-xs text-slate-500 text-center py-2">Loading blends...</p>
      )}
    </div>
  );
}