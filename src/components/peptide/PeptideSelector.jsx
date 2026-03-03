import React, { useState, useMemo, useRef, useEffect } from 'react';
import { Search, ChevronDown, X, AlertCircle } from 'lucide-react';
import { cn } from '@/lib/utils';
import { usePeptideLibrary } from './usePeptideLibrary';
import RequestPeptideModal from './RequestPeptideModal';

const CATEGORY_COLORS = {
  recovery: 'bg-emerald-500/20 text-emerald-400',
  sleep: 'bg-indigo-500/20 text-indigo-400',
  cognition: 'bg-violet-500/20 text-violet-400',
  metabolism: 'bg-amber-500/20 text-amber-400',
  anti_aging: 'bg-pink-500/20 text-pink-400',
  immune: 'bg-cyan-500/20 text-cyan-400',
  performance: 'bg-orange-500/20 text-orange-400',
  hormonal: 'bg-rose-500/20 text-rose-400',
  neurological: 'bg-purple-500/20 text-purple-400',
  cardiovascular: 'bg-red-500/20 text-red-400',
  other: 'bg-slate-500/20 text-slate-400',
};

/**
 * Unified peptide selector used across the entire app.
 *
 * Props:
 *  value        — selected peptide name (string) or array of names (multi mode)
 *  onChange     — callback(name) or callback(names[])
 *  multi        — boolean, enable multi-select
 *  placeholder  — string
 *  className    — extra classes on wrapper
 *  filterByTags — array of tags to pre-filter the list
 */
