import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Calendar, CheckCircle2, XCircle, Clock } from 'lucide-react';
import { subDays, parseISO, format, differenceInMinutes, eachDayOfInterval } from 'date-fns';

export default function CycleAnalytics({ peptideLogs, reminders }) {
  const stats = React.useMemo(() => {
    if (reminders.length === 0) return null;
    const days = eachDayOfInterval({ start: subDays(new Date(), 29), end: new Date() });
    const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const logsByDate = {};
    peptideLogs.filter(l => l.status === 'logged').forEach(log => {
      if (!logsByDate[log.date]) logsByDate[log.date] = [];
      logsByDate[log.date].push(log.peptide_name);
    });

    let completed = 0;
    let missed = 0;
    const activeReminders = reminders.filter(r => r.is_active);

    activeReminders.forEach(reminder => {
      days.forEach(day => {
        const dayName = DAY_NAMES[day.getDay()];
        const shouldFire = !reminder.days || reminder.days.length === 0 || reminder.days.includes(dayName);
        if (!shouldFire) return;
        const dateStr = format(day, 'yyyy-MM-dd');
        if (logsByDate[dateStr]?.includes(reminder.peptide_name)) completed++;
        else missed++;
      });
    });

    // Average time between doses for most-used peptide
    let avgTimeBetween = null;
    if (peptideLogs.length >= 2) {
      const sorted = [...peptideLogs]
        .filter(l => l.date && l.time && l.status === 'logged')
        .sort((a, b) => new Date(`${a.date}T${a.time || '00:00'}`) - new Date(`${b.date}T${b.time || '00:00'}`));
      if (sorted.length >= 2) {
        let totalMins = 0;
        let gaps = 0;
        for (let i = 1; i < Math.min(sorted.length, 20); i++) {
          const diff = differenceInMinutes(
            new Date(`${sorted[i].date}T${sorted[i].time || '00:00'}`),
            new Date(`${sorted[i - 1].date}T${sorted[i - 1].time || '00:00'}`)
          );
          if (diff > 0) { totalMins += diff; gaps++; }
        }
        if (gaps > 0) {
          const avgMins = totalMins / gaps;
          avgTimeBetween = avgMins >= 1440
            ? `${(avgMins / 1440).toFixed(1)} days`
            : avgMins >= 60
            ? `${(avgMins / 60).toFixed(1)} hrs`
            : `${Math.round(avgMins)} min`;
        }
      }
    }

    const progress = completed + missed > 0 ? Math.round((completed / (completed + missed)) * 100) : 0;

    return { completed, missed, progress, avgTimeBetween, activeReminders: activeReminders.length };
  }, [peptideLogs, reminders]);

  if (!stats) {
    return (
      <Card>
        <CardContent className="py-10 text-center text-slate-400">
          <Calendar className="w-10 h-10 mx-auto mb-3 opacity-40" />
          <p className="text-sm">Set up a Cycle Schedule to see cycle analytics.</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Calendar className="w-5 h-5 text-teal-500" />
          Cycle Analytics (30 days)
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Progress bar */}
        <div>
          <div className="flex justify-between text-xs text-slate-500 mb-1">
            <span>Cycle Progress</span>
            <span>{stats.progress}%</span>
          </div>
          <div className="w-full h-2 bg-slate-700 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-teal-400 to-cyan-400 rounded-full transition-all"
              style={{ width: `${stats.progress}%` }}
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
        <div className="bg-teal-500/10 border border-teal-500/20 rounded-xl p-3 flex items-center gap-3">
          <CheckCircle2 className="w-5 h-5 text-teal-400 shrink-0" />
          <div>
            <p className="text-lg font-bold text-teal-300">{stats.completed}</p>
            <p className="text-xs text-teal-500">Doses Completed</p>
          </div>
        </div>
        <div className="bg-red-500/10 border border-red-500/20 rounded-xl p-3 flex items-center gap-3">
          <XCircle className="w-5 h-5 text-red-400 shrink-0" />
          <div>
            <p className="text-lg font-bold text-red-300">{stats.missed}</p>
            <p className="text-xs text-red-500">Doses Missed</p>
          </div>
        </div>
        </div>

        {stats.avgTimeBetween && (
        <div className="bg-slate-800 rounded-xl p-3 flex items-center gap-3">
          <Clock className="w-4 h-4 text-slate-400 shrink-0" />
          <div>
            <p className="text-xs text-slate-500">Avg Time Between Doses</p>
            <p className="text-sm font-semibold text-slate-200">{stats.avgTimeBetween}</p>
          </div>
        </div>
        )}
        <p className="text-xs text-slate-400">{stats.activeReminders} active reminder(s) tracked</p>
      </CardContent>
    </Card>
  );
}