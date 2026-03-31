import { useState, useEffect, useCallback } from "react";
import { base44 } from "@/api/base44Client";
import { Heart } from "lucide-react";

const goalColors = {
  "Recovery":        "text-emerald-400 bg-emerald-500/10 border-emerald-500/20",
  "Performance":     "text-blue-400 bg-blue-500/10 border-blue-500/20",
  "Fat Loss":        "text-orange-400 bg-orange-500/10 border-orange-500/20",
  "Sleep":           "text-purple-400 bg-purple-500/10 border-purple-500/20",
  "Cognitive":       "text-cyan-400 bg-cyan-500/10 border-cyan-500/20",
  "Anti-Aging":      "text-pink-400 bg-pink-500/10 border-pink-500/20",
  "Hormonal":        "text-yellow-400 bg-yellow-500/10 border-yellow-500/20",
  "General Wellness":"text-gray-400 bg-gray-500/10 border-gray-500/20",
};

const levelColors = {
  "Beginner":    "text-emerald-400",
  "Intermediate":"text-yellow-400",
  "Advanced":    "text-red-400",
};

const goals = ["All", "Recovery", "Performance", "Fat Loss", "Sleep", "Cognitive", "Anti-Aging", "Hormonal", "General Wellness"];

// Persist liked stack IDs in localStorage
function getLikedIds() {
  try { return new Set(JSON.parse(localStorage.getItem("liked_stacks") || "[]")); }
  catch { return new Set(); }
}
function saveLikedIds(set) {
  localStorage.setItem("liked_stacks", JSON.stringify([...set]));
}

function Badge({ children, className = "" }) {
  return <span className={`text-xs px-2.5 py-0.5 rounded-full font-medium border ${className}`}>{children}</span>;
}

function LikeButton({ stack, likedIds, onLike, size = "md" }) {
  const liked = likedIds.has(stack.id);
  const isLg = size === "lg";
  return (
    <button
      onClick={e => { e.stopPropagation(); onLike(stack); }}
      className={`flex items-center gap-1.5 transition ${liked ? "text-rose-400" : "text-gray-500 hover:text-rose-400"}`}
    >
      <Heart className={`${isLg ? "w-5 h-5" : "w-3.5 h-3.5"} ${liked ? "fill-rose-400" : ""} transition`} />
      <span className={isLg ? "text-sm font-semibold" : "text-xs"}>{stack.likes || 0}</span>
    </button>
  );
}

