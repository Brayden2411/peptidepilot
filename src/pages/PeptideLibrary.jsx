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
  // GH Secretagogues
  { name: 'CJC-1295', category: 'performance', description: 'GHRH analog without DAC - short-acting growth hormone releasing hormone analog that stimulates GH pulses' },
  { name: 'CJC-1295 (DAC)', category: 'performance', description: 'GHRH analog with Drug Affinity Complex - extended half-life version providing sustained GH elevation' },
  { name: 'Modified GRF 1-29', category: 'performance', description: 'Truncated GHRH analog - stimulates natural pulsatile GH release with improved stability' },
  { name: 'Sermorelin', category: 'performance', description: 'First 29 amino acids of GHRH - stimulates natural GH production from the pituitary gland' },
  { name: 'Ipamorelin', category: 'performance', description: 'Selective GHRP - stimulates GH release with minimal cortisol or prolactin elevation' },
  { name: 'GHRP-2', category: 'performance', description: 'Potent GH releasing peptide - strongly stimulates pituitary GH secretion and increases IGF-1' },
  { name: 'GHRP-6', category: 'performance', description: 'GH releasing peptide - stimulates GH and appetite; commonly stacked with GHRH analogs' },
  { name: 'Hexarelin', category: 'performance', description: 'Most potent GHRP - strong GH secretagogue with additional cardioprotective properties' },
  // Metabolism
  { name: 'AOD-9604', category: 'metabolism', description: 'Fragment of HGH (176-191) - targets fat metabolism and lipolysis without affecting blood sugar' },
  { name: 'MOTS-c', category: 'metabolism', description: 'Mitochondrial-derived peptide - improves insulin sensitivity, exercise capacity, and metabolic function' },
  { name: '5-Amino-1MQ', category: 'metabolism', description: 'NNMT inhibitor - supports fat loss and metabolic health by blocking an enzyme involved in fat storage' },
  { name: 'Semaglutide (GLP-1 analog)', category: 'metabolism', description: 'Long-acting GLP-1 receptor agonist - reduces appetite, improves blood sugar, promotes weight loss' },
  { name: 'Liraglutide (GLP-1 analog)', category: 'metabolism', description: 'Daily GLP-1 receptor agonist - regulates blood sugar and body weight via appetite suppression' },
  { name: 'Tirzepatide (GIP/GLP-1 dual agonist)', category: 'metabolism', description: 'Dual GIP and GLP-1 receptor agonist - superior weight loss and glycemic control effects' },
  // Recovery & Healing
  { name: 'BPC-157', category: 'recovery', description: 'Body Protection Compound - accelerates tissue healing, supports gut health and tendon/ligament repair' },
  { name: 'TB-500 (Thymosin Beta-4 fragment)', category: 'recovery', description: 'Promotes tissue repair, reduces inflammation, and supports angiogenesis and muscle regeneration' },
  { name: 'Thymosin Alpha-1', category: 'immune', description: 'Immune modulating peptide - enhances T-cell function and overall immune surveillance' },
  { name: 'LL-37', category: 'immune', description: 'Human cathelicidin - antimicrobial peptide with immunomodulatory and wound healing properties' },
  { name: 'KPV', category: 'immune', description: 'Anti-inflammatory tripeptide derived from alpha-MSH - supports gut health and immune modulation' },
  { name: 'P21', category: 'cognition', description: 'Nootropic peptide - promotes neurogenesis, BDNF expression, and cognitive enhancement' },
  // Cognitive
  { name: 'Semax', category: 'cognition', description: 'ACTH analog - enhances focus, memory, neuroplasticity and BDNF levels' },
  { name: 'Selank', category: 'cognition', description: 'Anxiolytic and nootropic peptide - reduces anxiety while improving memory and cognitive clarity' },
  { name: 'N-Acetyl Semax Amidate (NAS)', category: 'cognition', description: 'Enhanced form of Semax with greater potency and bioavailability for cognitive and neuroprotective effects' },
  { name: 'Dihexa', category: 'cognition', description: 'Angiotensin-derived nootropic - among the most potent known for promoting synaptic connectivity and cognition' },
  { name: 'Cerebrolysin', category: 'cognition', description: 'Neuropeptide mixture - supports neuronal growth, neuroprotection, and cognitive recovery' },
  // IGF & Muscle
  { name: 'IGF-1 LR3', category: 'performance', description: 'Long-acting IGF-1 analog - promotes muscle growth, nutrient uptake, and cellular repair' },
  { name: 'IGF-1 DES', category: 'performance', description: 'Short-acting IGF-1 analog - potent local muscle growth signal, often used post-workout' },
  { name: 'Follistatin 344', category: 'performance', description: 'Myostatin inhibitor - promotes muscle growth and reduces fat by suppressing myostatin signaling' },
  { name: 'Follistatin 315', category: 'performance', description: 'Isoform of follistatin - inhibits myostatin and activin for enhanced muscle development' },
  { name: 'PEG-MGF', category: 'recovery', description: 'PEGylated Mechano Growth Factor - promotes satellite cell activation and muscle repair after injury' },
  // Sexual Health
  { name: 'PT-141 (Bremelanotide)', category: 'performance', description: 'Melanocortin receptor agonist - enhances sexual arousal and libido in both men and women' },
  { name: 'Kisspeptin-10', category: 'performance', description: 'GnRH stimulator - supports hormonal regulation, testosterone, and reproductive function' },
  { name: 'Gonadorelin', category: 'performance', description: 'GnRH analog - stimulates LH and FSH release to support testosterone and fertility' },
  { name: 'Triptorelin', category: 'performance', description: 'GnRH agonist - used to stimulate or suppress sex hormone production depending on dosing protocol' },
  // Anti-Aging & Longevity
  { name: 'Epitalon', category: 'anti_aging', description: 'Telomerase activator - supports telomere elongation, circadian rhythm, and cellular longevity' },
  { name: 'Humanin', category: 'anti_aging', description: 'Mitochondria-derived peptide - protects against neurodegeneration, diabetes, and cellular aging' },
  { name: 'SS-31 (Elamipretide)', category: 'anti_aging', description: 'Mitochondria-targeting peptide - reduces oxidative stress and improves mitochondrial function' },
  { name: 'FOXO4-DRI', category: 'anti_aging', description: 'Senolytic peptide - selectively induces apoptosis in senescent cells to support tissue rejuvenation' },
  { name: 'GHK-Cu', category: 'anti_aging', description: 'Copper peptide complex - promotes collagen synthesis, wound healing, and skin regeneration' },
  // Cosmetic Peptides
  { name: 'Acetyl Hexapeptide-8 (Argireline)', category: 'anti_aging', description: 'Topical peptide - reduces expression lines by inhibiting neuromuscular signaling at the skin level' },
  { name: 'Palmitoyl Tripeptide-1', category: 'anti_aging', description: 'Collagen-stimulating cosmetic peptide - reduces wrinkles and improves skin elasticity' },
  { name: 'Palmitoyl Tetrapeptide-7', category: 'anti_aging', description: 'Anti-inflammatory cosmetic peptide - reduces skin puffiness and age-related degradation' },
  { name: 'Matrixyl 3000', category: 'anti_aging', description: 'Combination of Palmitoyl Tripeptide-1 and Palmitoyl Tetrapeptide-7 - synergistic collagen support' },
  { name: 'SNAP-8', category: 'anti_aging', description: 'Extended Argireline analog - potent topical anti-wrinkle peptide targeting expression lines' },
  // Immune & Antimicrobial
  { name: 'Defensins', category: 'immune', description: 'Endogenous antimicrobial peptides - protect against bacterial, fungal, and viral pathogens' },
  { name: 'Cathelicidins', category: 'immune', description: 'Host defense peptides - broad antimicrobial and immunomodulatory activity in innate immunity' },
  // Sleep
  { name: 'DSIP (Delta Sleep-Inducing Peptide)', category: 'sleep', description: 'Hypothalamic neuropeptide - promotes deep slow-wave sleep and regulates stress hormones' },
  // Melanocortin
  { name: 'Melanotan II', category: 'performance', description: 'Melanocortin agonist - increases skin pigmentation, libido, and has fat loss properties' },
  { name: 'Melanotan I', category: 'anti_aging', description: 'Alpha-MSH analog - stimulates melanogenesis for UV-protective skin tanning' },
  // Thymic
  { name: 'Thymulin', category: 'immune', description: 'Thymus-derived hormone peptide - supports T-cell differentiation and immune maturation' },
  { name: 'Thymopentin', category: 'immune', description: 'Thymopoietin fragment - modulates immune response and T-lymphocyte activity' },
  // Hormonal & Neuropeptides
  { name: 'Oxytocin (peptide hormone)', category: 'cognition', description: 'Social bonding hormone - promotes trust, reduces anxiety, and supports emotional well-being' },
  { name: 'Vasoactive Intestinal Peptide (VIP)', category: 'immune', description: 'Neuropeptide - regulates immune function, gut motility, and has anti-inflammatory effects' },
  { name: 'Neuropeptide Y', category: 'cognition', description: 'Abundant brain peptide - regulates appetite, stress response, circadian rhythm, and mood' },
  { name: 'Substance P', category: 'cognition', description: 'Neuropeptide involved in pain transmission, mood regulation, and inflammatory signaling' },
  { name: 'Beta-endorphin', category: 'cognition', description: 'Endogenous opioid peptide - mediates analgesia, euphoria, and stress-induced pain relief' },
  { name: 'Alpha-MSH', category: 'metabolism', description: 'Melanocyte-stimulating hormone - regulates appetite, inflammation, and skin pigmentation' },
  { name: 'Beta-MSH', category: 'metabolism', description: 'Melanocortin peptide - involved in energy homeostasis and body weight regulation' },
  { name: 'Delta-opioid peptides', category: 'cognition', description: 'Endogenous opioid ligands - modulate pain, mood, and cardiovascular function' },
  { name: 'Enkephalins', category: 'cognition', description: 'Pentapeptide opioids - regulate pain, stress response, and emotional processing' },
  { name: 'Dynorphins', category: 'cognition', description: 'Kappa-opioid peptides - modulate pain, dysphoria, and neuroendocrine function' },
  { name: 'Gastrin-releasing peptide', category: 'metabolism', description: 'Gut-brain peptide - regulates gastrin secretion, appetite, and smooth muscle contraction' },
  { name: 'Neurotensin', category: 'cognition', description: 'Neuropeptide - modulates dopamine signaling, body temperature, and pain perception' },
  { name: 'Bombesin', category: 'metabolism', description: 'Gut peptide - stimulates gastrin release, regulates satiety and smooth muscle activity' },
  { name: 'Bradykinin', category: 'recovery', description: 'Vasoactive peptide - mediates inflammation, pain, and blood pressure regulation' },
  { name: 'Angiotensin fragments', category: 'performance', description: 'Renin-angiotensin system peptides - regulate blood pressure, fluid balance, and cardiovascular function' },
  { name: 'Calcitonin gene-related peptide (CGRP)', category: 'recovery', description: 'Neuropeptide - potent vasodilator involved in migraine pathophysiology and pain modulation' },
  { name: 'Adrenomedullin', category: 'performance', description: 'Vasodilatory peptide - regulates blood pressure, angiogenesis, and has cardioprotective effects' },
  { name: 'Pancreatic polypeptide', category: 'metabolism', description: 'Gut hormone - regulates appetite, gastric emptying, and pancreatic enzyme secretion' },
  { name: 'Peptide YY', category: 'metabolism', description: 'Satiety peptide - released after meals to reduce appetite and slow gastric emptying' },
  { name: 'Neuropeptide FF', category: 'cognition', description: 'Opioid-modulating neuropeptide - involved in pain, opioid tolerance, and cardiovascular regulation' },
  { name: 'Neuropeptide W', category: 'cognition', description: 'Hypothalamic peptide - regulates food intake, stress response, and pain sensitivity' },
  { name: 'Urocortin', category: 'cognition', description: 'CRF-related peptide - regulates stress response, anxiety, appetite, and cardiac function' },
  { name: 'Galanin', category: 'cognition', description: 'Neuropeptide - modulates pain, mood, cognition, and neuroendocrine secretion' },
  { name: 'Somatostatin', category: 'metabolism', description: 'Inhibitory peptide - suppresses GH, insulin, glucagon, and other hormonal secretions' },
  { name: 'Vasopressin', category: 'cognition', description: 'Antidiuretic hormone - regulates water retention, blood pressure, and social memory' },
  { name: 'Oxytocin analogs', category: 'cognition', description: 'Modified oxytocin peptides - enhanced selectivity for social bonding and anxiolytic effects' },
  { name: 'Prolactin-releasing peptide', category: 'cognition', description: 'Hypothalamic peptide - regulates prolactin secretion and feeding behavior' },
  { name: 'Endothelin peptides', category: 'performance', description: 'Vasoconstrictor peptides - regulate vascular tone, cardiac function, and blood pressure' },
  { name: 'Neuropeptide S', category: 'cognition', description: 'Anxiolytic neuropeptide - promotes wakefulness, reduces anxiety, and modulates memory' },
  { name: 'CNP (C-type natriuretic peptide)', category: 'performance', description: 'Natriuretic peptide - promotes vasodilation, bone growth, and cardiac function regulation' },
  { name: 'ANP (atrial natriuretic peptide)', category: 'performance', description: 'Heart-derived hormone - reduces blood pressure by promoting sodium excretion and vasodilation' },
  { name: 'BNP (brain natriuretic peptide)', category: 'performance', description: 'Cardiac stress marker - regulates fluid balance, blood pressure, and ventricular function' },
  { name: 'Thyrotropin-releasing hormone (TRH)', category: 'metabolism', description: 'Hypothalamic tripeptide - stimulates TSH and prolactin release, has neuroprotective properties' },
  { name: 'Gonadotropin-releasing hormone (GnRH)', category: 'performance', description: 'Master reproductive hormone - controls FSH and LH release from the pituitary gland' },
  { name: 'Growth hormone–releasing hormone (GHRH)', category: 'performance', description: 'Hypothalamic peptide - primary stimulator of growth hormone synthesis and release' },
  { name: 'Insulin (peptide hormone)', category: 'metabolism', description: 'Pancreatic hormone - regulates blood glucose, promotes anabolism and nutrient storage' },
  { name: 'Glucagon', category: 'metabolism', description: 'Counter-regulatory hormone - raises blood glucose by stimulating hepatic glycogenolysis' },
  { name: 'Amylin', category: 'metabolism', description: 'Co-secreted with insulin - regulates gastric emptying, glucagon suppression, and satiety' },
  { name: 'Calcitonin', category: 'anti_aging', description: 'Thyroid-derived peptide - regulates calcium homeostasis and inhibits osteoclast activity' },
  { name: 'Parathyroid hormone fragments', category: 'anti_aging', description: 'PTH-derived peptides - regulate bone remodeling and calcium metabolism' },
  { name: 'Orexin A', category: 'sleep', description: 'Wakefulness-promoting neuropeptide - regulates arousal, appetite, and energy metabolism' },
  { name: 'Orexin B', category: 'sleep', description: 'Hypothalamic neuropeptide - promotes wakefulness and regulates feeding behavior' },
  { name: 'Neuropeptide B', category: 'cognition', description: 'Neuropeptide - activates NPBWR receptors involved in stress, pain, and hormonal regulation' },
  { name: 'Neuropeptide Y fragments', category: 'cognition', description: 'Truncated NPY analogs - selectively target NPY receptor subtypes for appetite and anxiety modulation' },
  { name: 'VIP analogs', category: 'immune', description: 'Modified VIP peptides - enhanced stability and anti-inflammatory or bronchodilatory effects' },
  { name: 'PACAP (pituitary adenylate cyclase-activating polypeptide)', category: 'cognition', description: 'Neuropeptide - neuroprotective, regulates GH release, and modulates stress and circadian rhythms' },
  { name: 'Substance P analogs', category: 'cognition', description: 'Modified substance P peptides - used to study or modulate pain and neuroinflammation' },
  { name: 'Neurokinin A', category: 'cognition', description: 'Tachykinin peptide - involved in pain transmission, smooth muscle contraction, and neuroinflammation' },
  { name: 'Neurokinin B', category: 'cognition', description: 'Tachykinin neuropeptide - regulates GnRH pulsatility and reproductive hormone signaling' },
  { name: 'Kisspeptin analogs', category: 'performance', description: 'Modified kisspeptin peptides - used to study or enhance reproductive hormone regulation' },
  { name: 'Urotensin II', category: 'performance', description: 'Potent vasoconstrictor peptide - regulates cardiovascular tone and cardiac contractility' },
  { name: 'Endothelin-1', category: 'performance', description: 'Most potent endogenous vasoconstrictor - regulates vascular smooth muscle and blood pressure' },
  { name: 'Endothelin-2', category: 'performance', description: 'Endothelin isoform - expressed in gut and ovaries, regulates local vascular and reproductive function' },
  { name: 'Endothelin-3', category: 'performance', description: 'Endothelin isoform - involved in neural crest development and enteric nervous system formation' },
];

