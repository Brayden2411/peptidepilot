import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { ArrowLeft, Target, Plus, Trash2, Check, Pause, Play } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Progress } from '@/components/ui/progress';
import { cn } from '@/lib/utils';

const goalOptions = [
  { id: 'sleep', label: 'Better Sleep', icon: '🌙' },
  { id: 'recovery', label: 'Faster Recovery', icon: '💪' },
  { id: 'energy', label: 'More Energy', icon: '⚡' },
  { id: 'mood', label: 'Better Mood', icon: '😊' },
  { id: 'focus', label: 'Sharper Focus', icon: '🎯' },
  { id: 'performance', label: 'Peak Performance', icon: '🏃' },
  { id: 'body_composition', label: 'Body Composition', icon: '📊' }
];

export default function Goals() {
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [newGoal, setNewGoal] = useState({
    goal_type: '',
    target_value: '',
    current_value: 0,
    priority: 'medium',
    notes: ''
  });

  const { data: goals, isLoading } = useQuery({
    queryKey: ['goals'],
    queryFn: () => base44.entities.UserGoal.list(),
    initialData: []
  });

  const createMutation = useMutation({
    mutationFn: (data) => base44.entities.UserGoal.create({
      ...data,
      target_value: parseInt(data.target_value),
      current_value: parseInt(data.current_value) || 0
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['goals'] });
      setOpen(false);
      setNewGoal({
        goal_type: '',
        target_value: '',
        current_value: 0,
        priority: 'medium',
        notes: ''
      });
    }
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.UserGoal.update(id, data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['goals'] })
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => base44.entities.UserGoal.delete(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['goals'] })
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    createMutation.mutate(newGoal);
  };

  const activeGoals = goals.filter(g => g.status === 'active');
  const achievedGoals = goals.filter(g => g.status === 'achieved');
  const pausedGoals = goals.filter(g => g.status === 'paused');

  const GoalCard = ({ goal }) => {
    const goalInfo = goalOptions.find(o => o.id === goal.goal_type);
    const progress = goal.target_value > 0 
      ? Math.min(100, (goal.current_value / goal.target_value) * 100) 
      : 0;

    return (
      <div className={cn(
        "bg-white rounded-2xl p-6 border border-slate-100",
        goal.status === 'achieved' && "bg-emerald-50 border-emerald-200",
        goal.status === 'paused' && "opacity-60"
      )}>
        <div className="flex items-start justify-between mb-4">
          <div className="flex items-center gap-3">
            <span className="text-2xl">{goalInfo?.icon || '🎯'}</span>
            <div>
              <h3 className="font-semibold text-slate-900">{goalInfo?.label || goal.goal_type}</h3>
              <p className="text-sm text-slate-500">
                Target: {goal.target_value} days
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {goal.status === 'active' && (
              <Button
                variant="ghost"
                size="icon"
                onClick={() => updateMutation.mutate({ 
                  id: goal.id, 
                  data: { status: 'paused' } 
                })}
                className="text-slate-400 hover:text-amber-500"
              >
                <Pause className="w-4 h-4" />
              </Button>
            )}
            {goal.status === 'paused' && (
              <Button
                variant="ghost"
                size="icon"
                onClick={() => updateMutation.mutate({ 
                  id: goal.id, 
                  data: { status: 'active' } 
                })}
                className="text-slate-400 hover:text-emerald-500"
              >
                <Play className="w-4 h-4" />
              </Button>
            )}
            {goal.status === 'active' && progress >= 100 && (
              <Button
                variant="ghost"
                size="icon"
                onClick={() => updateMutation.mutate({ 
                  id: goal.id, 
                  data: { status: 'achieved' } 
                })}
                className="text-slate-400 hover:text-emerald-500"
              >
                <Check className="w-4 h-4" />
              </Button>
            )}
            <Button
              variant="ghost"
              size="icon"
              onClick={() => deleteMutation.mutate(goal.id)}
              className="text-slate-400 hover:text-red-500"
            >
              <Trash2 className="w-4 h-4" />
            </Button>
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between text-sm">
            <span className="text-slate-600">Progress</span>
            <span className="font-medium">{goal.current_value || 0}/{goal.target_value}</span>
          </div>
          <Progress value={progress} className="h-2" />
        </div>

        {goal.status === 'active' && (
          <div className="flex gap-2 mt-4">
            <Button
              variant="outline"
              size="sm"
              className="flex-1 rounded-lg"
              onClick={() => updateMutation.mutate({ 
                id: goal.id, 
                data: { current_value: Math.max(0, (goal.current_value || 0) - 1) } 
              })}
            >
              -1
            </Button>
            <Button
              size="sm"
              className="flex-1 rounded-lg bg-slate-900"
              onClick={() => updateMutation.mutate({ 
                id: goal.id, 
                data: { current_value: (goal.current_value || 0) + 1 } 
              })}
            >
              +1 Day
            </Button>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="max-w-3xl mx-auto px-4 py-8">
        <Link to={createPageUrl('Home')} className="inline-flex items-center gap-2 text-slate-600 hover:text-slate-900 mb-6">
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Dashboard</span>
        </Link>

        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl font-semibold text-slate-900">My Goals</h1>
            <p className="text-slate-500">Track your wellness objectives</p>
          </div>
          
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button className="rounded-xl bg-slate-900 hover:bg-slate-800">
                <Plus className="w-4 h-4 mr-2" />
                New Goal
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-md">
              <DialogHeader>
                <DialogTitle>Set a New Goal</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4 pt-4">
                <div className="space-y-2">
                  <Label>Goal Type</Label>
                  <Select
                    value={newGoal.goal_type}
                    onValueChange={(v) => setNewGoal({ ...newGoal, goal_type: v })}
                  >
                    <SelectTrigger className="rounded-xl">
                      <SelectValue placeholder="What do you want to improve?" />
                    </SelectTrigger>
                    <SelectContent>
                      {goalOptions.map(o => (
                        <SelectItem key={o.id} value={o.id}>
                          {o.icon} {o.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>Target (days of consistency)</Label>
                  <Input
                    type="number"
                    min="1"
                    value={newGoal.target_value}
                    onChange={(e) => setNewGoal({ ...newGoal, target_value: e.target.value })}
                    className="rounded-xl"
                    placeholder="e.g., 30"
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label>Priority</Label>
                  <Select
                    value={newGoal.priority}
                    onValueChange={(v) => setNewGoal({ ...newGoal, priority: v })}
                  >
                    <SelectTrigger className="rounded-xl">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="high">High</SelectItem>
                      <SelectItem value="medium">Medium</SelectItem>
                      <SelectItem value="low">Low</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <Button
                  type="submit"
                  className="w-full rounded-xl bg-slate-900 hover:bg-slate-800"
                  disabled={createMutation.isPending}
                >
                  {createMutation.isPending ? 'Creating...' : 'Create Goal'}
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        {goals.length === 0 ? (
          <div className="bg-white rounded-2xl p-12 border border-slate-100 text-center">
            <Target className="w-12 h-12 text-slate-300 mx-auto mb-4" />
            <h3 className="font-medium text-slate-600 mb-2">No goals set yet</h3>
            <p className="text-sm text-slate-400">Create your first wellness goal to start tracking</p>
          </div>
        ) : (
          <div className="space-y-8">
            {activeGoals.length > 0 && (
              <div>
                <h2 className="text-sm font-medium text-slate-500 mb-4">Active Goals</h2>
                <div className="grid sm:grid-cols-2 gap-4">
                  {activeGoals.map(goal => (
                    <GoalCard key={goal.id} goal={goal} />
                  ))}
                </div>
              </div>
            )}

            {pausedGoals.length > 0 && (
              <div>
                <h2 className="text-sm font-medium text-slate-500 mb-4">Paused</h2>
                <div className="grid sm:grid-cols-2 gap-4">
                  {pausedGoals.map(goal => (
                    <GoalCard key={goal.id} goal={goal} />
                  ))}
                </div>
              </div>
            )}

            {achievedGoals.length > 0 && (
              <div>
                <h2 className="text-sm font-medium text-slate-500 mb-4">🏆 Achieved</h2>
                <div className="grid sm:grid-cols-2 gap-4">
                  {achievedGoals.map(goal => (
                    <GoalCard key={goal.id} goal={goal} />
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}