export default function PeptideSelector({
  value,
  onChange,
  multi = false,
  placeholder = 'Search peptide...',
  className,
  filterByTags,
}) {
  const { peptides, isLoading, isError } = usePeptideLibrary();
  const [search, setSearch] = useState('');
  const [open, setOpen] = useState(false);
  const [requestOpen, setRequestOpen] = useState(false);
  const wrapperRef = useRef(null);

  // Close on outside click
  useEffect(() => {
    const handler = (e) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const filtered = useMemo(() => {
    let list = peptides;
    if (filterByTags?.length) {
      list = list.filter(p =>
        filterByTags.some(tag => p.tags?.includes(tag) || p.category === tag)
      );
    }
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(p =>
        p.name.toLowerCase().includes(q) ||
        p.category?.toLowerCase().includes(q) ||
        p.tags?.some(t => t.toLowerCase().includes(q))
      );
    }
    return list;
  }, [peptides, search, filterByTags]);

  const selectedNames = multi
    ? (Array.isArray(value) ? value : [])
    : (value ? [value] : []);

  const handleSelect = (name) => {
    if (multi) {
      const next = selectedNames.includes(name)
        ? selectedNames.filter(n => n !== name)
        : [...selectedNames, name];
      onChange(next);
    } else {
      onChange(name);
      setSearch('');
      setOpen(false);
    }
  };

  const handleRemove = (name, e) => {
    e.stopPropagation();
    if (multi) {
      onChange(selectedNames.filter(n => n !== name));
    } else {
      onChange('');
    }
  };

  const displayLabel = !multi && value
    ? value
    : multi && selectedNames.length > 0
      ? null
      : null;

  return (
    <div ref={wrapperRef} className={cn('relative', className)}>
      {/* Trigger */}
      <div
        className={cn(
          'bg-slate-900 border border-slate-800 rounded-xl p-3 text-slate-200 cursor-pointer min-h-[44px] flex items-center gap-2 flex-wrap',
          open && 'border-teal-500/50'
        )}
        onClick={() => setOpen(v => !v)}
      >
        {selectedNames.length === 0 && (
          <span className="text-slate-500 text-sm flex-1">{placeholder}</span>
        )}
        {multi
          ? selectedNames.map(name => (
              <span
                key={name}
                className="bg-teal-500/20 border border-teal-500 text-teal-400 rounded-lg px-2 py-1 text-xs flex items-center gap-1"
              >
                {name}
                <button onClick={(e) => handleRemove(name, e)} className="hover:text-white ml-0.5">
                  <X className="w-3 h-3" />
                </button>
              </span>
            ))
          : displayLabel && (
              <span className="bg-teal-500/20 border border-teal-500 text-teal-400 rounded-lg px-2 py-1 text-sm flex items-center gap-1 flex-1">
                {displayLabel}
                <button onClick={(e) => handleRemove(displayLabel, e)} className="hover:text-white ml-auto">
                  <X className="w-3 h-3" />
                </button>
              </span>
            )
        }
        <ChevronDown className={cn('w-4 h-4 text-slate-500 ml-auto shrink-0 transition-transform', open && 'rotate-180')} />
      </div>

      {/* Dropdown */}
      {open && (
        <div className="absolute z-50 mt-1 w-full bg-slate-900 border border-slate-800 rounded-xl shadow-2xl overflow-hidden">
          {/* Search */}
          <div className="p-2 border-b border-slate-800">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
              <input
                autoFocus
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Search peptide..."
                className="w-full bg-slate-800 border border-slate-700 rounded-lg pl-9 pr-3 py-2 text-slate-200 text-sm outline-none placeholder:text-slate-500 focus:border-teal-500/50"
              />
            </div>
          </div>

          {/* Disclaimer */}
          <div className="px-3 py-1.5 bg-slate-950/60 border-b border-slate-800 flex items-center gap-1.5">
            <AlertCircle className="w-3 h-3 text-amber-400 shrink-0" />
            <p className="text-xs text-slate-500">Peptide information is educational only. Not medical advice.</p>
          </div>

          {/* List */}
          <div className="max-h-56 overflow-y-auto">
            {isLoading && (
              <p className="text-center text-slate-500 text-sm py-6">Loading library...</p>
            )}
            {!isLoading && !isError && peptides.length === 0 && search.trim() === '' && (
              <p className="text-center text-red-400 text-sm py-4">No peptides in library. Contact admin.</p>
            )}
            {isError && (
              <p className="text-center text-red-400 text-sm py-6">Unable to load peptides. Please try again.</p>
            )}
            {!isLoading && !isError && filtered.length === 0 && (
              <div className="text-center py-6">
                <p className="text-slate-500 text-sm mb-2">No peptides found.</p>
                <button
                  onClick={() => { setOpen(false); setRequestOpen(true); }}
                  className="text-xs text-teal-400 hover:underline"
                >
                  Missing a peptide? Request addition.
                </button>
              </div>
            )}
            {filtered.map(p => {
              const isSelected = selectedNames.includes(p.name);
              return (
                <button
                  key={p.id || p.name}
                  type="button"
                  onClick={() => handleSelect(p.name)}
                  className={cn(
                    'w-full text-left px-4 py-2.5 flex items-center gap-3 hover:bg-slate-800 transition-colors',
                    isSelected && 'bg-teal-500/10'
                  )}
                >
                  <div className="flex-1 min-w-0">
                    <p className={cn('text-sm font-medium truncate', isSelected ? 'text-teal-300' : 'text-slate-200')}>
                      {p.name}
                    </p>
                  </div>
                  {p.category && (
                    <span className={cn('text-xs px-2 py-0.5 rounded-full shrink-0', CATEGORY_COLORS[p.category] || CATEGORY_COLORS.other)}>
                      {p.category}
                    </span>
                  )}
                  {isSelected && (
                    <div className="w-4 h-4 rounded-full bg-teal-500 flex items-center justify-center shrink-0">
                      <div className="w-2 h-2 rounded-full bg-white" />
                    </div>
                  )}
                </button>
              );
            })}
          </div>

          {/* Missing peptide fallback */}
          {filtered.length > 0 && (
            <div className="px-4 py-2 border-t border-slate-800">
              <button
                onClick={() => { setOpen(false); setRequestOpen(true); }}
                className="text-xs text-slate-500 hover:text-teal-400 transition-colors"
              >
                Missing a peptide? Request addition.
              </button>
            </div>
          )}
        </div>
      )}

      <RequestPeptideModal open={requestOpen} onClose={() => setRequestOpen(false)} />
    </div>
  );
}