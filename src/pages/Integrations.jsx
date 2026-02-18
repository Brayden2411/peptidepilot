import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { 
  ArrowLeft, Watch, Smartphone, Heart, Moon, Footprints, 
  Activity, Check, X, RefreshCw, Lock, Crown, Unplug, Loader2
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';
import { useSubscription } from '@/components/premium/useSubscription';
import PremiumBadge from '@/components/premium/PremiumBadge';
import PermissionsDialog from '@/components/integrations/PermissionsDialog';

const providers = [
  {
    id: 'garmin',
    name: 'Garmin Connect',
    icon: Watch,
    color: 'from-blue-500 to-cyan-500',
    bgColor: 'bg-blue-50',
    textColor: 'text-blue-600',
    description: 'Sync activity, sleep, heart rate, and recovery data from your Garmin device',
    dataTypes: ['sleep', 'heart_rate', 'steps', 'recovery', 'stress']
  },
  {
    id: 'samsung_health',
    name: 'Samsung Health',
    icon: Smartphone,
    color: 'from-indigo-500 to-purple-500',
    bgColor: 'bg-indigo-50',
    textColor: 'text-indigo-600',
    description: 'Connect Samsung Health to sync sleep, activity, and biometric data',
    dataTypes: ['sleep', 'heart_rate', 'steps', 'stress', 'blood_oxygen']
  },
  {
    id: 'apple_health',
    name: 'Apple Health',
    icon: Heart,
    color: 'from-rose-500 to-pink-500',
    bgColor: 'bg-rose-50',
    textColor: 'text-rose-600',
    description: 'Sync Apple Health data including sleep, heart rate, and activity rings',
    dataTypes: ['sleep', 'heart_rate', 'steps', 'recovery', 'hrv']
  }
];

const dataTypeLabels = {
  sleep: { label: 'Sleep', icon: Moon },
  heart_rate: { label: 'Heart Rate', icon: Heart },
  steps: { label: 'Steps', icon: Footprints },
  recovery: { label: 'Recovery', icon: Activity },
  stress: { label: 'Stress', icon: Activity },
  blood_oxygen: { label: 'Blood Oxygen', icon: Heart },
  hrv: { label: 'HRV', icon: Activity }
};

export default function Integrations() {
  const queryClient = useQueryClient();
  const { isPremium, isLoading: subLoading } = useSubscription();
  const [connecting, setConnecting] = useState(null);
  const [permissionsDialog, setPermissionsDialog] = useState({ open: false, provider: null });

  const { data: integrations, isLoading } = useQuery({
    queryKey: ['healthIntegrations'],
    queryFn: () => base44.entities.HealthIntegration.list(),
    initialData: []
  });

  const connectMutation = useMutation({
    mutationFn: async (providerId) => {
      const existing = integrations.find(i => i.provider === providerId);
      if (existing) {
        return base44.entities.HealthIntegration.update(existing.id, {
          status: 'connected',
          last_sync: new Date().toISOString(),
          data_types: providers.find(p => p.id === providerId)?.dataTypes || []
        });
      }
      return base44.entities.HealthIntegration.create({
        provider: providerId,
        status: 'connected',
        last_sync: new Date().toISOString(),
        sync_enabled: true,
        data_types: providers.find(p => p.id === providerId)?.dataTypes || []
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['healthIntegrations'] });
      setConnecting(null);
    }
  });

  const disconnectMutation = useMutation({
    mutationFn: async (providerId) => {
      const existing = integrations.find(i => i.provider === providerId);
      if (existing) {
        return base44.entities.HealthIntegration.update(existing.id, {
          status: 'disconnected'
        });
      }
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['healthIntegrations'] })
  });

  const toggleSyncMutation = useMutation({
    mutationFn: async ({ id, enabled }) => {
      return base44.entities.HealthIntegration.update(id, { sync_enabled: enabled });
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['healthIntegrations'] })
  });

  const handleConnect = (providerId) => {
    const needsPermissions = ['apple_health', 'samsung_health'].includes(providerId);
    if (needsPermissions) {
      const provider = providers.find(p => p.id === providerId);
      setPermissionsDialog({ open: true, provider });
    } else {
      doConnect(providerId);
    }
  };

  const doConnect = (providerId) => {
    setConnecting(providerId);
    setTimeout(() => {
      connectMutation.mutate(providerId);
    }, 1500);
  };

  const getIntegration = (providerId) => integrations.find(i => i.provider === providerId);

  if (!isPremium && !subLoading) {
    return (
      <div className="min-h-screen bg-slate-50">
        <div className="max-w-4xl mx-auto px-4 py-8">
          <Link to={createPageUrl('Home')} className="inline-flex items-center gap-2 text-slate-600 hover:text-slate-900 mb-6">
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Dashboard</span>
          </Link>

          <div className="bg-white rounded-3xl border border-slate-100 overflow-hidden">
            <div className="bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 p-12 text-center">
              <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-amber-500 to-orange-500 flex items-center justify-center mx-auto mb-6">
                <Lock className="w-10 h-10 text-white" />
              </div>
              <h1 className="text-3xl font-semibold text-white mb-3">Health Integrations</h1>
              <p className="text-slate-400 max-w-md mx-auto mb-8">
                Connect your wearables to sync biometric data and unlock AI-powered insights based on real-world health metrics.
              </p>
              <Link to={createPageUrl('Premium')}>
                <Button className="bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 rounded-xl h-12 px-8 text-base">
                  <Crown className="w-5 h-5 mr-2" />
                  Upgrade to Premium
                </Button>
              </Link>
            </div>

            <div className="p-8 opacity-50 pointer-events-none">
              <div className="grid gap-4">
                {providers.map(provider => (
                  <div key={provider.id} className="bg-slate-100 rounded-xl h-32 animate-pulse" />
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="max-w-4xl mx-auto px-4 py-8">
        <Link to={createPageUrl('Home')} className="inline-flex items-center gap-2 text-slate-600 hover:text-slate-900 mb-6">
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Dashboard</span>
        </Link>

        <div className="flex items-center gap-3 mb-2">
          <h1 className="text-2xl font-semibold text-slate-900">Health Integrations</h1>
          <PremiumBadge size="sm" />
        </div>
        <p className="text-slate-500 mb-8">Connect your wearables to sync biometric data automatically</p>

        <div className="space-y-4">
          {providers.map(provider => {
            const integration = getIntegration(provider.id);
            const isConnected = integration?.status === 'connected';
            const isConnecting = connecting === provider.id;

            return (
              <div
                key={provider.id}
                className={cn(
                  "bg-white rounded-2xl border overflow-hidden transition-all",
                  isConnected ? "border-emerald-200" : "border-slate-100"
                )}
              >
                <div className="p-6">
                  <div className="flex items-start gap-4">
                    <div className={cn(
                      "w-14 h-14 rounded-xl flex items-center justify-center bg-gradient-to-br",
                      provider.color
                    )}>
                      <provider.icon className="w-7 h-7 text-white" />
                    </div>
                    
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <h3 className="font-semibold text-slate-900">{provider.name}</h3>
                        {isConnected && (
                          <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full">
                            <Check className="w-3 h-3" />
                            Connected
                          </span>
                        )}
                      </div>
                      <p className="text-sm text-slate-500 mb-3">{provider.description}</p>
                      
                      {isConnected && (
                        <div className="flex flex-wrap gap-2">
                          {(integration.data_types || provider.dataTypes).map(type => {
                            const typeInfo = dataTypeLabels[type];
                            return (
                              <span
                                key={type}
                                className={cn("inline-flex items-center gap-1 text-xs px-2 py-1 rounded-full", provider.bgColor, provider.textColor)}
                              >
                                {typeInfo?.icon && <typeInfo.icon className="w-3 h-3" />}
                                {typeInfo?.label || type}
                              </span>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    <div className="flex items-center gap-3">
                      {isConnected ? (
                        <>
                          <div className="flex items-center gap-2">
                            <span className="text-sm text-slate-500">Sync</span>
                            <Switch
                              checked={integration.sync_enabled !== false}
                              onCheckedChange={(checked) => 
                                toggleSyncMutation.mutate({ id: integration.id, enabled: checked })
                              }
                            />
                          </div>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => disconnectMutation.mutate(provider.id)}
                            className="text-slate-500 hover:text-rose-600 hover:border-rose-200"
                          >
                            <Unplug className="w-4 h-4 mr-1" />
                            Disconnect
                          </Button>
                        </>
                      ) : (
                        <Button
                          onClick={() => handleConnect(provider.id)}
                          disabled={isConnecting}
                          className={cn(
                            "rounded-xl bg-gradient-to-r",
                            provider.color
                          )}
                        >
                          {isConnecting ? (
                            <>
                              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                              Connecting...
                            </>
                          ) : (
                            'Connect'
                          )}
                        </Button>
                      )}
                    </div>
                  </div>

                  {isConnected && integration.last_sync && (
                    <div className="mt-4 pt-4 border-t border-slate-100 flex items-center justify-between">
                      <span className="text-sm text-slate-500">
                        Last synced: {format(new Date(integration.last_sync), 'MMM d, yyyy h:mm a')}
                      </span>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-slate-500"
                        onClick={() => connectMutation.mutate(provider.id)}
                      >
                        <RefreshCw className="w-4 h-4 mr-1" />
                        Sync Now
                      </Button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        <PermissionsDialog
          open={permissionsDialog.open}
          onOpenChange={(open) => setPermissionsDialog(prev => ({ ...prev, open }))}
          provider={permissionsDialog.provider}
          onAllow={() => {
            setPermissionsDialog(prev => ({ ...prev, open: false }));
            doConnect(permissionsDialog.provider?.id);
          }}
        />

        <div className="mt-8 bg-gradient-to-br from-slate-50 to-slate-100 rounded-2xl p-6 border border-slate-200">
          <h3 className="font-semibold text-slate-900 mb-2">How it works</h3>
          <ul className="space-y-2 text-sm text-slate-600">
            <li className="flex items-start gap-2">
              <Check className="w-4 h-4 text-emerald-500 mt-0.5 flex-shrink-0" />
              Connect your device to securely authorize data access
            </li>
            <li className="flex items-start gap-2">
              <Check className="w-4 h-4 text-emerald-500 mt-0.5 flex-shrink-0" />
              Sleep, heart rate, steps, and recovery data sync automatically
            </li>
            <li className="flex items-start gap-2">
              <Check className="w-4 h-4 text-emerald-500 mt-0.5 flex-shrink-0" />
              AI analyzes your biometrics alongside peptide logs for deeper insights
            </li>
            <li className="flex items-start gap-2">
              <Check className="w-4 h-4 text-emerald-500 mt-0.5 flex-shrink-0" />
              Disconnect anytime—your data privacy is our priority
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
}