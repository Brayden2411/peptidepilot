import React, { useState, useRef, useEffect, useMemo } from 'react';
import { Search, ChevronDown, X, Layers } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useBlendLibrary } from './useBlendLibrary';

const TAG_COLORS = {
  Recovery: 'bg-emerald-500/20 text-emerald-400',
  Sleep: 'bg-indigo-500/20 text-indigo-400',
  Performance: 'bg-orange-500/20 text-orange-400',
  Longevity: 'bg-pink-500/20 text-pink-400',
  'Fat Loss': 'bg-amber-500/20 text-amber-400',
  'Muscle Gain': 'bg-red-500/20 text-red-400',
};

export default function BlendSelector({ value, onChange, placeholder = 'Select blend...' }) {
  const { blends, isLoading } = useBlendLibrary();
  const [search, setSearch] = useState('');
  const [open, setOpen] = useState(false);
  const wrapperRef = useRef(null);

  useEffect(() => {
    const handler = (e) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const filtered = useMemo(() => {
    if (!search.trim()) return blends;
    const q = search.toLowerCase();
    return blends.filter(b =>
      b.name.toLowerCase().includes(q) ||
      b.tags?.some(t => t.toLowerCase().includes(q)) ||
      b.peptides?.some(p => p.toLowerCase().includes(q))
    );
  }, [blends, search]);

  const selected = blends.find(b => b.id === value) || null;

  return (
    <div ref={wrapperRef} className="relative">
      <div
        className={cn(
          'bg-slate-900 border border-slate-800 rounded-xl p-3 text-slate-200 cursor-pointer min-h-[44px] flex items-center gap-2',
          open && 'border-teal-500/50'
        )}
        onClick={() => setOpen(v => !v)}
      >
        {selected ? (
          <span className="bg-teal-500/20 border border-teal-500 text-teal-400 rounded-lg px-2 py-1 text-sm flex items-center gap-1 flex-1">
            <Layers className="w-3 h-3" />
            {selected.name}
            <button onClick={(e) => { e.stopPropagation(); onChange(null); }} className="hover:text-white ml-auto">
              <X className="w-3 h-3" />
            </button>
          </span>
        ) : (
          <span className="text-slate-500 text-sm flex-1">{placeholder}</span>
        )}
        <ChevronDown className={cn('w-4 h-4 text-slate-500 ml-auto shrink-0 transition-transform', open && 'rotate-180')} />
      </div>

      {open && (
        <div className="absolute z-50 mt-1 w-full bg-slate-900 border border-slate-800 rounded-xl shadow-2xl overflow-hidden">
          <div className="p-2 border-b border-slate-800">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
              <input
                autoFocus
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Search blends..."
                className="w-full bg-slate-800 border border-slate-700 rounded-lg pl-9 pr-3 py-2 text-slate-200 text-sm outline-none placeholder:text-slate-500 focus:border-teal-500/50"
              />
            </div>
          </div>
          <div className="max-h-56 overflow-y-auto">
            {isLoading && <p className="text-center text-slate-500 text-sm py-6">Loading blends...</p>}
            {!isLoading && filtered.length === 0 && (
              <p className="text-center text-slate-500 text-sm py-6">No blends found. Create one in Blend Library.</p>
            )}
            {filtered.map(b => (
              <button
                key={b.id}
                type="button"
                onClick={() => { onChange(b.id); setOpen(false); setSearch(''); }}
                className={cn(
                  'w-full text-left px-4 py-3 flex flex-col gap-1 hover:bg-slate-800 transition-colors',
                  value === b.id && 'bg-teal-500/10'
                )}
              >
                <div className="flex items-center gap-2">
                  <Layers className="w-3.5 h-3.5 text-teal-400 shrink-0" />
                  <span className={cn('text-sm font-medium', value === b.id ? 'text-teal-300' : 'text-slate-200')}>
                    {b.name}
                  </span>
                  {b.tags?.[0] && (
                    <span className={cn('text-xs px-2 py-0.5 rounded-full ml-auto', TAG_COLORS[b.tags[0]] || 'bg-slate-700 text-slate-400')}>
                      {b.tags[0]}
                    </span>
                  )}
                </div>
                {b.peptides?.length > 0 && (
                  <p className="text-xs text-slate-500 pl-5">{b.peptides.join(', ')}</p>
                )}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}