export default function PeptideLibrary() {
  const urlParams = new URLSearchParams(window.location.search);
  const categoryParam = urlParams.get('category') || 'all';

  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState(categoryParam);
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
    <div className="min-h-screen bg-slate-950">
      <div className="max-w-5xl mx-auto px-4 py-8">
        <Link to={createPageUrl('Home')} className="inline-flex items-center gap-2 text-slate-600 hover:text-slate-900 mb-6">
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Dashboard</span>
        </Link>

        <div className="mb-8">
          <h1 className="text-2xl font-semibold text-slate-100 mb-2">Peptide Library</h1>
          <p className="text-slate-400">Research-backed information on popular peptides</p>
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
                    ? "bg-teal-500 text-white"
                    : "bg-slate-800 text-slate-400 hover:bg-slate-700 border border-slate-700"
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
              className="bg-slate-900 rounded-2xl p-6 border border-slate-800 text-left hover:border-slate-700 hover:shadow-lg transition-all hover:-translate-y-1"
            >
              <div className="flex items-start justify-between mb-3">
                <div className="p-2 bg-slate-800 rounded-lg">
                  <Beaker className="w-5 h-5 text-slate-400" />
                </div>
                <Badge 
                  variant="outline" 
                  className={cn("capitalize", categoryColors[peptide.category])}
                >
                  {peptide.category?.replace('_', ' ')}
                </Badge>
              </div>
              <h3 className="font-semibold text-slate-200 mb-2">{peptide.name}</h3>
              <p className="text-sm text-slate-400 line-clamp-2">{peptide.description}</p>
              <div className="flex items-center gap-1 mt-4 text-sm text-slate-500">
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