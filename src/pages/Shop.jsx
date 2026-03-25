import { useState, useEffect } from "react";

const FUNCTIONS_BASE = "https://developer-b270d036.base44.app/functions";
const REFERRAL_BASE = "https://developer-b270d036.base44.app/functions";

async function fetchVendors() {
  const res = await fetch(`${FUNCTIONS_BASE}/getVendors`);
  if (!res.ok) return { vendors: [], reviews: [] };
  return res.json();
}

async function submitReview(data) {
  const res = await fetch(`${FUNCTIONS_BASE}/submitReview`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  return res.ok;
}

async function trackVendorClick(vendor_id, vendor_name) {
  try {
    await fetch(`${REFERRAL_BASE}/getReferral`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "track_click", vendor_id, vendor_name, source_page: "Shop" }),
    });
  } catch (_) {}
}

const priceColor = { "$": "text-emerald-400", "$$": "text-yellow-400", "$$$": "text-red-400" };
const priceLabel = { "$": "Budget", "$$": "Mid-Range", "$$$": "Premium" };

function StarDisplay({ rating, size = "text-base" }) {
  return (
    <div className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((s) => (
        <span key={s} className={`${size} ${s <= Math.round(rating) ? "text-amber-400" : "text-gray-700"}`}>★</span>
      ))}
      <span className="text-gray-400 text-xs ml-1">{Number(rating).toFixed(1)}</span>
    </div>
  );
}

function StarPicker({ value, onChange }) {
  const [hovered, setHovered] = useState(0);
  return (
    <div className="flex gap-0.5">
      {[1, 2, 3, 4, 5].map((s) => (
        <span key={s}
          className={`text-2xl cursor-pointer transition ${s <= (hovered || value) ? "text-amber-400" : "text-gray-700"}`}
          onMouseEnter={() => setHovered(s)}
          onMouseLeave={() => setHovered(0)}
          onClick={() => onChange(s)}>★</span>
      ))}
    </div>
  );
}

function Badge({ children, color = "gray" }) {
  const colors = {
    gray: "bg-gray-800 text-gray-400",
    emerald: "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20",
    amber: "bg-amber-500/10 text-amber-400 border border-amber-500/20",
    blue: "bg-blue-500/10 text-blue-400 border border-blue-500/20",
    cyan: "bg-cyan-500/10 text-cyan-400 border border-cyan-500/20",
  };
  return <span className={`text-xs px-2.5 py-0.5 rounded-full font-medium ${colors[color]}`}>{children}</span>;
}

