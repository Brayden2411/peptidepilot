import React from 'react';
import { Download } from 'lucide-react';
import { useInstallPrompt } from '@/hooks/useInstallPrompt';

export default function InstallBanner() {
  const { canInstall, triggerInstall } = useInstallPrompt();

  if (!canInstall) return null;

  return (
    <button
      onClick={triggerInstall}
      className="w-full flex items-center justify-between gap-3 px-5 py-4 rounded-2xl bg-gradient-to-r from-violet-600/20 to-teal-600/20 border border-violet-500/30 hover:border-teal-500/50 hover:from-violet-600/30 hover:to-teal-600/30 transition-all group"
    >
      <div className="flex items-center gap-3">
        <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-violet-500 to-teal-500 flex items-center justify-center shrink-0">
          <Download className="w-4 h-4 text-white" />
        </div>
        <div className="text-left">
          <p className="text-sm font-semibold text-white">Install App</p>
          <p className="text-xs text-slate-400">Add to your home screen for quick access</p>
        </div>
      </div>
      <span className="text-xs font-semibold text-teal-400 border border-teal-500/40 rounded-lg px-3 py-1.5 group-hover:bg-teal-500/10 transition-colors shrink-0">
        Install
      </span>
    </button>
  );
}