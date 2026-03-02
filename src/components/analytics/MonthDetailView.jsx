import React from 'react';
import { format, parseISO, differenceInDays } from 'date-fns';
import { ArrowLeft, Download } from 'lucide-react';
import { Button } from '@/components/ui/button';
import MonthSummaryCard from './MonthSummaryCard';
import MonthPeptideHistory from './MonthPeptideHistory';
import MonthWellnessHistory from './MonthWellnessHistory';
import MonthPeptideAnalytics from './MonthPeptideAnalytics';
import MonthInsights from './MonthInsights';
import MonthTopPeptides from './MonthTopPeptides';

export default function MonthDetailView({ monthKey, peptideLogs, wellnessLogs, cycles, onBack }) {
  const label = format(parseISO(`${monthKey}-01`), 'MMMM yyyy');

  const handleExport = () => {
    const blob = new Blob([JSON.stringify({ month: monthKey, peptideLogs, wellnessLogs }, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `analytics-${monthKey}.json`;
    document.body.appendChild(a); a.click(); URL.revokeObjectURL(url); a.remove();
  };

  return (
    <div className="min-h-screen bg-slate-950">
      <div className="max-w-4xl mx-auto px-4 py-8">
        <button
          onClick={onBack}
          className="inline-flex items-center gap-2 text-slate-500 hover:text-slate-300 mb-6 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />Back to All Months
        </button>

        <div className="flex items-center justify-between mb-8">
          <h1 className="text-2xl font-semibold text-slate-200">{label}</h1>
          <Button variant="ghost" onClick={handleExport} className="text-slate-500 hover:text-slate-300 gap-2">
            <Download className="w-4 h-4" />Export
          </Button>
        </div>

        <div className="space-y-5">
          <MonthSummaryCard peptideLogs={peptideLogs} wellnessLogs={wellnessLogs} />
          <MonthPeptideHistory peptideLogs={peptideLogs} />
          <MonthWellnessHistory wellnessLogs={wellnessLogs} />
          <MonthPeptideAnalytics peptideLogs={peptideLogs} />
          <MonthInsights peptideLogs={peptideLogs} wellnessLogs={wellnessLogs} />
          <MonthTopPeptides peptideLogs={peptideLogs} />
        </div>
      </div>
    </div>
  );
}