function ReviewForm({ vendor, onClose }) {
  const [form, setForm] = useState({ rating: 0, title: "", body: "", reviewer_name: "", peptides_purchased: "", pros: "", cons: "", would_recommend: true });
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);

  const submit = async () => {
    if (!form.rating || !form.body.trim()) return;
    setLoading(true);
    await submitReview({
      vendor_id: vendor.id,
      vendor_name: vendor.name,
      rating: form.rating,
      title: form.title,
      body: form.body,
      reviewer_name: form.reviewer_name || "Anonymous",
      peptides_purchased: form.peptides_purchased ? form.peptides_purchased.split(",").map(s => s.trim()).filter(Boolean) : [],
      pros: form.pros ? form.pros.split(",").map(s => s.trim()).filter(Boolean) : [],
      cons: form.cons ? form.cons.split(",").map(s => s.trim()).filter(Boolean) : [],
      would_recommend: form.would_recommend,
    });
    setLoading(false);
    setDone(true);
  };

  if (done) return (
    <div className="text-center py-10">
      <div className="text-5xl mb-4">🎉</div>
      <p className="text-white font-bold text-lg">Review submitted!</p>
      <p className="text-gray-400 text-sm mt-1 mb-5">It'll show up after approval.</p>
      <button onClick={onClose} className="bg-gray-800 hover:bg-gray-700 text-gray-300 px-6 py-2 rounded-xl text-sm">Close</button>
    </div>
  );

  return (
    <div>
      <h3 className="text-white font-bold text-lg mb-5">Review {vendor.name}</h3>
      <div className="mb-4">
        <label className="text-gray-400 text-xs block mb-2">Your Rating *</label>
        <StarPicker value={form.rating} onChange={r => setForm(f => ({ ...f, rating: r }))} />
      </div>
      {[["Title", "title", "Great quality, fast shipping"], ["Your name", "reviewer_name", "Anonymous"]].map(([label, key, ph]) => (
        <div key={key} className="mb-3">
          <label className="text-gray-400 text-xs block mb-1">{label}</label>
          <input value={form[key]} onChange={e => setForm(f => ({ ...f, [key]: e.target.value }))} placeholder={ph}
            className="w-full bg-gray-800 border border-gray-700 rounded-xl px-4 py-2.5 text-white placeholder-gray-600 text-sm focus:outline-none focus:border-cyan-500 transition" />
        </div>
      ))}
      <div className="mb-3">
        <label className="text-gray-400 text-xs block mb-1">Your Review *</label>
        <textarea value={form.body} onChange={e => setForm(f => ({ ...f, body: e.target.value }))} rows={4} placeholder="Share your experience with this vendor..."
          className="w-full bg-gray-800 border border-gray-700 rounded-xl px-4 py-2.5 text-white placeholder-gray-600 text-sm focus:outline-none focus:border-cyan-500 transition resize-none" />
      </div>
      <div className="mb-3">
        <label className="text-gray-400 text-xs block mb-1">Peptides Purchased <span className="text-gray-600">(comma separated)</span></label>
        <input value={form.peptides_purchased} onChange={e => setForm(f => ({ ...f, peptides_purchased: e.target.value }))} placeholder="BPC-157, TB-500"
          className="w-full bg-gray-800 border border-gray-700 rounded-xl px-4 py-2.5 text-white placeholder-gray-600 text-sm focus:outline-none focus:border-cyan-500 transition" />
      </div>
      <div className="grid grid-cols-2 gap-3 mb-4">
        {[["Pros", "pros", "Fast shipping, great purity"], ["Cons", "cons", "Limited payment options"]].map(([label, key, ph]) => (
          <div key={key}>
            <label className="text-gray-400 text-xs block mb-1">{label}</label>
            <input value={form[key]} onChange={e => setForm(f => ({ ...f, [key]: e.target.value }))} placeholder={ph}
              className="w-full bg-gray-800 border border-gray-700 rounded-xl px-4 py-2.5 text-white placeholder-gray-600 text-sm focus:outline-none focus:border-cyan-500 transition" />
          </div>
        ))}
      </div>
      <div className="flex items-center gap-3 mb-6">
        <span className="text-gray-400 text-sm">Would recommend?</span>
        {[["Yes", true], ["No", false]].map(([label, val]) => (
          <button key={label} onClick={() => setForm(f => ({ ...f, would_recommend: val }))}
            className={`px-4 py-1.5 rounded-xl text-sm font-medium transition ${form.would_recommend === val ? val ? "bg-emerald-500 text-black" : "bg-red-500 text-white" : "bg-gray-800 text-gray-400 hover:bg-gray-700"}`}>
            {label}
          </button>
        ))}
      </div>
      <div className="flex gap-3">
        <button onClick={onClose} className="flex-1 bg-gray-800 hover:bg-gray-700 text-gray-300 font-semibold py-3 rounded-xl text-sm transition">Cancel</button>
        <button onClick={submit} disabled={loading || !form.rating || !form.body.trim()}
          className="flex-1 bg-cyan-500 hover:bg-cyan-400 disabled:opacity-40 disabled:cursor-not-allowed text-gray-950 font-bold py-3 rounded-xl text-sm transition">
          {loading ? "Submitting..." : "Submit Review"}
        </button>
      </div>
    </div>
  );
}