function StackModal({ stack, onClose, onClone, likedIds, onLike }) {
  const [cloned, setCloned] = useState(false);
  const [cloning, setCloning] = useState(false);

  const handleClone = async () => {
    setCloning(true);
    await onClone(stack);
    setCloning(false);
    setCloned(true);
  };

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-end sm:items-center justify-center p-0 sm:p-4" onClick={onClose}>
      <div className="bg-gray-900 border border-gray-800 rounded-t-3xl sm:rounded-2xl w-full sm:max-w-lg max-h-[92vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
        <div className="flex justify-center pt-3 pb-1 sm:hidden">
          <div className="w-10 h-1 bg-gray-700 rounded-full" />
        </div>
        <div className="p-5">
          <div className="flex items-start justify-between mb-3">
            <div className="flex-1">
              <div className="flex items-center gap-2 flex-wrap mb-1">
                {stack.is_featured && <span className="text-amber-400 text-sm">⭐</span>}
                <h2 className="text-white font-bold text-xl">{stack.title}</h2>
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                <Badge className={goalColors[stack.goal]}>{stack.goal}</Badge>
                <span className={`text-xs font-semibold ${levelColors[stack.experience_level]}`}>{stack.experience_level}</span>
                {stack.cycle_length && <span className="text-gray-500 text-xs">⏱ {stack.cycle_length}</span>}
              </div>
            </div>
            <button onClick={onClose} className="text-gray-600 hover:text-white text-2xl leading-none ml-3">×</button>
          </div>

          <div className="bg-gray-800 rounded-xl p-4 mb-4">
            <p className="text-gray-500 text-xs uppercase tracking-wider mb-2">Peptides</p>
            <div className="flex flex-wrap gap-2">
              {stack.peptides?.map((p, i) => (
                <span key={i} className="bg-cyan-500/10 border border-cyan-500/20 text-cyan-400 text-sm px-3 py-1 rounded-full font-medium">{p}</span>
              ))}
            </div>
          </div>

          {stack.dosages && (
            <div className="bg-gray-800 rounded-xl p-4 mb-4">
              <p className="text-gray-500 text-xs uppercase tracking-wider mb-2">Dosage Protocol</p>
              <p className="text-gray-300 text-sm leading-relaxed whitespace-pre-line">{stack.dosages}</p>
            </div>
          )}

          {stack.frequency && (
            <div className="flex items-center gap-2 mb-4">
              <span className="text-gray-500 text-xs">Frequency:</span>
              <span className="text-gray-300 text-sm">{stack.frequency}</span>
            </div>
          )}

          {stack.description && (
            <div className="mb-4">
              <p className="text-gray-500 text-xs uppercase tracking-wider mb-2">About this stack</p>
              <p className="text-gray-300 text-sm leading-relaxed">{stack.description}</p>
            </div>
          )}

          {stack.results && (
            <div className="bg-emerald-500/5 border border-emerald-500/20 rounded-xl p-4 mb-5">
              <p className="text-emerald-400 text-xs uppercase tracking-wider mb-2">📈 Results Reported</p>
              <p className="text-gray-300 text-sm leading-relaxed">{stack.results}</p>
            </div>
          )}

          <div className="flex items-center gap-6 mb-5">
            <LikeButton stack={stack} likedIds={likedIds} onLike={onLike} size="lg" />
            <div className="text-center">
              <p className="text-white font-bold text-lg">{stack.clone_count || 0}</p>
              <p className="text-gray-500 text-xs">Clones</p>
            </div>
            <div>
              <p className="text-gray-400 text-sm font-medium">by {stack.author_display || "Anonymous"}</p>
              <p className="text-gray-600 text-xs">Author</p>
            </div>
          </div>

          {stack.tags?.length > 0 && (
            <div className="flex flex-wrap gap-1.5 mb-5">
              {stack.tags.map((t, i) => <span key={i} className="bg-gray-800 text-gray-500 text-xs px-2.5 py-0.5 rounded-full">#{t}</span>)}
            </div>
          )}

          <button onClick={handleClone} disabled={cloning || cloned}
            className={`w-full font-bold py-3.5 rounded-xl text-sm transition ${cloned ? "bg-emerald-500 text-black" : "bg-cyan-500 hover:bg-cyan-400 text-gray-950"} disabled:opacity-70`}>
            {cloned ? "✓ Added to My Blends!" : cloning ? "Cloning..." : "Clone Stack → Add to My Blends"}
          </button>
          <p className="text-gray-700 text-xs text-center mt-2">For research purposes only. Consult a physician before use.</p>
        </div>
      </div>
    </div>
  );
}

function SubmitModal({ onClose, onSubmit }) {
  const [form, setForm] = useState({
    title: "", goal: "Recovery", peptides: "", dosages: "", cycle_length: "",
    frequency: "", description: "", results: "", experience_level: "Beginner",
    author_display: "", tags: "",
  });
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);

  const submit = async () => {
    if (!form.title || !form.peptides) return;
    setLoading(true);
    await onSubmit({
      ...form,
      peptides: form.peptides.split(",").map(s => s.trim()).filter(Boolean),
      tags: form.tags ? form.tags.split(",").map(s => s.trim().toLowerCase()).filter(Boolean) : [],
      author_display: form.author_display || "Anonymous",
      likes: 0,
      clone_count: 0,
      status: "Pending",
      is_featured: false,
    });
    setLoading(false);
    setDone(true);
  };

  if (done) return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-gray-900 border border-gray-800 rounded-2xl p-8 text-center max-w-sm w-full" onClick={e => e.stopPropagation()}>
        <p className="text-5xl mb-4">🚀</p>
        <p className="text-white font-bold text-lg mb-1">Stack Submitted!</p>
        <p className="text-gray-400 text-sm mb-5">It'll be reviewed and published shortly.</p>
        <button onClick={onClose} className="bg-gray-800 hover:bg-gray-700 text-gray-300 px-6 py-2.5 rounded-xl text-sm font-semibold">Done</button>
      </div>
    </div>
  );

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-end sm:items-center justify-center p-0 sm:p-4" onClick={onClose}>
      <div className="bg-gray-900 border border-gray-800 rounded-t-3xl sm:rounded-2xl w-full sm:max-w-lg max-h-[92vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
        <div className="flex justify-center pt-3 pb-1 sm:hidden"><div className="w-10 h-1 bg-gray-700 rounded-full" /></div>
        <div className="p-5">
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-white font-bold text-lg">Share Your Stack</h2>
            <button onClick={onClose} className="text-gray-600 hover:text-white text-2xl leading-none">×</button>
          </div>

          <div className="space-y-3">
            <div>
              <label className="text-gray-400 text-xs block mb-1">Stack Name *</label>
              <input value={form.title} onChange={e => setForm(f => ({...f, title: e.target.value}))} placeholder="e.g. My Recovery Protocol"
                className="w-full bg-gray-800 border border-gray-700 rounded-xl px-4 py-2.5 text-white placeholder-gray-600 text-sm focus:outline-none focus:border-cyan-500" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-gray-400 text-xs block mb-1">Goal *</label>
                <select value={form.goal} onChange={e => setForm(f => ({...f, goal: e.target.value}))}
                  className="w-full bg-gray-800 border border-gray-700 rounded-xl px-4 py-2.5 text-white text-sm focus:outline-none focus:border-cyan-500">
                  {goals.filter(g => g !== "All").map(g => <option key={g}>{g}</option>)}
                </select>
              </div>
              <div>
                <label className="text-gray-400 text-xs block mb-1">Experience Level *</label>
                <select value={form.experience_level} onChange={e => setForm(f => ({...f, experience_level: e.target.value}))}
                  className="w-full bg-gray-800 border border-gray-700 rounded-xl px-4 py-2.5 text-white text-sm focus:outline-none focus:border-cyan-500">
                  {["Beginner","Intermediate","Advanced"].map(l => <option key={l}>{l}</option>)}
                </select>
              </div>
            </div>
            <div>
              <label className="text-gray-400 text-xs block mb-1">Peptides * <span className="text-gray-600">(comma separated)</span></label>
              <input value={form.peptides} onChange={e => setForm(f => ({...f, peptides: e.target.value}))} placeholder="BPC-157, TB-500, CJC-1295"
                className="w-full bg-gray-800 border border-gray-700 rounded-xl px-4 py-2.5 text-white placeholder-gray-600 text-sm focus:outline-none focus:border-cyan-500" />
            </div>
            <div>
              <label className="text-gray-400 text-xs block mb-1">Dosage Protocol</label>
              <textarea value={form.dosages} onChange={e => setForm(f => ({...f, dosages: e.target.value}))} rows={2} placeholder="BPC-157: 250mcg 2x/day | TB-500: 2mg 2x/week"
                className="w-full bg-gray-800 border border-gray-700 rounded-xl px-4 py-2.5 text-white placeholder-gray-600 text-sm focus:outline-none focus:border-cyan-500 resize-none" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-gray-400 text-xs block mb-1">Cycle Length</label>
                <input value={form.cycle_length} onChange={e => setForm(f => ({...f, cycle_length: e.target.value}))} placeholder="8 weeks"
                  className="w-full bg-gray-800 border border-gray-700 rounded-xl px-4 py-2.5 text-white placeholder-gray-600 text-sm focus:outline-none focus:border-cyan-500" />
              </div>
              <div>
                <label className="text-gray-400 text-xs block mb-1">Frequency</label>
                <input value={form.frequency} onChange={e => setForm(f => ({...f, frequency: e.target.value}))} placeholder="Daily, EOD"
                  className="w-full bg-gray-800 border border-gray-700 rounded-xl px-4 py-2.5 text-white placeholder-gray-600 text-sm focus:outline-none focus:border-cyan-500" />
              </div>
            </div>
            <div>
              <label className="text-gray-400 text-xs block mb-1">About This Stack</label>
              <textarea value={form.description} onChange={e => setForm(f => ({...f, description: e.target.value}))} rows={3} placeholder="What is this stack for? Why did you design it this way?"
                className="w-full bg-gray-800 border border-gray-700 rounded-xl px-4 py-2.5 text-white placeholder-gray-600 text-sm focus:outline-none focus:border-cyan-500 resize-none" />
            </div>
            <div>
              <label className="text-gray-400 text-xs block mb-1">Results You Experienced</label>
              <textarea value={form.results} onChange={e => setForm(f => ({...f, results: e.target.value}))} rows={2} placeholder="What did you notice? Timeline of effects?"
                className="w-full bg-gray-800 border border-gray-700 rounded-xl px-4 py-2.5 text-white placeholder-gray-600 text-sm focus:outline-none focus:border-cyan-500 resize-none" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-gray-400 text-xs block mb-1">Display Name</label>
                <input value={form.author_display} onChange={e => setForm(f => ({...f, author_display: e.target.value}))} placeholder="Anonymous"
                  className="w-full bg-gray-800 border border-gray-700 rounded-xl px-4 py-2.5 text-white placeholder-gray-600 text-sm focus:outline-none focus:border-cyan-500" />
              </div>
              <div>
                <label className="text-gray-400 text-xs block mb-1">Tags</label>
                <input value={form.tags} onChange={e => setForm(f => ({...f, tags: e.target.value}))} placeholder="recovery, injury"
                  className="w-full bg-gray-800 border border-gray-700 rounded-xl px-4 py-2.5 text-white placeholder-gray-600 text-sm focus:outline-none focus:border-cyan-500" />
              </div>
            </div>
          </div>

          <div className="flex gap-3 mt-5">
            <button onClick={onClose} className="flex-1 bg-gray-800 hover:bg-gray-700 text-gray-300 font-semibold py-3 rounded-xl text-sm">Cancel</button>
            <button onClick={submit} disabled={loading || !form.title || !form.peptides}
              className="flex-1 bg-cyan-500 hover:bg-cyan-400 disabled:opacity-40 text-gray-950 font-bold py-3 rounded-xl text-sm transition">
              {loading ? "Submitting..." : "Submit Stack"}
            </button>
          </div>
          <p className="text-gray-700 text-xs text-center mt-3">Submissions are reviewed before publishing. For research purposes only.</p>
        </div>
      </div>
    </div>
  );
}

