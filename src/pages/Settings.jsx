import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { base44 } from '@/api/base44Client';
import { 
  ArrowLeft, Bell, Crown, LogOut, ChevronRight, 
  Shield, Download, ExternalLink, Receipt, Bug, RefreshCw, RotateCcw, BellRing, Trash2, User, ScrollText
} from 'lucide-react';
import { Switch } from '@/components/ui/switch';
import { Button } from '@/components/ui/button';
import { useSubscription } from '@/components/premium/useSubscription';
import PremiumBadge from '@/components/premium/PremiumBadge';
import LegalFooter from '@/components/legal/LegalFooter';
import { useQueryClient } from '@tanstack/react-query';

const experienceLevels = [
  { id: 'beginner', label: 'Beginner', emoji: '🌱' },
  { id: 'intermediate', label: 'Intermediate', emoji: '⚗️' },
  { id: 'advanced', label: 'Advanced', emoji: '🔬' },
];

export default function Settings() {
  const [user, setUser] = useState(null);
  const [isDark, setIsDark] = useState(false);
  const [notifDaily, setNotifDaily] = useState(true);
  const [profileFirstName, setProfileFirstName] = useState('');
  const [profileExperience, setProfileExperience] = useState('');
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileSaved, setProfileSaved] = useState(false);
  const [notifPeptide, setNotifPeptide] = useState(true);
  const [notifCycle, setNotifCycle] = useState(true);
  const [portalLoading, setPortalLoading] = useState(false);
  const [invoices, setInvoices] = useState([]);
  const [invoicesLoading, setInvoicesLoading] = useState(false);
  const [devResetLoading, setDevResetLoading] = useState(false);
  const [devRefreshLoading, setDevRefreshLoading] = useState(false);
  const [devGrantLoading, setDevGrantLoading] = useState(false);
  const [devResetMsg, setDevResetMsg] = useState('');
  const [devRawData, setDevRawData] = useState(null);
  const [notifPermission, setNotifPermission] = useState(
    typeof Notification !== 'undefined' ? Notification.permission : 'unsupported'
  );
  const [notifLoading, setNotifLoading] = useState(false);

  const isDev = window.location.hostname === 'localhost' || window.location.hostname.includes('base44');

  const { isPremium, isLoading, subscription, stripe_period_end, planLabel } = useSubscription();
  const queryClient = useQueryClient();

  useEffect(() => {
    base44.auth.me().then(u => {
      setUser(u);
      setProfileFirstName(u?.firstName || '');
      setProfileExperience(u?.experienceLevel || '');
    }).catch(() => {});
    // Always force-refetch subscription when Settings page mounts
    queryClient.removeQueries({ queryKey: ['subscription'] });
    queryClient.refetchQueries({ queryKey: ['subscription'] });
  }, []);

  useEffect(() => {
    if (!isPremium) return;
    setInvoicesLoading(true);
    base44.functions.invoke('getBillingHistory', {})
      .then(res => setInvoices(res?.data?.invoices || []))
      .catch(() => setInvoices([]))
      .finally(() => setInvoicesLoading(false));
  }, [isPremium]);

  const handleManageSubscription = async () => {
    setPortalLoading(true);
    try {
      const response = await base44.functions.invoke('stripePortal', {
        return_url: `${window.location.origin}${createPageUrl('Settings')}`
      });
      const url = response?.data?.url;
      if (url) {
        window.location.href = url;
      } else {
        alert('Unable to open billing portal. Please try again.');
      }
    } catch (e) {
      console.error('Portal error:', e);
      alert(e?.response?.data?.error || 'Unable to open billing portal. Please contact support.');
    } finally {
      setPortalLoading(false);
    }
  };

  const [exportLoading, setExportLoading] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const handleDeleteAccount = async () => {
    setDeleteLoading(true);
    try {
      const u = await base44.auth.me();
      await base44.entities.User.delete(u.id);
      base44.auth.logout();
    } catch (e) {
      alert('Failed to delete account. Please contact support.');
    } finally {
      setDeleteLoading(false);
      setShowDeleteConfirm(false);
    }
  };

  const handleExportData = async () => {
    setExportLoading(true);
    try {
      const res = await base44.functions.invoke('exportData', {});
      const blob = new Blob([JSON.stringify(res.data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `user-export-${user?.id || 'data'}.json`;
      document.body.appendChild(a);
      a.click();
      URL.revokeObjectURL(url);
      a.remove();
    } catch (e) {
      alert('Export failed. Please try again.');
    } finally {
      setExportLoading(false);
    }
  };

  const handleDevReset = async () => {
    if (!confirm('Reset your subscription? This will cancel any active Stripe subscription and delete your local subscription record.')) return;
    setDevResetLoading(true);
    setDevResetMsg('');
    setDevRawData(null);
    try {
      const res = await base44.functions.invoke('devResetSubscription', {});
      setDevResetMsg(res?.data?.message || 'Reset complete.');
      queryClient.removeQueries({ queryKey: ['subscription'] });
      queryClient.refetchQueries({ queryKey: ['subscription'] });
    } catch (e) {
      setDevResetMsg('Error: ' + (e?.response?.data?.error || e.message));
    } finally {
      setDevResetLoading(false);
    }
  };

  const handleDevRefresh = async () => {
    setDevRefreshLoading(true);
    setDevResetMsg('');
    setDevRawData(null);
    try {
      const res = await base44.functions.invoke('devRefreshSubscription', {});
      setDevRawData(res?.data);
      queryClient.removeQueries({ queryKey: ['subscription'] });
      queryClient.refetchQueries({ queryKey: ['subscription'] });
    } catch (e) {
      setDevResetMsg('Error: ' + (e?.response?.data?.error || e.message));
    } finally {
      setDevRefreshLoading(false);
    }
  };

  const handleEnableNotifications = async () => {
    setNotifLoading(true);
    try {
      if (!('Notification' in window)) {
        alert('Notifications are not supported in this browser.');
        return;
      }
      const result = await Notification.requestPermission();
      setNotifPermission(result);
      if (result === 'granted' && 'serviceWorker' in navigator) {
        await navigator.serviceWorker.register('/sw.js');
      }
    } finally {
      setNotifLoading(false);
    }
  };

  const handleSaveProfile = async () => {
    if (!profileFirstName.trim() || profileFirstName.trim().length < 2) return;
    setProfileSaving(true);
    await base44.auth.updateMe({ firstName: profileFirstName.trim(), experienceLevel: profileExperience });
    setProfileSaving(false);
    setProfileSaved(true);
    setTimeout(() => setProfileSaved(false), 2500);
  };

  const handleGrantDevPremium = async () => {
    if (!user) return;
    setDevGrantLoading(true);
    setDevResetMsg('');
    try {
      // Remove any existing subscription records first
      const existing = await base44.entities.Subscription.filter({ user_email: user.email });
      await Promise.all(existing.map(s => base44.entities.Subscription.delete(s.id)));
      // Create a dev premium subscription (no Stripe ID — expires far in the future)
      const farFuture = Math.floor(Date.now() / 1000) + 60 * 60 * 24 * 365 * 5; // 5 years
      await base44.entities.Subscription.create({
        user_email: user.email,
        plan: 'premium',
        status: 'active',
        start_date: new Date().toISOString().split('T')[0],
        end_date: new Date(farFuture * 1000).toISOString().split('T')[0],
        stripe_period_end: farFuture,
      });
      queryClient.removeQueries({ queryKey: ['subscription'] });
      queryClient.refetchQueries({ queryKey: ['subscription'] });
      setDevResetMsg('✓ Dev premium granted!');
    } catch (e) {
      setDevResetMsg('Error: ' + (e?.response?.data?.error || e.message));
    } finally {
      setDevGrantLoading(false);
    }
  };

  const handleSignOut = () => {
    base44.auth.logout(createPageUrl('Home'));
  };

  const renewalDate = stripe_period_end
    ? new Date(stripe_period_end * 1000).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })
    : null;

  return (
    <div className="min-h-screen bg-slate-950">
      <div className="max-w-2xl mx-auto px-4 py-8">
        <Link to={createPageUrl('Home')} className="inline-flex items-center gap-2 text-slate-500 hover:text-slate-800 mb-6 text-sm">
          <ArrowLeft className="w-4 h-4" />
          Back
        </Link>

        <h1 className="text-2xl font-semibold text-slate-100 mb-8">Settings</h1>

        <div className="space-y-4">

          {/* 0. Profile */}
          <div className="bg-slate-900 rounded-2xl border border-slate-800 overflow-hidden">
            <div className="flex items-center gap-3 px-5 py-4 border-b border-slate-800">
              <div className="p-2 bg-teal-500/10 rounded-lg">
                <User className="w-4 h-4 text-teal-400" />
              </div>
              <span className="font-medium text-slate-200">Profile</span>
            </div>
            <div className="px-5 py-4 space-y-4">
              <div>
                <label className="text-sm font-medium text-slate-300 block mb-1.5">First Name</label>
                <input
                  type="text"
                  value={profileFirstName}
                  onChange={e => setProfileFirstName(e.target.value)}
                  placeholder="Your first name"
                  className="w-full px-4 py-2.5 rounded-xl bg-slate-800 border border-slate-700 text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-teal-500 text-sm"
                />
              </div>
              <div>
                <label className="text-sm font-medium text-slate-300 block mb-2">Peptide Experience Level</label>
                <div className="flex gap-2 flex-wrap">
                  {experienceLevels.map(lvl => (
                    <button
                      key={lvl.id}
                      onClick={() => setProfileExperience(lvl.id)}
                      className={`flex items-center gap-2 px-3 py-2 rounded-xl border text-sm font-medium transition-all ${
                        profileExperience === lvl.id
                          ? 'border-teal-500 bg-teal-500/10 text-teal-300'
                          : 'border-slate-700 bg-slate-800 text-slate-400 hover:border-slate-600'
                      }`}
                    >
                      <span>{lvl.emoji}</span> {lvl.label}
                    </button>
                  ))}
                </div>
              </div>
              <button
                onClick={handleSaveProfile}
                disabled={profileSaving || !profileFirstName.trim()}
                className="px-5 py-2.5 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 text-sm font-semibold transition-colors disabled:opacity-50"
              >
                {profileSaved ? '✓ Saved!' : profileSaving ? 'Saving...' : 'Save Profile'}
              </button>
            </div>
          </div>

          {/* 1. Membership Status */}
          <div className="bg-slate-900 rounded-2xl border border-slate-800 overflow-hidden">
            <div className="flex items-center gap-3 px-5 py-4 border-b border-slate-800">
              <div className="p-2 bg-amber-500/10 rounded-lg">
                <Crown className="w-4 h-4 text-amber-400" />
              </div>
              <span className="font-medium text-slate-200">Membership Status</span>
            </div>
            <div className="px-5 py-4 space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-sm text-slate-400">Status</span>
                {isLoading ? (
                  <span className="text-sm text-slate-400">Loading...</span>
                ) : isPremium ? (
                  <PremiumBadge size="sm" />
                ) : (
                  <span className="text-sm font-medium text-slate-500">Free Member</span>
                )}
              </div>
              {isPremium && (
                <>
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-slate-400">Plan</span>
                    <span className="text-sm font-medium text-slate-200">
                      {planLabel || '—'}
                    </span>
                  </div>
                  {renewalDate && (
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-slate-400">Next billing date</span>
                      <span className="text-sm font-medium text-slate-200">{renewalDate}</span>
                    </div>
                  )}
                </>
              )}
              {!isPremium && !isLoading && (
                <Link
                  to={createPageUrl('Premium')}
                  className="inline-flex items-center gap-1.5 text-sm text-amber-600 font-medium hover:text-amber-700"
                >
                  Upgrade to Premium <ChevronRight className="w-3 h-3" />
                </Link>
              )}
            </div>
          </div>

          {/* 2. Billing History */}
          {isPremium && (
            <div className="bg-slate-900 rounded-2xl border border-slate-800 overflow-hidden">
              <div className="flex items-center gap-3 px-5 py-4 border-b border-slate-800">
                <div className="p-2 bg-violet-500/10 rounded-lg">
                  <Receipt className="w-4 h-4 text-violet-400" />
                </div>
                <span className="font-medium text-slate-200">Billing History</span>
              </div>
              <div className="px-5 py-4">
                {invoicesLoading ? (
                  <p className="text-sm text-slate-400">Loading...</p>
                ) : invoices.length === 0 ? (
                  <p className="text-sm text-slate-400">No billing history yet.</p>
                ) : (
                  <div className="space-y-3">
                    {invoices.map(inv => (
                      <div key={inv.id} className="flex items-center justify-between">
                        <div>
                          <p className="text-sm font-medium text-slate-200">
                            ${inv.amount.toFixed(2)} {inv.currency?.toUpperCase()}
                          </p>
                          <p className="text-xs text-slate-500">
                            {new Date(inv.date * 1000).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                          </p>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${
                            inv.status === 'paid' ? 'bg-green-50 text-green-700' : 'bg-slate-100 text-slate-500'
                          }`}>
                            {inv.status === 'paid' ? 'Paid' : inv.status}
                          </span>
                          {inv.pdf && (
                            <a href={inv.pdf} target="_blank" rel="noreferrer" className="text-slate-400 hover:text-slate-600">
                              <ExternalLink className="w-3.5 h-3.5" />
                            </a>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* 3. Notification Preferences */}
          <div className="bg-slate-900 rounded-2xl border border-slate-800 overflow-hidden">
            <div className="flex items-center gap-3 px-5 py-4 border-b border-slate-800">
              <div className="p-2 bg-blue-500/10 rounded-lg">
                <Bell className="w-4 h-4 text-blue-400" />
              </div>
              <span className="font-medium text-slate-200">Notification Preferences</span>
            </div>
            <div className="px-5 py-4 space-y-4">
              <div className="flex justify-between items-center">
                <div>
                  <p className="text-sm font-medium text-slate-200">Daily Reminders</p>
                  <p className="text-xs text-slate-500">Get a daily check-in prompt</p>
                </div>
                <Switch checked={notifDaily} onCheckedChange={setNotifDaily} />
              </div>
              <div className="flex justify-between items-center">
                <div>
                  <p className="text-sm font-medium text-slate-200">Peptide Reminders</p>
                  <p className="text-xs text-slate-500">Scheduled dose notifications</p>
                </div>
                <Switch checked={notifPeptide} onCheckedChange={setNotifPeptide} />
              </div>
              <div className="flex justify-between items-center">
                <div>
                  <p className="text-sm font-medium text-slate-200">Cycle Reminders</p>
                  <p className="text-xs text-slate-500">Cycle phase & protocol alerts</p>
                  {!isPremium && <p className="text-xs text-amber-400 mt-0.5">Premium only</p>}
                </div>
                <Switch checked={notifCycle && isPremium} onCheckedChange={setNotifCycle} disabled={!isPremium} />
              </div>

              {/* Notification permission row */}
              <div className={`rounded-xl p-3 flex items-center gap-3 ${
                notifPermission === 'granted'
                  ? 'bg-green-50 border border-green-100'
                  : notifPermission === 'denied'
                  ? 'bg-red-50 border border-red-100'
                  : 'bg-blue-50 border border-blue-100'
              }`}>
                <BellRing className={`w-4 h-4 shrink-0 ${
                  notifPermission === 'granted' ? 'text-green-500' :
                  notifPermission === 'denied' ? 'text-red-400' : 'text-blue-500'
                }`} />
                <div className="flex-1 min-w-0">
                  {notifPermission === 'granted' && (
                    <p className="text-xs text-green-700 font-medium">Browser notifications enabled</p>
                  )}
                  {notifPermission === 'denied' && (
                    <>
                      <p className="text-xs text-red-700 font-medium">Notifications blocked</p>
                      <p className="text-xs text-red-400 mt-0.5">Enable them in your browser settings to receive reminders.</p>
                    </>
                  )}
                  {notifPermission === 'default' && (
                    <p className="text-xs text-blue-700 font-medium">Allow notifications to receive dose reminders</p>
                  )}
                  {notifPermission === 'unsupported' && (
                    <p className="text-xs text-slate-500">Notifications not supported in this browser</p>
                  )}
                </div>
                {notifPermission !== 'granted' && notifPermission !== 'denied' && notifPermission !== 'unsupported' && (
                  <button
                    onClick={handleEnableNotifications}
                    disabled={notifLoading}
                    className="text-xs font-medium px-3 py-1.5 rounded-lg bg-blue-600 text-white hover:bg-blue-700 transition-colors disabled:opacity-50 shrink-0"
                  >
                    {notifLoading ? 'Requesting...' : 'Enable'}
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* 4. Data & Privacy */}
          <div className="bg-slate-900 rounded-2xl border border-slate-800 overflow-hidden">
            <div className="flex items-center gap-3 px-5 py-4 border-b border-slate-800">
              <div className="p-2 bg-slate-800 rounded-lg">
                <Shield className="w-4 h-4 text-slate-400" />
              </div>
              <span className="font-medium text-slate-200">Data & Privacy</span>
            </div>
            <div className="divide-y divide-slate-100">
              <button
                onClick={handleExportData}
                className="w-full flex items-center justify-between px-5 py-4 text-left hover:bg-slate-800 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <Download className="w-4 h-4 text-slate-400" />
                  <span className="text-sm font-medium text-slate-300">
                    {exportLoading ? 'Exporting...' : 'Export My Data'}
                  </span>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-300" />
              </button>

            </div>
          </div>

          {/* Developer Tools — only visible in dev/preview environments */}
          {isDev && (
            <div className="bg-slate-900 rounded-2xl border border-dashed border-slate-700 overflow-hidden">
              <div className="flex items-center gap-3 px-5 py-4 border-b border-dashed border-slate-700">
                <div className="p-2 bg-slate-800 rounded-lg">
                  <Bug className="w-4 h-4 text-slate-400" />
                </div>
                <span className="font-medium text-slate-400">Developer Tools</span>
                <span className="ml-auto text-xs bg-slate-800 text-slate-500 px-2 py-0.5 rounded-full">Dev Only</span>
              </div>
              <div className="px-5 py-4 space-y-3">
                <p className="text-xs text-slate-500">Use these tools to reset and retest the full subscription flow without creating a new account.</p>
                <div className="flex gap-2 flex-wrap">
                  <button
                    onClick={handleGrantDevPremium}
                    disabled={devGrantLoading}
                    className="flex items-center gap-2 px-3 py-2 rounded-lg bg-amber-500/20 text-amber-400 text-sm font-medium hover:bg-amber-500/30 transition-colors disabled:opacity-50 border border-amber-500/30"
                  >
                    <Crown className="w-4 h-4" />
                    {devGrantLoading ? 'Granting...' : isPremium ? '✓ Premium Active' : 'Grant Dev Premium'}
                  </button>
                  <button
                    onClick={handleDevReset}
                    disabled={devResetLoading}
                    className="flex items-center gap-2 px-3 py-2 rounded-lg bg-red-50 text-red-600 text-sm font-medium hover:bg-red-100 transition-colors disabled:opacity-50"
                  >
                    <RotateCcw className="w-4 h-4" />
                    {devResetLoading ? 'Resetting...' : 'Reset Subscription'}
                  </button>
                  <button
                    onClick={handleDevRefresh}
                    disabled={devRefreshLoading}
                    className="flex items-center gap-2 px-3 py-2 rounded-lg bg-blue-50 text-blue-600 text-sm font-medium hover:bg-blue-100 transition-colors disabled:opacity-50"
                  >
                    <RefreshCw className="w-4 h-4" />
                    {devRefreshLoading ? 'Fetching...' : 'Force Refresh from Stripe'}
                  </button>
                </div>
                {devResetMsg && (
                  <p className="text-xs text-slate-600 bg-slate-50 rounded-lg px-3 py-2">{devResetMsg}</p>
                )}
                {devRawData && (
                  <pre className="text-xs text-slate-600 bg-slate-50 rounded-lg px-3 py-2 overflow-auto max-h-48">
                    {JSON.stringify(devRawData, null, 2)}
                  </pre>
                )}
              </div>
            </div>
          )}

          {/* Legal */}
          <div className="bg-slate-900 rounded-2xl border border-slate-800 overflow-hidden">
            <div className="flex items-center gap-3 px-5 py-4 border-b border-slate-800">
              <div className="p-2 bg-teal-500/10 rounded-lg">
                <ScrollText className="w-4 h-4 text-teal-400" />
              </div>
              <span className="font-medium text-slate-200">Legal</span>
            </div>
            <div className="divide-y divide-slate-800">
              <a
                href="/TermsOfService"
                target="_blank"
                rel="noreferrer"
                className="w-full flex items-center justify-between px-5 py-4 hover:bg-slate-800 transition-colors"
              >
                <span className="text-sm font-medium text-slate-300">Terms & Conditions</span>
                <ExternalLink className="w-4 h-4 text-slate-500" />
              </a>
              <a
                href="/PrivacyPolicy"
                target="_blank"
                rel="noreferrer"
                className="w-full flex items-center justify-between px-5 py-4 hover:bg-slate-800 transition-colors"
              >
                <span className="text-sm font-medium text-slate-300">Privacy Policy</span>
                <ExternalLink className="w-4 h-4 text-slate-500" />
              </a>
              <a
                href="/HealthDisclaimer"
                target="_blank"
                rel="noreferrer"
                className="w-full flex items-center justify-between px-5 py-4 hover:bg-slate-800 transition-colors"
              >
                <span className="text-sm font-medium text-slate-300">Health Disclaimer</span>
                <ExternalLink className="w-4 h-4 text-slate-500" />
              </a>
            </div>
          </div>

          {/* Separator */}
          <div className="border-t border-slate-800 my-2" />

          {/* Bottom actions */}
          <div className="flex flex-col gap-2">
            {isPremium && (
              <button
                onClick={handleManageSubscription}
                disabled={portalLoading}
                className="w-full flex items-center justify-between px-5 py-4 bg-slate-900 rounded-2xl border border-slate-800 text-left hover:bg-slate-800 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-amber-500/10 rounded-lg">
                    <Crown className="w-4 h-4 text-amber-400" />
                  </div>
                  <span className="text-sm font-medium text-slate-300">
                    {portalLoading ? 'Opening...' : 'Manage Subscription'}
                  </span>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-400" />
              </button>
            )}
            <button
              onClick={handleSignOut}
              className="w-full flex items-center gap-3 px-5 py-4 bg-slate-900 rounded-2xl border border-slate-800 text-left hover:bg-red-500/10 transition-colors"
            >
              <div className="p-2 bg-red-500/10 rounded-lg">
                <LogOut className="w-4 h-4 text-red-500" />
              </div>
              <span className="text-sm font-medium text-red-500">Sign Out</span>
            </button>

            {/* Delete Account */}
            {!showDeleteConfirm ? (
              <button
                onClick={() => setShowDeleteConfirm(true)}
                className="w-full flex items-center gap-3 px-5 py-4 bg-slate-900 rounded-2xl border border-red-900/40 text-left hover:bg-red-500/10 transition-colors"
              >
                <div className="p-2 bg-red-500/10 rounded-lg">
                  <Trash2 className="w-4 h-4 text-red-500" />
                </div>
                <span className="text-sm font-medium text-red-500">Delete Account</span>
              </button>
            ) : (
              <div className="bg-red-950/40 border border-red-800/60 rounded-2xl px-5 py-4 space-y-3">
                <p className="text-sm font-semibold text-red-400">Are you sure you want to delete your account?</p>
                <p className="text-xs text-red-300/70">This is permanent and cannot be undone. All your data will be removed.</p>
                <div className="flex gap-2">
                  <button
                    onClick={() => setShowDeleteConfirm(false)}
                    className="flex-1 py-2.5 rounded-xl bg-slate-800 text-slate-300 text-sm font-medium hover:bg-slate-700 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleDeleteAccount}
                    disabled={deleteLoading}
                    className="flex-1 py-2.5 rounded-xl bg-red-600 text-white text-sm font-semibold hover:bg-red-700 transition-colors disabled:opacity-50"
                  >
                    {deleteLoading ? 'Deleting...' : 'Yes, Delete'}
                  </button>
                </div>
              </div>
            )}
          </div>

        </div>
      </div>
    </div>
  );
}