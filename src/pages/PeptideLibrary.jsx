import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { ArrowLeft, Search, Book, Beaker, ChevronRight, Loader2 } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { cn } from '@/lib/utils';
import ReactMarkdown from 'react-markdown';

const CATEGORY_CONFIG = {
  all:        { label: 'All',         color: '#00C2A8' },
  recovery:   { label: 'Recovery',    color: '#4DE2C1' },
  sleep:      { label: 'Sleep',       color: '#818CF8' },
  cognition:  { label: 'Cognition',   color: '#A78BFA' },
  metabolism: { label: 'Metabolism',  color: '#F5C16C' },
  anti_aging: { label: 'Anti-Aging',  color: '#FB7185' },
  immune:     { label: 'Immune',      color: '#34D399' },
  performance:{ label: 'Performance', color: '#F97316' },
};

const defaultPeptides = [
  { name: 'CJC-1295', category: 'performance', description: 'GHRH analog without DAC - short-acting growth hormone releasing hormone analog that stimulates GH pulses' },
  { name: 'CJC-1295 (DAC)', category: 'performance', description: 'GHRH analog with Drug Affinity Complex - extended half-life version providing sustained GH elevation' },
  { name: 'Modified GRF 1-29', category: 'performance', description: 'Truncated GHRH analog - stimulates natural pulsatile GH release with improved stability' },
  { name: 'Sermorelin', category: 'performance', description: 'First 29 amino acids of GHRH - stimulates natural GH production from the pituitary gland' },
  { name: 'Ipamorelin', category: 'performance', description: 'Selective GHRP - stimulates GH release with minimal cortisol or prolactin elevation' },
  { name: 'GHRP-2', category: 'performance', description: 'Potent GH releasing peptide - strongly stimulates pituitary GH secretion and increases IGF-1' },
  { name: 'GHRP-6', category: 'performance', description: 'GH releasing peptide - stimulates GH and appetite; commonly stacked with GHRH analogs' },
  { name: 'Hexarelin', category: 'performance', description: 'Most potent GHRP - strong GH secretagogue with additional cardioprotective properties' },
  { name: 'AOD-9604', category: 'metabolism', description: 'Fragment of HGH (176-191) - targets fat metabolism and lipolysis without affecting blood sugar' },
  { name: 'MOTS-c', category: 'metabolism', description: 'Mitochondrial-derived peptide - improves insulin sensitivity, exercise capacity, and metabolic function' },
  { name: '5-Amino-1MQ', category: 'metabolism', description: 'NNMT inhibitor - supports fat loss and metabolic health by blocking an enzyme involved in fat storage' },
  { name: 'Semaglutide (GLP-1 analog)', category: 'metabolism', description: 'Long-acting GLP-1 receptor agonist - reduces appetite, improves blood sugar, promotes weight loss' },
  { name: 'Liraglutide (GLP-1 analog)', category: 'metabolism', description: 'Daily GLP-1 receptor agonist - regulates blood sugar and body weight via appetite suppression' },
  { name: 'Tirzepatide (GIP/GLP-1 dual agonist)', category: 'metabolism', description: 'Dual GIP and GLP-1 receptor agonist - superior weight loss and glycemic control effects' },
  { name: 'BPC-157', category: 'recovery', description: 'Body Protection Compound - accelerates tissue healing, supports gut health and tendon/ligament repair' },
  { name: 'TB-500 (Thymosin Beta-4 fragment)', category: 'recovery', description: 'Promotes tissue repair, reduces inflammation, and supports angiogenesis and muscle regeneration' },
  { name: 'Thymosin Alpha-1', category: 'immune', description: 'Immune modulating peptide - enhances T-cell function and overall immune surveillance' },
  { name: 'LL-37', category: 'immune', description: 'Human cathelicidin - antimicrobial peptide with immunomodulatory and wound healing properties' },
  { name: 'KPV', category: 'immune', description: 'Anti-inflammatory tripeptide derived from alpha-MSH - supports gut health and immune modulation' },
  { name: 'P21', category: 'cognition', description: 'Nootropic peptide - promotes neurogenesis, BDNF expression, and cognitive enhancement' },
  { name: 'Semax', category: 'cognition', description: 'ACTH analog - enhances focus, memory, neuroplasticity and BDNF levels' },
  { name: 'Selank', category: 'cognition', description: 'Anxiolytic and nootropic peptide - reduces anxiety while improving memory and cognitive clarity' },
  { name: 'N-Acetyl Semax Amidate (NAS)', category: 'cognition', description: 'Enhanced form of Semax with greater potency and bioavailability for cognitive and neuroprotective effects' },
  { name: 'Dihexa', category: 'cognition', description: 'Angiotensin-derived nootropic - among the most potent known for promoting synaptic connectivity and cognition' },
  { name: 'Cerebrolysin', category: 'cognition', description: 'Neuropeptide mixture - supports neuronal growth, neuroprotection, and cognitive recovery' },
  { name: 'IGF-1 LR3', category: 'performance', description: 'Long-acting IGF-1 analog - promotes muscle growth, nutrient uptake, and cellular repair' },
  { name: 'IGF-1 DES', category: 'performance', description: 'Short-acting IGF-1 analog - potent local muscle growth signal, often used post-workout' },
  { name: 'Follistatin 344', category: 'performance', description: 'Myostatin inhibitor - promotes muscle growth and reduces fat by suppressing myostatin signaling' },
  { name: 'PEG-MGF', category: 'recovery', description: 'PEGylated Mechano Growth Factor - promotes satellite cell activation and muscle repair after injury' },
  { name: 'PT-141 (Bremelanotide)', category: 'performance', description: 'Melanocortin receptor agonist - enhances sexual arousal and libido in both men and women' },
  { name: 'Kisspeptin-10', category: 'performance', description: 'GnRH stimulator - supports hormonal regulation, testosterone, and reproductive function' },
  { name: 'Epitalon', category: 'anti_aging', description: 'Telomerase activator - supports telomere elongation, circadian rhythm, and cellular longevity' },
  { name: 'Humanin', category: 'anti_aging', description: 'Mitochondria-derived peptide - protects against neurodegeneration, diabetes, and cellular aging' },
  { name: 'GHK-Cu', category: 'anti_aging', description: 'Copper peptide complex - promotes collagen synthesis, wound healing, and skin regeneration' },
  { name: 'FOXO4-DRI', category: 'anti_aging', description: 'Senolytic peptide - selectively induces apoptosis in senescent cells to support tissue rejuvenation' },
  { name: 'DSIP (Delta Sleep-Inducing Peptide)', category: 'sleep', description: 'Hypothalamic neuropeptide - promotes deep slow-wave sleep and regulates stress hormones' },
  { name: 'Orexin A', category: 'sleep', description: 'Wakefulness-promoting neuropeptide - regulates arousal, appetite, and energy metabolism' },
  { name: 'Thymulin', category: 'immune', description: 'Thymus-derived hormone peptide - supports T-cell differentiation and immune maturation' },
  { name: 'Thymopentin', category: 'immune', description: 'Thymopoietin fragment - modulates immune response and T-lymphocyte activity' },
  { name: 'Oxytocin (peptide hormone)', category: 'cognition', description: 'Social bonding hormone - promotes trust, reduces anxiety, and supports emotional well-being' },
  { name: 'Melanotan II', category: 'performance', description: 'Melanocortin agonist - increases skin pigmentation, libido, and has fat loss properties' },
  { name: 'SS-31 (Elamipretide)', category: 'anti_aging', description: 'Mitochondria-targeting peptide - reduces oxidative stress and improves mitochondrial function' },
];