function StackCard({ stack, onClick, likedIds, onLike }) {
  const liked = likedIds.has(stack.id);
  return (
    <div onClick={onClick} className="bg-gray-900 border border-gray-800 hover:border-gray-700 rounded-2xl p-4 cursor-pointer transition group">
      <div className="flex items-start justify-between mb-2">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5 mb-1">
            {stack.is_featured && <span className="text-amber-400 text-xs">⭐</span>}
            <h3 className="text-white font-semibold text-sm group-hover:text-cyan-400 transition truncate">{stack.title}</h3>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <Badge className={goalColors[stack.goal]}>{stack.goal}</Badge>
            <span className={`text-xs font-medium ${levelColors[stack.experience_level]}`}>{stack.experience_level}</span>
          </div>
        </div>
        <div className="ml-2 flex-shrink-0 flex flex-col items-end gap-1">
          <LikeButton stack={stack} likedIds={likedIds} onLike={onLike} />
          <p className="text-gray-600 text-xs">🔁 {stack.clone_count || 0}</p>
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5 mb-2">
        {stack.peptides?.slice(0, 4).map((p, i) => (
          <span key={i} className="bg-gray-800 text-gray-300 text-xs px-2 py-0.5 rounded-full">{p}</span>
        ))}
        {stack.peptides?.length > 4 && <span className="text-gray-600 text-xs px-2 py-0.5">+{stack.peptides.length - 4} more</span>}
      </div>

      {stack.description && (
        <p className="text-gray-500 text-xs leading-relaxed line-clamp-2">{stack.description}</p>
      )}

      {stack.cycle_length && (
        <p className="text-gray-600 text-xs mt-2">⏱ {stack.cycle_length} · {stack.frequency}</p>
      )}
    </div>
  );
}

