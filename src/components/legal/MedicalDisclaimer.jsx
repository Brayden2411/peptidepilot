import React from 'react';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { AlertTriangle } from 'lucide-react';

/**
 * MedicalDisclaimer — reusable inline disclaimer banner for premium modules.
 * Usage: <MedicalDisclaimer /> or <MedicalDisclaimer compact />
 */
export default function MedicalDisclaimer({ compact = false }) {
  if (compact) {
    return (
      <p className="text-xs text-slate-500 flex items-center gap-1.5">
        <AlertTriangle className="w-3 h-3 text-amber-400 shrink-0" />
        <span>
          <Link to={createPageUrl('HealthDisclaimer')} className="text-amber-400 hover:underline">
            Not medical advice.
          </Link>
          {' '}Educational purposes only.
        </span>
      </p>
    );
  }

  return (
    <div className="bg-amber-500/5 border border-amber-500/20 rounded-xl px-4 py-3 flex items-start gap-3">
      <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
      <p className="text-xs text-slate-400 leading-relaxed">
        This platform provides educational and behavioral wellness insights only. It does not provide medical advice, diagnosis, or treatment. Consult a licensed healthcare professional before making health decisions.{' '}
        <Link to={createPageUrl('HealthDisclaimer')} className="text-amber-400 hover:underline">
          Learn more.
        </Link>
      </p>
    </div>
  );
}