function VendorModal({ vendor, reviews, onClose }) {
  const [tab, setTab] = useState("info");
  const vendorReviews = reviews.filter(r => r.vendor_id === vendor.id && r.status === "Approved");

  const handleVisit = () => {
    trackVendorClick(vendor.id, vendor.name);
    window.open(vendor.website, "_blank", "noopener,noreferrer");
  };

  return (
    <div className="fixed inset-0 bg-black/75 backdrop-blur-sm z-50 flex items-end sm:items-center justify-center p-0 sm:p-4" onClick={onClose}>
      <div className="bg-gray-900 border border-gray-800 rounded-t-3xl sm:rounded-2xl w-full sm:max-w-lg max-h-[92vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
        <div className="flex justify-center pt-3 pb-1 sm:hidden">
          <div className="w-10 h-1 bg-gray-700 rounded-full" />
        </div>

        <div className="p-5 pb-2">
          <div className="flex items-start justify-between mb-1">
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-white font-bold text-xl">{vendor.name}</h2>
                {vendor.verified && <span className="text-emerald-400 text-lg">✓</span>}
                {vendor.featured && <span className="text-amber-400">⭐</span>}
              </div>
              <p className="text-cyan-400 text-sm mt-0.5">{vendor.website}</p>
            </div>
            <button onClick={onClose} className="text-gray-600 hover:text-white text-2xl leading-none ml-4 transition">×</button>
          </div>

          <div className="flex gap-1 mt-4 bg-gray-800 p-1 rounded-xl">
            {[["Info", "info"], [`Reviews (${vendorReviews.length})`, "reviews"], ["Write Review", "write"]].map(([label, key]) => (
              <button key={key} onClick={() => setTab(key)}
                className={`flex-1 py-2 rounded-lg text-xs font-semibold transition ${tab === key ? "bg-gray-700 text-white" : "text-gray-500 hover:text-gray-300"}`}>
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="px-5 pb-6">
          {tab === "info" && (
            <div>
              <p className="text-gray-300 text-sm leading-relaxed mb-5 mt-2">{vendor.description}</p>

              <div className="grid grid-cols-2 gap-3 mb-5">
                {[
                  ["Rating", <StarDisplay rating={vendor.average_rating} />],
                  ["Price", <span className={`font-bold ${priceColor[vendor.price_range]}`}>{vendor.price_range} <span className="text-gray-500 text-xs font-normal">({priceLabel[vendor.price_range]})</span></span>],
                  ["3rd Party Tested", <span className={vendor.third_party_tested ? "text-emerald-400 font-semibold" : "text-red-400 font-semibold"}>{vendor.third_party_tested ? "✓ Yes" : "✗ No"}</span>],
                  ["COA Available", <span className={vendor.coa_available ? "text-emerald-400 font-semibold" : "text-red-400 font-semibold"}>{vendor.coa_available ? "✓ Yes" : "✗ No"}</span>],
                ].map(([label, val]) => (
                  <div key={label} className="bg-gray-800 rounded-xl p-3">
                    <p className="text-gray-500 text-xs mb-1">{label}</p>
                    <div className="text-sm">{val}</div>
                  </div>
                ))}
              </div>

              {vendor.peptides_offered?.length > 0 && (
                <div className="mb-4">
                  <p className="text-gray-500 text-xs uppercase tracking-wider mb-2">Peptides Offered</p>
                  <div className="flex flex-wrap gap-1.5">
                    {vendor.peptides_offered.map((p, i) => <Badge key={i} color="cyan">{p}</Badge>)}
                  </div>
                </div>
              )}

              {vendor.ships_to?.length > 0 && (
                <div className="mb-4">
                  <p className="text-gray-500 text-xs uppercase tracking-wider mb-2">Ships To</p>
                  <div className="flex flex-wrap gap-1.5">
                    {vendor.ships_to.map((s, i) => <Badge key={i}>{s}</Badge>)}
                  </div>
                </div>
              )}

              {vendor.payment_methods?.length > 0 && (
                <div className="mb-5">
                  <p className="text-gray-500 text-xs uppercase tracking-wider mb-2">Payment Methods</p>
                  <div className="flex flex-wrap gap-1.5">
                    {vendor.payment_methods.map((m, i) => <Badge key={i}>{m}</Badge>)}
                  </div>
                </div>
              )}

              {vendor.discount_code && (
                <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-xl p-4 mb-5 flex items-center justify-between">
                  <div>
                    <p className="text-emerald-400 text-xs font-semibold uppercase">Discount Code</p>
                    <p className="text-white font-mono font-bold text-lg mt-0.5">{vendor.discount_code}</p>
                  </div>
                  <button onClick={() => navigator.clipboard?.writeText(vendor.discount_code)}
                    className="text-xs bg-emerald-500/20 text-emerald-400 px-3 py-1.5 rounded-lg hover:bg-emerald-500/30 transition">Copy</button>
                </div>
              )}

              <button onClick={handleVisit}
                className="flex items-center justify-center gap-2 w-full bg-cyan-500 hover:bg-cyan-400 text-gray-950 font-bold py-3.5 rounded-xl transition">
                Visit {vendor.name} →
              </button>
              <p className="text-gray-700 text-xs text-center mt-3">For research purposes only. Not for human use.</p>
            </div>
          )}

          {tab === "reviews" && (
            <div className="mt-2">
              {vendorReviews.length === 0 ? (
                <div className="text-center py-10">
                  <p className="text-3xl mb-2">💬</p>
                  <p className="text-gray-400 text-sm">No reviews yet.</p>
                  <button onClick={() => setTab("write")} className="mt-3 text-cyan-400 text-sm hover:underline">Be the first to review</button>
                </div>
              ) : (
                <div className="space-y-3">
                  {vendorReviews.map(r => (
                    <div key={r.id} className="bg-gray-800 rounded-xl p-4">
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-white text-sm font-semibold">{r.reviewer_name}</span>
                        <StarDisplay rating={r.rating} size="text-sm" />
                      </div>
                      {r.title && <p className="text-gray-300 text-sm font-medium mb-1">{r.title}</p>}
                      <p className="text-gray-400 text-sm leading-relaxed">{r.body}</p>
                      {r.pros?.length > 0 && <p className="text-emerald-400 text-xs mt-2">✓ {r.pros.join(", ")}</p>}
                      {r.cons?.length > 0 && <p className="text-red-400 text-xs mt-1">✗ {r.cons.join(", ")}</p>}
                      {r.would_recommend && <p className="text-gray-500 text-xs mt-2">👍 Recommends this vendor</p>}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === "write" && (
            <div className="mt-2">
              <ReviewForm vendor={vendor} onClose={() => setTab("reviews")} />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function VendorCard({ vendor, reviews, onClick }) {
  const approvedReviews = reviews.filter(r => r.vendor_id === vendor.id && r.status === "Approved");
  return (
    <div onClick={onClick} className="bg-gray-900 border border-gray-800 hover:border-gray-700 rounded-2xl p-4 cursor-pointer transition group mb-3">
      <div className="flex items-start justify-between mb-2">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="text-white font-semibold group-hover:text-cyan-400 transition">{vendor.name}</h3>
            {vendor.verified && <span className="text-emerald-400 text-xs font-bold">✓ Verified</span>}
            {vendor.featured && <span className="text-amber-400 text-xs">⭐</span>}
          </div>
          <StarDisplay rating={vendor.average_rating} size="text-sm" />
        </div>
        <div className="text-right ml-3 flex-shrink-0">
          <span className={`font-bold text-lg ${priceColor[vendor.price_range]}`}>{vendor.price_range}</span>
          <p className="text-gray-600 text-xs">{priceLabel[vendor.price_range]}</p>
        </div>
      </div>
      <p className="text-gray-400 text-sm leading-relaxed line-clamp-2 mb-3">{vendor.description}</p>
      <div className="flex items-center gap-2 flex-wrap">
        {vendor.third_party_tested && <Badge color="emerald">Lab Tested</Badge>}
        {vendor.coa_available && <Badge color="blue">COA</Badge>}
        {vendor.ships_to?.includes("International") && <Badge>🌍 International</Badge>}
        {approvedReviews.length > 0 && <Badge>{approvedReviews.length} review{approvedReviews.length !== 1 ? "s" : ""}</Badge>}
        {vendor.discount_code && <Badge color="amber">🏷️ Discount</Badge>}
      </div>
    </div>
  );
}

export default function Shop() {
  const [vendors, setVendors] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All");
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    fetchVendors()
      .then(({ vendors = [], reviews = [] }) => {
        setVendors(vendors.filter(v => v.status === "Active"));
        setReviews(reviews);
        setLoading(false);
      })
      .catch(() => {
        setError("Failed to load vendors.");
        setLoading(false);
      });
  }, []);

  const filters = ["All", "Featured", "Verified", "Lab Tested", "Ships International"];

  const filtered = vendors.filter(v => {
    const q = search.toLowerCase();
    const matchSearch = !q || v.name.toLowerCase().includes(q) ||
      v.description?.toLowerCase().includes(q) ||
      v.peptides_offered?.some(p => p.toLowerCase().includes(q));
    const matchFilter =
      filter === "All" ||
      (filter === "Featured" && v.featured) ||
      (filter === "Verified" && v.verified) ||
      (filter === "Lab Tested" && v.third_party_tested) ||
      (filter === "Ships International" && v.ships_to?.includes("International"));
    return matchSearch && matchFilter;
  });

  const featured = filtered.filter(v => v.featured);
  const rest = filtered.filter(v => !v.featured);

  return (
    <div className="min-h-screen bg-gray-950 text-white">
      <div className="sticky top-0 z-10 bg-gray-950/90 backdrop-blur border-b border-gray-800 px-4 py-4">
        <div className="max-w-2xl mx-auto">
          <div className="flex items-center gap-2 mb-3">
            <span className="text-xl">🏪</span>
            <h1 className="text-lg font-bold text-white">Shop</h1>
            <span className="text-gray-600 text-sm ml-auto">{vendors.length} vendors</span>
          </div>
          <input type="text" placeholder="Search vendors or peptides..." value={search} onChange={e => setSearch(e.target.value)}
            className="w-full bg-gray-800 border border-gray-700 rounded-xl px-4 py-2.5 text-white placeholder-gray-500 text-sm focus:outline-none focus:border-cyan-500 transition" />
        </div>
      </div>

      <div className="max-w-2xl mx-auto px-4 py-5">
        <div className="flex gap-2 overflow-x-auto pb-2 mb-5">
          {filters.map(f => (
            <button key={f} onClick={() => setFilter(f)}
              className={`flex-shrink-0 px-4 py-1.5 rounded-full text-sm font-medium transition ${filter === f ? "bg-cyan-500 text-gray-950" : "bg-gray-800 text-gray-400 hover:bg-gray-700"}`}>
              {f}
            </button>
          ))}
        </div>

        <div className="bg-gray-900 border border-gray-800 rounded-xl px-4 py-3 mb-5 flex gap-2.5 items-start">
          <span className="text-amber-400 text-sm mt-0.5">⚠️</span>
          <p className="text-gray-500 text-xs leading-relaxed">Vendors listed sell research-grade compounds not intended for human use. Always consult a physician.</p>
        </div>

        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 gap-3">
            <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-cyan-500" />
            <p className="text-gray-500 text-sm">Loading vendors...</p>
          </div>
        ) : error ? (
          <div className="text-center py-16 text-red-400">
            <p className="text-4xl mb-3">⚠️</p>
            <p>{error}</p>
          </div>
        ) : (
          <div>
            {featured.length > 0 && (
              <div className="mb-2">
                <p className="text-xs text-emerald-400 font-semibold uppercase tracking-wider mb-3">⭐ Featured</p>
                {featured.map(v => <VendorCard key={v.id} vendor={v} reviews={reviews} onClick={() => setSelected(v)} />)}
              </div>
            )}
            {rest.length > 0 && (
              <div>
                {featured.length > 0 && <p className="text-xs text-gray-500 font-semibold uppercase tracking-wider mb-3 mt-5">All Vendors</p>}
                {rest.map(v => <VendorCard key={v.id} vendor={v} reviews={reviews} onClick={() => setSelected(v)} />)}
              </div>
            )}
            {filtered.length === 0 && (
              <div className="text-center py-16 text-gray-600">
                <p className="text-4xl mb-3">🔍</p>
                <p>No vendors match your search.</p>
              </div>
            )}
          </div>
        )}
      </div>

      {selected && <VendorModal vendor={selected} reviews={reviews} onClose={() => setSelected(null)} />}
    </div>
  );
}