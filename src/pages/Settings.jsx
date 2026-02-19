import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { base44 } from '@/api/base44Client';
import { ArrowLeft, User, Bell, Palette, Crown, LogOut, ChevronRight } from 'lucide-react';
import { Switch } from '@/components/ui/switch';
import { Button } from '@/components/ui/button';
import { useSubscription } from '@/components/premium/useSubscription';
import PremiumBadge from '@/components/premium/PremiumBadge';
import { useQueryClient } from '@tanstack/react-query';

export default function Settings() {
  const [user, setUser] = useState(null);
  const [isDark, setIsDark] = useState(false);
  const [notifDaily, setNotifDaily] = useState(true);
  const [notifPeptide, setNotifPeptide] = useState(true);
  const [notifCycle, setNotifCycle] = useState(true);
  const [portalLoading, setPortalLoading] = useState(false);

  const { isPremium, isLoading } = useSubscription();
  const queryClient = useQueryClient();

  useEffect(() => {
    base44.auth.me().then(setUser).catch(() => {});
  }, []);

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
      const msg = e?.response?.data?.error || 'Unable to open billing portal. If you subscribed via Stripe, please try again or contact support.';
      alert(msg);
    } finally {
      setPortalLoading(false);
    }
  };

  // Always force-refetch subscription when Settings page mounts (catches return from Stripe portal)
  useEffect(() => {
    queryClient.removeQueries({ queryKey: ['subscription'] });
    queryClient.refetchQueries({ queryKey: ['subscription'] });
  }, []);

  const handleSignOut = () => {
    base44.auth.logout(createPageUrl('Home'));
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="max-w-2xl mx-auto px-4 py-8">
        <Link to={createPageUrl('Home')} className="inline-flex items-center gap-2 text-slate-500 hover:text-slate-800 mb-6 text-sm">
          <ArrowLeft className="w-4 h-4" />
          Back
        </Link>

        <h1 className="text-2xl font-semibold text-slate-900 mb-8">Settings</h1>

        <div className="space-y-4">

          {/* Account Information */}
          <div className="bg-white rounded-2xl border border-slate-100 overflow-hidden">
            <div className="flex items-center gap-3 px-5 py-4 border-b border-slate-100">
              <div className="p-2 bg-violet-50 rounded-lg">
                <User className="w-4 h-4 text-violet-600" />
              </div>
              <span className="font-medium text-slate-900">Account Information</span>
            </div>
            <div className="px-5 py-4 space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-sm text-slate-500">Name</span>
                <span className="text-sm font-medium text-slate-800">{user?.full_name || '—'}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-slate-500">Email</span>
                <span className="text-sm font-medium text-slate-800">{user?.email || '—'}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-slate-500">Member Status</span>
                {isLoading ? (
                  <span className="text-sm text-slate-400">Loading...</span>
                ) : isPremium ? (
                  <PremiumBadge size="sm" />
                ) : (
                  <span className="text-sm text-slate-500">Free</span>
                )}
              </div>
            </div>
          </div>

          {/* Notification Preferences */}
          <div className="bg-white rounded-2xl border border-slate-100 overflow-hidden">
            <div className="flex items-center gap-3 px-5 py-4 border-b border-slate-100">
              <div className="p-2 bg-blue-50 rounded-lg">
                <Bell className="w-4 h-4 text-blue-600" />
              </div>
              <span className="font-medium text-slate-900">Notification Preferences</span>
            </div>
            <div className="px-5 py-4 space-y-4">
              <div className="flex justify-between items-center">
                <div>
                  <p className="text-sm font-medium text-slate-800">Daily Reminders</p>
                  <p className="text-xs text-slate-400">Get a daily check-in prompt</p>
                </div>
                <Switch checked={notifDaily} onCheckedChange={setNotifDaily} />
              </div>
              <div className="flex justify-between items-center">
                <div>
                  <p className="text-sm font-medium text-slate-800">Peptide Reminders</p>
                  <p className="text-xs text-slate-400">Scheduled dose notifications</p>
                </div>
                <Switch checked={notifPeptide} onCheckedChange={setNotifPeptide} />
              </div>
              {isPremium && (
                <div className="flex justify-between items-center">
                  <div>
                    <p className="text-sm font-medium text-slate-800">Ascend Cycle Notifications</p>
                    <p className="text-xs text-slate-400">Cycle phase & protocol alerts</p>
                  </div>
                  <Switch checked={notifCycle} onCheckedChange={setNotifCycle} />
                </div>
              )}
            </div>
          </div>

          {/* Appearance */}
          <div className="bg-white rounded-2xl border border-slate-100 overflow-hidden">
            <div className="flex items-center gap-3 px-5 py-4 border-b border-slate-100">
              <div className="p-2 bg-amber-50 rounded-lg">
                <Palette className="w-4 h-4 text-amber-600" />
              </div>
              <span className="font-medium text-slate-900">Appearance</span>
            </div>
            <div className="px-5 py-4">
              <div className="flex justify-between items-center">
                <div>
                  <p className="text-sm font-medium text-slate-800">Dark Mode</p>
                  <p className="text-xs text-slate-400">Switch between light and dark</p>
                </div>
                <Switch checked={isDark} onCheckedChange={setIsDark} />
              </div>
            </div>
          </div>

          {/* Divider */}
          <div className="border-t border-slate-200 my-2" />

          {/* Account Actions */}
          <div className="bg-white rounded-2xl border border-slate-100 overflow-hidden">
            <div className="divide-y divide-slate-100">
              {isPremium && (
                <button
                  onClick={handleManageSubscription}
                  disabled={portalLoading}
                  className="w-full flex items-center justify-between px-5 py-4 text-left hover:bg-slate-50 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-amber-50 rounded-lg">
                      <Crown className="w-4 h-4 text-amber-500" />
                    </div>
                    <span className="text-sm font-medium text-slate-700">
                      {portalLoading ? 'Opening...' : 'Manage Subscription'}
                    </span>
                  </div>
                  <ChevronRight className="w-4 h-4 text-slate-400" />
                </button>
              )}
              <button
                onClick={handleSignOut}
                className="w-full flex items-center gap-3 px-5 py-4 text-left hover:bg-slate-50 transition-colors"
              >
                <div className="p-2 bg-red-50 rounded-lg">
                  <LogOut className="w-4 h-4 text-red-500" />
                </div>
                <span className="text-sm font-medium text-red-500">Sign Out</span>
              </button>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}