export default function CommunityStacks() {
  const [stacks, setStacks]         = useState([]);
  const [loading, setLoading]       = useState(true);
  const [selected, setSelected]     = useState(null);
  const [showSubmit, setShowSubmit] = useState(false);
  const [goalFilter, setGoalFilter] = useState("All");
  const [levelFilter, setLevelFilter] = useState("All");
  const [search, setSearch]         = useState("");
  const [likedIds, setLikedIds]     = useState(() => getLikedIds());

  useEffect(() => {
    base44.entities.CommunityStack.filter({ status: "Approved" })
      .then(data => { setStacks(data); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  const handleLike = useCallback(async (stack) => {
    const alreadyLiked = likedIds.has(stack.id);
    const newCount = alreadyLiked
      ? Math.max(0, (stack.likes || 0) - 1)
      : (stack.likes || 0) + 1;

    // Optimistic update
    const newLikedIds = new Set(likedIds);
    if (alreadyLiked) newLikedIds.delete(stack.id);
    else newLikedIds.add(stack.id);
    setLikedIds(newLikedIds);
    saveLikedIds(newLikedIds);

    setStacks(prev => prev.map(s => s.id === stack.id ? { ...s, likes: newCount } : s));
    if (selected?.id === stack.id) setSelected(s => ({ ...s, likes: newCount }));

    await base44.entities.CommunityStack.update(stack.id, { likes: newCount });
  }, [likedIds, selected]);

  const handleClone = async (stack) => {
    await base44.entities.Blend.create({
      name: stack.title,
      peptides: stack.peptides,
      is_preset: false,
      use_count: 0,
      notes: `Cloned from Community: ${stack.description || ""}`.trim(),
    });
    const newCount = (stack.clone_count || 0) + 1;
    await base44.entities.CommunityStack.update(stack.id, { clone_count: newCount });
    setStacks(prev => prev.map(s => s.id === stack.id ? { ...s, clone_count: newCount } : s));
  };

  const handleSubmit = async (data) => {
    await base44.entities.CommunityStack.create(data);
  };

  const filtered = stacks.filter(s => {
    const q = search.toLowerCase();
    const matchSearch = !q || s.title.toLowerCase().includes(q) ||
      s.peptides?.some(p => p.toLowerCase().includes(q)) ||
      s.description?.toLowerCase().includes(q);
    const matchGoal  = goalFilter === "All" || s.goal === goalFilter;
    const matchLevel = levelFilter === "All" || s.experience_level === levelFilter;
    return matchSearch && matchGoal && matchLevel;
  });

  const featured = filtered.filter(s => s.is_featured);
  const rest     = filtered.filter(s => !s.is_featured);

  return (
    <div className="min-h-screen bg-gray-950 text-white">
      <div className="sticky top-0 z-10 bg-gray-950/90 backdrop-blur border-b border-gray-800 px-4 py-4">
        <div className="max-w-2xl mx-auto">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <span className="text-xl">🧬</span>
              <h1 className="text-lg font-bold">Community Stacks</h1>
              {!loading && <span className="text-gray-600 text-xs">{stacks.length} stacks</span>}
            </div>
            <button onClick={() => setShowSubmit(true)}
              className="bg-cyan-500 hover:bg-cyan-400 text-gray-950 font-bold px-4 py-2 rounded-xl text-sm transition">
              + Share Stack
            </button>
          </div>
          <input type="text" placeholder="Search stacks or peptides..." value={search} onChange={e => setSearch(e.target.value)}
            className="w-full bg-gray-800 border border-gray-700 rounded-xl px-4 py-2.5 text-white placeholder-gray-500 text-sm focus:outline-none focus:border-cyan-500 transition" />
        </div>
      </div>

      <div className="max-w-2xl mx-auto px-4 py-5">
        <div className="flex gap-2 overflow-x-auto pb-1 mb-3">
          {goals.map(g => (
            <button key={g} onClick={() => setGoalFilter(g)}
              className={`flex-shrink-0 px-3 py-1.5 rounded-full text-xs font-medium transition ${goalFilter === g ? "bg-cyan-500 text-gray-950" : "bg-gray-800 text-gray-400 hover:bg-gray-700"}`}>
              {g}
            </button>
          ))}
        </div>

        <div className="flex gap-2 mb-5">
          {["All","Beginner","Intermediate","Advanced"].map(l => (
            <button key={l} onClick={() => setLevelFilter(l)}
              className={`flex-shrink-0 px-3 py-1.5 rounded-full text-xs font-medium transition ${levelFilter === l ? "bg-gray-700 text-white" : "bg-gray-900 text-gray-500 hover:text-gray-300 border border-gray-800"}`}>
              {l}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 gap-3">
            <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-cyan-500" />
            <p className="text-gray-500 text-sm">Loading community stacks...</p>
          </div>
        ) : (
          <div className="space-y-3">
            {featured.length > 0 && (
              <>
                <p className="text-xs text-amber-400 font-semibold uppercase tracking-wider">⭐ Featured</p>
                {featured.map(s => <StackCard key={s.id} stack={s} onClick={() => setSelected(s)} likedIds={likedIds} onLike={handleLike} />)}
                {rest.length > 0 && <p className="text-xs text-gray-500 font-semibold uppercase tracking-wider pt-2">All Stacks</p>}
              </>
            )}
            {rest.map(s => <StackCard key={s.id} stack={s} onClick={() => setSelected(s)} likedIds={likedIds} onLike={handleLike} />)}
            {filtered.length === 0 && (
              <div className="text-center py-16 text-gray-600">
                <p className="text-4xl mb-3">🔍</p>
                <p>No stacks match your filters.</p>
                <button onClick={() => setShowSubmit(true)} className="mt-4 text-cyan-400 text-sm hover:underline">Be the first to share one →</button>
              </div>
            )}
          </div>
        )}

        <div className="mt-6 bg-gray-900 border border-gray-800 rounded-xl px-4 py-3 flex gap-2.5">
          <span className="text-amber-400 text-sm mt-0.5">⚠️</span>
          <p className="text-gray-600 text-xs leading-relaxed">Community stacks are shared for informational purposes only. Not medical advice. Always consult a physician.</p>
        </div>
      </div>

      {selected && <StackModal stack={selected} onClose={() => setSelected(null)} onClone={handleClone} likedIds={likedIds} onLike={handleLike} />}
      {showSubmit && <SubmitModal onClose={() => setShowSubmit(false)} onSubmit={handleSubmit} />}
    </div>
  );
}