export default function PeptideLibrary() {
  const urlParams = new URLSearchParams(window.location.search);
  const categoryParam = urlParams.get('category') || 'all';

  const [search, setSearch]               = useState('');
  const [selectedCategory, setSelectedCategory] = useState(categoryParam);
  const [selectedPeptide, setSelectedPeptide]   = useState(null);
  const [detailedInfo, setDetailedInfo]         = useState(null);
  const [loading, setLoading]                   = useState(false);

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

  const categories = Object.keys(CATEGORY_CONFIG);

  return (
    <div className="min-h-screen" style={{ background: '#0B0F19' }}>
      <div className="max-w-5xl mx-auto px-4 py-8">

        <Link to={createPageUrl('Home')}
          className="inline-flex items-center gap-2 text-sm mb-6 transition-colors hover:text-white"
          style={{ color: '#A7B0C0' }}>
          <ArrowLeft className="w-4 h-4" />
          Back to Dashboard
        </Link>

        <div className="mb-8 fade-in-up">
          <h1 className="font-bold text-white mb-1" style={{ fontSize: 28 }}>Peptide Library</h1>
          <p style={{ color: '#A7B0C0' }}>Research-backed information on popular peptides</p>
        </div>

        {/* Search */}
        <div className="relative mb-4">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4" style={{ color: '#A7B0C0' }} />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search peptides..."
            className="w-full h-12 pl-11 pr-4 rounded-xl text-sm outline-none transition-all"
            style={{
              background: '#121722',
              border: '1px solid #1E2430',
              color: '#FFFFFF',
            }}
            onFocus={e => { e.target.style.borderColor = '#00C2A8'; e.target.style.boxShadow = '0 0 0 2px rgba(0,194,168,0.2)'; }}
            onBlur={e =>  { e.target.style.borderColor = '#1E2430'; e.target.style.boxShadow = 'none'; }}
          />
        </div>

        {/* Filter chips */}
        <div className="flex flex-wrap gap-2 mb-8">
          {categories.map(cat => {
            const cfg = CATEGORY_CONFIG[cat];
            const isActive = selectedCategory === cat;
            return (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className="px-4 py-2 rounded-full text-sm font-medium transition-all"
                style={{
                  background: isActive ? cfg.color : '#121722',
                  color: isActive ? '#0B0F19' : '#A7B0C0',
                  border: `1px solid ${isActive ? cfg.color : '#1E2430'}`,
                }}
              >
                {cfg.label}
              </button>
            );
          })}
        </div>

        {/* Grid */}
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredPeptides.map((peptide, idx) => {
            const catCfg = CATEGORY_CONFIG[peptide.category] || CATEGORY_CONFIG.all;
            return (
              <button
                key={peptide.name + idx}
                onClick={() => loadDetails(peptide)}
                className="rounded-2xl p-5 text-left hover-glow fade-in-up transition-all"
                style={{
                  background: '#121722',
                  border: '1px solid #1E2430',
                  animationDelay: `${idx * 20}ms`,
                }}
              >
                <div className="flex items-start justify-between mb-3">
                  <div className="w-9 h-9 rounded-lg flex items-center justify-center"
                    style={{ background: `${catCfg.color}15`, border: `1px solid ${catCfg.color}25` }}>
                    <Beaker style={{ width: 16, height: 16, color: catCfg.color }} />
                  </div>
                  <span className="text-xs font-medium px-2 py-0.5 rounded-full capitalize"
                    style={{ background: `${catCfg.color}15`, color: catCfg.color }}>
                    {peptide.category?.replace('_', ' ')}
                  </span>
                </div>
                <h3 className="font-semibold text-white mb-1.5" style={{ fontSize: 15 }}>{peptide.name}</h3>
                <p className="text-xs line-clamp-2 mb-3" style={{ color: '#A7B0C0' }}>{peptide.description}</p>
                <div className="flex items-center gap-1 text-xs font-medium" style={{ color: '#00C2A8' }}>
                  Learn more <ChevronRight className="w-3.5 h-3.5" />
                </div>
              </button>
            );
          })}
        </div>

        {/* Detail Dialog */}
        <Dialog open={!!selectedPeptide} onOpenChange={() => setSelectedPeptide(null)}>
          <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto"
            style={{ background: '#121722', border: '1px solid #1E2430', color: '#FFFFFF' }}>
            <DialogHeader>
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg flex items-center justify-center"
                  style={{ background: 'rgba(0,194,168,0.12)', border: '1px solid rgba(0,194,168,0.2)' }}>
                  <Book style={{ width: 16, height: 16, color: '#00C2A8' }} />
                </div>
                <DialogTitle className="text-white text-lg">{selectedPeptide?.name}</DialogTitle>
              </div>
            </DialogHeader>

            {loading ? (
              <div className="py-12 text-center">
                <Loader2 className="w-8 h-8 animate-spin mx-auto mb-3" style={{ color: '#00C2A8' }} />
                <p style={{ color: '#A7B0C0' }}>Loading research information...</p>
              </div>
            ) : detailedInfo ? (
              <div>
                <div className="prose prose-invert prose-sm max-w-none" style={{ color: '#A7B0C0' }}>
                  <ReactMarkdown>{detailedInfo}</ReactMarkdown>
                </div>
                <div className="mt-6 p-4 rounded-xl"
                  style={{ background: 'rgba(245,193,108,0.08)', border: '1px solid rgba(245,193,108,0.2)' }}>
                  <p className="text-sm" style={{ color: '#F5C16C' }}>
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