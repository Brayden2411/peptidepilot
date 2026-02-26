import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Target } from 'lucide-react';
import { subDays, parseISO, format, eachDayOfInterval } from 'date-fns';

function calcScore(peptideLogs, reminders) {
  if (reminders.length === 0 || peptideLogs.length === 0) return null;

  const days = eachDayOfInterval({ start: subDays(new Date(), 29), end: new Date() });
  let expected = 0;
  let hit = 0;

  const DAY_MAP = { 'Sun': 0, 'Mon': 1, 'Tue': 2, 'Wed': 3, 'Thu': 4, 'Fri': 5, 'Sat': 6 };
  const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  const logsByDate = {};
  peptideLogs.filter(l => l.status === 'logged').forEach(log => {
    if (!logsByDate[log.date]) logsByDate[log.date] = [];
    logsByDate[log.date].push(log.peptide_name);
  });

  reminders.filter(r => r.is_active).forEach(reminder => {
    days.forEach(day => {
      const dayName = DAY_NAMES[day.getDay()];
      const shouldFire = !reminder.days || reminder.days.length === 0 || reminder.days.includes(dayName);
      if (!shouldFire) return;
      expected++;
      const dateStr = format(day, 'yyyy-MM-dd');
      if (logsByDate[dateStr]?.includes(reminder.peptide_name)) hit++;
    });
  });

  if (expected === 0) return null;
  return { score: Math.round((hit / expected) * 100), hit, expected };
}

export default function ConsistencyScore({ peptideLogs, reminders }) {
  const result = calcScore(peptideLogs, reminders);

  const score = result?.score ?? null;
  const color = score === null ? '#94a3b8' : score >= 80 ? '#10b981' : score >= 50 ? '#f59e0b' : '#ef4444';
  const label = score === null ? '—' : score >= 80 ? 'Excellent' : score >= 50 ? 'Good' : 'Needs Work';
  const circumference = 2 * Math.PI * 40;
  const strokeDash = score !== null ? (score / 100) * circumference : 0;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Target className="w-5 h-5 text-emerald-500" />
          Consistency Score
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col items-center justify-center py-4 gap-3">
        <svg width="120" height="120" viewBox="0 0 100 100">
          <circle cx="50" cy="50" r="40" fill="none" stroke="#e2e8f0" strokeWidth="10" />
          <circle
            cx="50" cy="50" r="40" fill="none"
            stroke={color} strokeWidth="10"
            strokeDasharray={`${strokeDash} ${circumference}`}
            strokeLinecap="round"
            transform="rotate(-90 50 50)"
            style={{ transition: 'stroke-dasharray 0.6s ease' }}
          />
          <text x="50" y="46" textAnchor="middle" fontSize="18" fontWeight="bold" fill="#1e293b">
            {score !== null ? `${score}` : '—'}
          </text>
          {score !== null && (
            <text x="50" y="60" textAnchor="middle" fontSize="8" fill="#94a3b8">out of 100</text>
          )}
        </svg>
        <div className="text-center">
          <p className="font-semibold text-slate-800" style={{ color }}>{label}</p>
          {result && (
            <p className="text-xs text-slate-400 mt-0.5">{result.hit} of {result.expected} expected doses logged (30 days)</p>
          )}
          {!result && (
            <p className="text-xs text-slate-400 mt-1">Set up a Cycle Schedule to track consistency</p>
          )}
        </div>
      </CardContent>
    </Card>
  );
}