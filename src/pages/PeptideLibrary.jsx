import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { ArrowLeft, Search, Book, Beaker, Clock, Sparkles, ChevronRight, Loader2 } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { cn } from '@/lib/utils';
import ReactMarkdown from 'react-markdown';

const categoryColors = {
  recovery: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  sleep: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  cognition: 'bg-violet-50 text-violet-700 border-violet-200',
  metabolism: 'bg-amber-50 text-amber-700 border-amber-200',
  anti_aging: 'bg-rose-50 text-rose-700 border-rose-200',
  immune: 'bg-cyan-50 text-cyan-700 border-cyan-200',
  performance: 'bg-orange-50 text-orange-700 border-orange-200'
};

const defaultPeptides = [
  { name: 'BPC-157', category: 'recovery', description: 'Body Protection Compound - supports tissue healing and gut health' },
  { name: 'TB-500', category: 'recovery', description: 'Thymosin Beta-4 - promotes tissue repair and reduces inflammation' },
  { name: 'Ipamorelin', category: 'performance', description: 'Growth hormone releasing peptide - supports muscle growth and fat loss' },
  { name: 'CJC-1295', category: 'performance', description: 'GHRH analog - enhances growth hormone release' },
  { name: 'DSIP', category: 'sleep', description: 'Delta Sleep Inducing Peptide - promotes deep, restorative sleep' },
  { name: 'Epithalon', category: 'anti_aging', description: 'Telomerase activator - supports cellular longevity' },
  { name: 'Selank', category: 'cognition', description: 'Anxiolytic peptide - supports focus and reduces anxiety' },
  { name: 'Semax', category: 'cognition', description: 'Nootropic peptide - enhances cognitive function and memory' },
  { name: 'GHK-Cu', category: 'anti_aging', description: 'Copper peptide - supports skin health and wound healing' },
  { name: 'Thymosin Alpha-1', category: 'immune', description: 'Immune modulating peptide - enhances immune function' },
  { name: 'AOD-9604', category: 'metabolism', description: 'Fat metabolism peptide - supports healthy body composition' },
  { name: 'Sermorelin', category: 'performance', description: 'GHRH analog - stimulates natural GH production' }
];

export default function PeptideLibrary() {
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [selectedPeptide, setSelectedPeptide] = useState(null);
  const [detailedInfo, setDetailedInfo] = useState(null);
  const [loading, setLoading] = useState(false);

  const { data: customPeptides } = useQuery({
    queryKey: ['peptides'],
    queryFn: () => base44.entities.Peptide.list(),
    initialData: []
  });

  const allPeptides = [
    ...defaultPeptides,
    ...customPeptides.filter(p => !defaultPeptides.find(d => d.name === p.name))
  ];

  const filteredPeptides = allPeptides.filter(p => {
    const matchesSearch = p.name.toLowerCase().includes(search.toLowerCase()) ||
      (p.description || '').toLowerCase().includes(search.toLowerCase());
    const matchesCategory = selectedCategory === 'all' || p.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const loadDetails = async (peptide) => {
    setSelectedPeptide(peptide);
    setLoading(true);
    setDetailedInfo(null);

    const result = await base44.integrations.Core.InvokeLLM({
      prompt: `Provide comprehensive, research-backed information about the peptide "${peptide.name}":

1. **Overview** - What it is and its primary mechanisms
2. **Research-Backed Benefits** - What studies suggest it may help with
3. **Typical Protocol** - Common dosing ranges and frequencies (educational only)
4. **Half-Life & Timing** - Pharmacokinetic information
5. **Potential Synergies** - Other peptides it's commonly combined with
6. **Important Considerations** - What to discuss with a healthcare provider

Keep it educational and evidence-based. Use markdown formatting.`,
      add_context_from_internet: true
    });

    setDetailedInfo(result);
    setLoading(false);
  };

  const categories = ['all', ...Object.keys(categoryColors)];

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="max-w-5xl mx-auto px-4 py-8">
        <Link to={createPageUrl('Home')} className="inline-flex items-center gap-2 text-slate-600 hover:text-slate-900 mb-6">
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Dashboard</span>
        </Link>

        <div className="mb-8">
          <h1 className="text-2xl font-semibold text-slate-900 mb-2">Peptide Library</h1>
          <p className="text-slate-500">Research-backed information on popular peptides</p>
        </div>

        <div className="space-y-4 mb-8">
          <div className="relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search peptides..."
              className="pl-12 h-12 rounded-xl bg-white"
            />
          </div>

          <div className="flex flex-wrap gap-2">
            {categories.map(cat => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={cn(
                  "px-4 py-2 rounded-full text-sm font-medium transition-all capitalize",
                  selectedCategory === cat
                    ? "bg-slate-900 text-white"
                    : "bg-white text-slate-600 hover:bg-slate-100 border border-slate-200"
                )}
              >
                {cat === 'all' ? 'All' : cat.replace('_', ' ')}
              </button>
            ))}
          </div>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredPeptides.map((peptide, idx) => (
            <button
              key={peptide.name + idx}
              onClick={() => loadDetails(peptide)}
              className="bg-white rounded-2xl p-6 border border-slate-100 text-left hover:shadow-lg transition-all hover:-translate-y-1"
            >
              <div className="flex items-start justify-between mb-3">
                <div className="p-2 bg-slate-50 rounded-lg">
                  <Beaker className="w-5 h-5 text-slate-600" />
                </div>
                <Badge 
                  variant="outline" 
                  className={cn("capitalize", categoryColors[peptide.category])}
                >
                  {peptide.category?.replace('_', ' ')}
                </Badge>
              </div>
              <h3 className="font-semibold text-slate-900 mb-2">{peptide.name}</h3>
              <p className="text-sm text-slate-500 line-clamp-2">{peptide.description}</p>
              <div className="flex items-center gap-1 mt-4 text-sm text-slate-400">
                <span>Learn more</span>
                <ChevronRight className="w-4 h-4" />
              </div>
            </button>
          ))}
        </div>

        <Dialog open={!!selectedPeptide} onOpenChange={() => setSelectedPeptide(null)}>
          <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
            <DialogHeader>
              <div className="flex items-center gap-3">
                <div className="p-2 bg-slate-100 rounded-lg">
                  <Book className="w-5 h-5 text-slate-600" />
                </div>
                <DialogTitle className="text-xl">{selectedPeptide?.name}</DialogTitle>
              </div>
            </DialogHeader>

            {loading ? (
              <div className="py-12 text-center">
                <Loader2 className="w-8 h-8 text-slate-400 animate-spin mx-auto mb-4" />
                <p className="text-slate-500">Loading research information...</p>
              </div>
            ) : detailedInfo ? (
              <div className="prose prose-slate max-w-none">
                <ReactMarkdown>{detailedInfo}</ReactMarkdown>
                <div className="mt-6 p-4 bg-amber-50 rounded-xl border border-amber-200">
                  <p className="text-sm text-amber-800">
                    <strong>Educational Disclaimer:</strong> This information is for research and educational purposes only. 
                    Consult with a healthcare provider before using any peptides.
                  </p>
                </div>
              </div>
            ) : null}
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}