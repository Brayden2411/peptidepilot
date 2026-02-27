import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { ArrowLeft, Target, Plus, LayoutTemplate, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useSubscription } from '@/components/premium/useSubscription';
import { useAppSync } from '@/components/core/useAppSync';
import { EventBus } from '@/components/core/eventBus';
import GoalCard from '@/components/goals/GoalCard';
import GoalStats from '@/components/goals/GoalStats';
import GoalAIInsights from '@/components/goals/GoalAIInsights';
import GoalTemplates from '@/components/goals/GoalTemplates';
import AchievementModal from '@/components/goals/AchievementModal';
import { GOAL_CATEGORIES, SMART_CATEGORIES } from '@/components/goals/goalConstants';
import { useGoalAutoTracker } from '@/components/goals/useGoalAutoTracker';
import SmartGoalSuggestions from '@/components/goals/SmartGoalSuggestions';
import { format } from 'date-fns';

const emptyGoal = {
  title: '',
  goal_type: '',
  target_value: '',
  unit_label: 'days',
  priority: 'medium',
  linked_peptide: '',
  notes: '',
  milestones: []
};

export default function Goals() {
  const queryClient = useQueryClient();
  const { isPremium } = useSubscription();
  const [open, setOpen] = useState(false);
  const [templatesOpen, setTemplatesOpen] = useState(false);
  const [form, setForm] = useState(emptyGoal);
  const [achievedGoal, setAchievedGoal] = useState(null);
  const [tab, setTab] = useState('active');
  const [milestoneInput, setMilestoneInput] = useState('');

  const { data: goals, isLoading } = useQuery({
    queryKey: ['goals'],
    queryFn: () => base44.entities.UserGoal.list(),
    initialData: []
  });

  const { data: peptideLogs } = useQuery({
    queryKey: ['peptideLogs'],
    queryFn: () => base44.entities.PeptideLog.list('-date', 500),
    initialData: [],
    staleTime: 0,
    refetchOnMount: true,
    refetchOnWindowFocus: true
  });

  const { data: wellnessLogs } = useQuery({
    queryKey: ['wellnessLogs'],
    queryFn: () => base44.entities.WellnessLog.list('-date', 30),
    initialData: []
  });

  const { data: peptides } = useQuery({
    queryKey: ['peptides'],
    queryFn: () => base44.entities.Peptide.list(),
    initialData: []
  });

  const { data: reminders } = useQuery({
    queryKey: ['reminders'],
    queryFn: () => base44.entities.Reminder.list(),
    initialData: []
  });

  const { data: cycles } = useQuery({
    queryKey: ['peptideCycles'],
    queryFn: () => base44.entities.PeptideCycle.list('-start_date', 100),
    initialData: [],
    staleTime: 0,
    refetchOnMount: true
  });

  const { data: quickLogTemplates } = useQuery({
    queryKey: ['quickLogTemplates'],
    queryFn: () => base44.entities.QuickLogTemplate.list(),
    initialData: []
  });

  useAppSync();

  // Collect all peptide names from every source
  const commonPeptides = ['BPC-157', 'TB-500', 'Ipamorelin', 'CJC-1295', 'Semaglutide', 'PT-141', 'Semax', 'Selank', 'DSIP'];
  const allPeptideNames = [...new Set([
    ...commonPeptides,
    ...peptides.map(p => p.name),
    ...peptideLogs.map(l => l.peptide_name).filter(Boolean),
    ...quickLogTemplates.map(t => t.peptide_name).filter(Boolean),
    ...reminders.map(r => r.peptide_name).filter(Boolean)
  ])].sort();

  // Compute real-time derived progress for all goals
  const trackerMap = useGoalAutoTracker({ goals, peptideLogs, reminders, wellnessLogs });

  const createMutation = useMutation({
    mutationFn: async (data) => {
      const goal = await base44.entities.UserGoal.create({
        ...data,
        target_value: parseFloat(data.target_value),
        current_value: 0,
        status: 'active'
      });
      return goal;
    },
    onSuccess: () => {
      EventBus.emit(EventBus.events.GOAL_CREATED);
      setOpen(false);
      setForm(emptyGoal);
    }
  });

  const addMilestone = () => {
    const parts = milestoneInput.trim().split(' ');
    const value = parseFloat(parts[parts.length - 1]);
    if (!value || isNaN(value)) return;
    const label = parts.slice(0, -1).join(' ') || `${value} ${form.unit_label}`;
    setForm(f => ({ ...f, milestones: [...f.milestones, { label, value, completed: false }] }));
    setMilestoneInput('');
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    createMutation.mutate(form);
  };

  const activeGoals = goals.filter(g => g.status === 'active');
  const achievedGoals = goals.filter(g => g.status === 'achieved');
  const pausedGoals = goals.filter(g => g.status === 'paused');

  const today = format(new Date(), 'yyyy-MM-dd');

  const renderGoals = (list) => (
    list.length === 0
      ? <p className="text-sm text-slate-400 text-center py-8">No goals here</p>
      : <div className="grid sm:grid-cols-2 gap-4">
          {list.map(g => {
            // todayAlreadyLogged: for linked-peptide goals check peptide logs; for manual goals check last_logged_date
            let todayAlreadyLogged = false;
            if (g.linked_peptide) {
              todayAlreadyLogged = peptideLogs.some(l =>
                l.status === 'logged' &&
                l.date?.slice(0, 10) === today &&
                l.peptide_name?.toLowerCase() === g.linked_peptide?.toLowerCase()
              );
            } else {
              todayAlreadyLogged = g.last_logged_date === today;
            }
            return (
              <GoalCard
                key={g.id}
                goal={g}
                trackedData={trackerMap.get(g.id)}
                onAchieve={setAchievedGoal}
                isPremium={isPremium}
                quickLogTemplates={quickLogTemplates}
                todayAlreadyLogged={todayAlreadyLogged}
                goalEntries={[]}
              />
            );
          })}
        </div>
  );

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="max-w-4xl mx-auto px-4 py-8">
        <Link to={createPageUrl('Home')} className="inline-flex items-center gap-2 text-slate-500 hover:text-slate-800 mb-6 text-sm">
          <ArrowLeft className="w-4 h-4" /> Back
        </Link>

        <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
          <div>
            <h1 className="text-2xl font-semibold text-slate-900">My Goals</h1>
            <p className="text-sm text-slate-500 mt-0.5">Smart tracking · real-time updates · AI suggestions</p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" className="rounded-xl gap-1.5 text-sm" onClick={() => setTemplatesOpen(true)}>
              <LayoutTemplate className="w-4 h-4" /> Templates
            </Button>
            <Dialog open={open} onOpenChange={setOpen}>
              <DialogTrigger asChild>
                <Button className="rounded-xl bg-gradient-to-r from-violet-500 to-purple-600 hover:from-violet-600 hover:to-purple-700 gap-1.5">
                  <Plus className="w-4 h-4" /> New Goal
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-md max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle>Create New Goal</DialogTitle>
                </DialogHeader>
                <form onSubmit={handleSubmit} className="space-y-4 pt-2">
                  <div className="space-y-1.5">
                    <Label>Goal Type</Label>
                    <Select value={form.goal_type} onValueChange={(v) => setForm({ ...form, goal_type: v })}>
                      <SelectTrigger className="rounded-xl h-11"><SelectValue placeholder="Select goal type" /></SelectTrigger>
                      <SelectContent>
                        {GOAL_CATEGORIES.map(c => (
                          <SelectItem key={c.id} value={c.id}>{c.icon} {c.label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label>Custom Title <span className="text-slate-400 font-normal">(optional)</span></Label>
                    <Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="h-11 rounded-xl" placeholder="e.g. 30-Day BPC-157 Protocol" />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <Label>Target</Label>
                      <Input type="number" min="1" value={form.target_value} onChange={(e) => setForm({ ...form, target_value: e.target.value })} className="h-11 rounded-xl" placeholder="30" required />
                    </div>
                    <div className="space-y-1.5">
                      <Label>Unit</Label>
                      <Select value={form.unit_label} onValueChange={(v) => setForm({ ...form, unit_label: v })}>
                        <SelectTrigger className="h-11 rounded-xl"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          {['days', 'doses', 'sessions', 'weeks', 'logs'].map(u => <SelectItem key={u} value={u}>{u}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <Label>Auto-track from Peptide <span className="text-slate-400 font-normal">(optional)</span></Label>
                    <Select value={form.linked_peptide} onValueChange={(v) => setForm({ ...form, linked_peptide: v })}>
                      <SelectTrigger className="h-11 rounded-xl"><SelectValue placeholder="None — manual tracking" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value={null}>None — manual tracking</SelectItem>
                        {allPeptideNames.map(n => <SelectItem key={n} value={n}>{n}</SelectItem>)}
                      </SelectContent>
                    </Select>
                    {form.linked_peptide && <p className="text-xs text-violet-600">Progress auto-counts unique log days for {form.linked_peptide}</p>}
                  </div>
                  <div className="space-y-1.5">
                    <Label>Priority</Label>
                    <Select value={form.priority} onValueChange={(v) => setForm({ ...form, priority: v })}>
                      <SelectTrigger className="h-11 rounded-xl"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="high">🔴 High</SelectItem>
                        <SelectItem value="medium">🟡 Medium</SelectItem>
                        <SelectItem value="low">🟢 Low</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label>Milestones <span className="text-slate-400 font-normal">(optional)</span></Label>
                    <div className="flex gap-2">
                      <Input
                        value={milestoneInput}
                        onChange={(e) => setMilestoneInput(e.target.value)}
                        className="h-9 rounded-xl text-sm flex-1"
                        placeholder='e.g. "Halfway 15"'
                        onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addMilestone(); } }}
                      />
                      <Button type="button" size="sm" variant="outline" className="rounded-xl" onClick={addMilestone}>Add</Button>
                    </div>
                    {form.milestones.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 mt-1">
                        {form.milestones.map((m, i) => (
                          <span key={i} className="text-xs bg-violet-50 text-violet-600 px-2 py-1 rounded-lg flex items-center gap-1">
                            {m.label} ({m.value})
                            <button type="button" onClick={() => setForm(f => ({ ...f, milestones: f.milestones.filter((_, j) => j !== i) }))} className="text-violet-400 hover:text-red-500">×</button>
                          </span>
                        ))}
                      </div>
                    )}
                    <p className="text-xs text-slate-400">Type "Label value" e.g. "Halfway 15" and press Add</p>
                  </div>
                  <div className="space-y-1.5">
                    <Label>Notes <span className="text-slate-400 font-normal">(optional)</span></Label>
                    <Textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} className="rounded-xl resize-none" rows={2} />
                  </div>
                  <Button type="submit" className="w-full rounded-xl bg-gradient-to-r from-violet-500 to-purple-600" disabled={createMutation.isPending || !form.goal_type}>
                    {createMutation.isPending ? 'Creating...' : 'Create Goal'}
                  </Button>
                </form>
              </DialogContent>
            </Dialog>
          </div>
        </div>

        <GoalStats goals={goals} peptideLogs={peptideLogs} />

        <SmartGoalSuggestions
          peptideLogs={peptideLogs}
          cycles={cycles}
          wellnessLogs={wellnessLogs}
          goals={goals}
          onGoalCreated={() => setTab('active')}
        />

        <div className="mb-6">
          <GoalAIInsights isPremium={isPremium} goals={goals} peptideLogs={peptideLogs} wellnessLogs={wellnessLogs} />
        </div>

        {isLoading ? (
          <div className="text-center py-12 text-slate-400">Loading goals...</div>
        ) : goals.length === 0 ? (
          <div className="bg-white rounded-2xl p-12 border border-slate-100 text-center">
            <Target className="w-12 h-12 text-slate-200 mx-auto mb-4" />
            <h3 className="font-medium text-slate-600 mb-2">No goals yet</h3>
            <p className="text-sm text-slate-400 mb-4">Create a goal or start from a template</p>
            <div className="flex gap-2 justify-center">
              <Button size="sm" variant="outline" className="rounded-xl gap-1.5" onClick={() => setTemplatesOpen(true)}>
                <LayoutTemplate className="w-4 h-4" /> Browse Templates
              </Button>
              <Button size="sm" className="rounded-xl gap-1.5 bg-gradient-to-r from-violet-500 to-purple-600" onClick={() => setOpen(true)}>
                <Plus className="w-4 h-4" /> New Goal
              </Button>
            </div>
          </div>
        ) : (
          <Tabs value={tab} onValueChange={setTab}>
            <TabsList className="mb-5 bg-white border border-slate-100">
              <TabsTrigger value="active">Active ({activeGoals.length})</TabsTrigger>
              <TabsTrigger value="achieved">Achieved ({achievedGoals.length})</TabsTrigger>
              <TabsTrigger value="paused">Paused ({pausedGoals.length})</TabsTrigger>
            </TabsList>
            <TabsContent value="active">{renderGoals(activeGoals)}</TabsContent>
            <TabsContent value="achieved">{renderGoals(achievedGoals)}</TabsContent>
            <TabsContent value="paused">{renderGoals(pausedGoals)}</TabsContent>
          </Tabs>
        )}
      </div>

      <Dialog open={templatesOpen} onOpenChange={setTemplatesOpen}>
        <DialogContent className="sm:max-w-md max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Goal Templates</DialogTitle>
          </DialogHeader>
          <GoalTemplates isPremium={isPremium} onClose={() => setTemplatesOpen(false)} />
        </DialogContent>
      </Dialog>

      <AchievementModal goal={achievedGoal} onClose={() => setAchievedGoal(null)} onSetNext={() => setOpen(true)} />
    </div>
  );
}