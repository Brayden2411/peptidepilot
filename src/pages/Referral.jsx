import { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";

function generateCode(email) {
  const base = email.split("@")[0].toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6);
  const rand = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `PP-${base}-${rand}`;
}

function StatCard({ label, value, color = "text-white", icon }) {
  return (
    <div className="bg-gray-900 border border-gray-800 rounded-2xl p-4 flex flex-col items-center justify-center text-center">
      <p className="text-2xl mb-1">{icon}</p>
      <p className={`text-3xl font-bold ${color}`}>{value}</p>
      <p className="text-gray-500 text-xs mt-1">{label}</p>
    </div>
  );
}

const statusColor = {
  "Pending":   "text-gray-400 bg-gray-800",
  "Signed Up": "text-blue-400 bg-blue-500/10",
  "Converted": "text-emerald-400 bg-emerald-500/10",
  "Rewarded":  "text-amber-400 bg-amber-500/10",
};

export default function Referral() {
  const [user, setUser]               = useState(null);
  const [myCode, setMyCode]           = useState(null);
  const [myLink, setMyLink]           = useState(null);
  const [sentReferrals, setSentReferrals] = useState([]);
  const [stats, setStats]             = useState({ total_sent: 0, signed_up: 0, converted: 0, rewarded: 0 });
  const [loading, setLoading]         = useState(true);
  const [copied, setCopied]           = useState(false);
  const [shareTab, setShareTab]       = useState("link");

  useEffect(() => {
    async function load() {
      try {
        const me = await base44.auth.me();
        setUser(me);

        const all = await base44.entities.Referral.filter({ referrer_email: me.email });

        let own = all.find(r => !r.referred_email);
        if (!own) {
          const code = generateCode(me.email);
          own = await base44.entities.Referral.create({
            referrer_email: me.email,
            referrer_user_id: me.id,
            referral_code: code,
            status: "Pending",
            reward_applied_referrer: false,
            reward_applied_referred: false,
            reward_type: "1 month free",
          });
        }

        setMyCode(own.referral_code);
        setMyLink(`https://peptidepilot.org?ref=${own.referral_code}`);

        const sent = all.filter(r => r.referred_email);
        setSentReferrals(sent);
        setStats({
          total_sent: sent.length,
          signed_up:  sent.filter(r => ["Signed Up","Converted","Rewarded"].includes(r.status)).length,
          converted:  sent.filter(r => ["Converted","Rewarded"].includes(r.status)).length,
          rewarded:   sent.filter(r => r.status === "Rewarded").length,
        });
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  const copy = (text) => {
    navigator.clipboard?.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const shareViaText = () => {
    const msg = `Hey! I've been using PeptidePilot to track my peptide cycles and wellness — it's legit. Sign up with my link and we both get a free month: ${myLink}`;
    if (navigator.share) {
      navigator.share({ title: "Join PeptidePilot", text: msg, url: myLink });
    } else {
      window.open(`sms:?body=${encodeURIComponent(msg)}`);
    }
  };

  const shareViaTwitter = () => {
    const msg = `Tracking my peptide cycles with @PeptidePilot — the data insights are 🔥. Sign up with my link and we both get a free month:`;
    window.open(`https://twitter.com/intent/tweet?text=${encodeURIComponent(msg)}&url=${encodeURIComponent(myLink)}`);
  };

  if (loading) return (
    <div className="min-h-screen bg-gray-950 flex items-center justify-center">
      <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-cyan-500" />
    </div>
  );

  if (!user) return (
    <div className="min-h-screen bg-gray-950 flex items-center justify-center text-center px-6">
      <div>
        <p className="text-4xl mb-3">🔐</p>
        <p className="text-white font-bold mb-1">Sign in required</p>
        <p className="text-gray-400 text-sm">Log in to PeptidePilot to access your referral dashboard.</p>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-gray-950 text-white">
      <div className="bg-gradient-to-b from-gray-900 to-gray-950 border-b border-gray-800 px-4 py-8">
        <div className="max-w-lg mx-auto text-center">
          <p className="text-4xl mb-3">🎁</p>
          <h1 className="text-2xl font-bold text-white mb-2">Refer & Earn</h1>
          <p className="text-gray-400 text-sm leading-relaxed">
            Invite a friend to PeptidePilot. When they subscribe,{" "}
            <span className="text-cyan-400 font-semibold">you both get 1 month free.</span>
          </p>
        </div>
      </div>

      <div className="max-w-lg mx-auto px-4 py-6 space-y-5">
        <div className="grid grid-cols-3 gap-3">
          <StatCard icon="📨" label="Invites Sent" value={stats.total_sent} color="text-white" />
          <StatCard icon="✅" label="Signed Up"    value={stats.signed_up}  color="text-blue-400" />
          <StatCard icon="🏆" label="Rewarded"     value={stats.rewarded}   color="text-amber-400" />
        </div>

        <div className="bg-gray-900 border border-gray-800 rounded-2xl p-5">
          <h2 className="text-white font-bold mb-4">How it works</h2>
          <div className="space-y-3">
            {[
              ["1", "Share your unique link with a friend",   "text-cyan-400"],
              ["2", "They sign up and subscribe to any plan", "text-emerald-400"],
              ["3", "You both get 1 month added for free 🎉", "text-amber-400"],
            ].map(([num, text, color]) => (
              <div key={num} className="flex items-center gap-3">
                <span className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 ${color} bg-gray-800`}>{num}</span>
                <p className="text-gray-300 text-sm">{text}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-gray-900 border border-gray-800 rounded-2xl p-5">
          <h2 className="text-white font-bold mb-4">Your Referral</h2>

          <div className="flex gap-1 bg-gray-800 p-1 rounded-xl mb-4">
            {[["link", "Share Link"], ["code", "Share Code"]].map(([key, label]) => (
              <button key={key} onClick={() => setShareTab(key)}
                className={`flex-1 py-2 rounded-lg text-xs font-semibold transition ${shareTab === key ? "bg-gray-700 text-white" : "text-gray-500 hover:text-gray-300"}`}>
                {label}
              </button>
            ))}
          </div>

          {shareTab === "link" ? (
            <div className="flex gap-2">
              <div className="flex-1 bg-gray-800 border border-gray-700 rounded-xl px-3 py-2.5 text-cyan-400 text-sm font-mono truncate">
                {myLink}
              </div>
              <button onClick={() => copy(myLink)}
                className={`px-4 py-2.5 rounded-xl text-sm font-bold transition flex-shrink-0 ${copied ? "bg-emerald-500 text-black" : "bg-cyan-500 hover:bg-cyan-400 text-gray-950"}`}>
                {copied ? "✓" : "Copy"}
              </button>
            </div>
          ) : (
            <div className="flex gap-2">
              <div className="flex-1 bg-gray-800 border border-gray-700 rounded-xl px-3 py-2.5 text-center">
                <p className="text-white font-mono font-bold text-xl tracking-widest">{myCode}</p>
              </div>
              <button onClick={() => copy(myCode)}
                className={`px-4 py-2.5 rounded-xl text-sm font-bold transition flex-shrink-0 ${copied ? "bg-emerald-500 text-black" : "bg-cyan-500 hover:bg-cyan-400 text-gray-950"}`}>
                {copied ? "✓" : "Copy"}
              </button>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3 mt-4">
            <button onClick={shareViaText}
              className="flex items-center justify-center gap-2 bg-gray-800 hover:bg-gray-700 text-gray-300 font-semibold py-3 rounded-xl text-sm transition">
              💬 Text a Friend
            </button>
            <button onClick={shareViaTwitter}
              className="flex items-center justify-center gap-2 bg-gray-800 hover:bg-gray-700 text-gray-300 font-semibold py-3 rounded-xl text-sm transition">
              𝕏 Share on X
            </button>
          </div>
        </div>

        <div className="bg-gray-900 border border-gray-800 rounded-2xl p-5">
          <h2 className="text-white font-bold mb-4">Referral History</h2>
          {sentReferrals.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-3xl mb-2">📭</p>
              <p className="text-gray-500 text-sm">No referrals yet.</p>
              <p className="text-gray-600 text-xs mt-1">Share your link above to get started!</p>
            </div>
          ) : (
            <div className="space-y-3">
              {sentReferrals.map((r) => (
                <div key={r.id} className="flex items-center justify-between bg-gray-800 rounded-xl px-4 py-3">
                  <div>
                    <p className="text-white text-sm font-medium">{r.referred_email || "Pending signup"}</p>
                    <p className="text-gray-500 text-xs mt-0.5">
                      {r.referred_signed_up_at
                        ? `Signed up ${new Date(r.referred_signed_up_at).toLocaleDateString()}`
                        : "Link shared"}
                    </p>
                  </div>
                  <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${statusColor[r.status]}`}>
                    {r.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <p className="text-gray-700 text-xs text-center pb-4">
          Rewards applied manually within 48 hours of conversion. One reward per referred user. Cannot be combined with other offers.
        </p>
      </div>
    </div>
  );
}