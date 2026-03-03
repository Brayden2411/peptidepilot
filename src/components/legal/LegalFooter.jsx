import React from 'react';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';

export default function LegalFooter() {
  return (
    <div className="border-t border-slate-800 pt-4 mt-6 flex flex-wrap gap-x-4 gap-y-1">
      <Link to={createPageUrl('TermsOfService')} className="text-xs text-slate-500 hover:text-teal-400 transition-colors">Terms of Service</Link>
      <Link to={createPageUrl('PrivacyPolicy')} className="text-xs text-slate-500 hover:text-teal-400 transition-colors">Privacy Policy</Link>
      <Link to={createPageUrl('HealthDisclaimer')} className="text-xs text-slate-500 hover:text-amber-400 transition-colors">Health Disclaimer</Link>
    </div>
  );
}