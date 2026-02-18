import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { ArrowLeft, Calendar, Clock, Plus, Trash2, Bell, BellOff } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { cn } from '@/lib/utils';

const daysOfWeek = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

const commonPeptides = [
  "BPC-157", "TB-500", "Ipamorelin", "CJC-1295", "Sermorelin", 
  "Tesamorelin", "GHK-Cu", "Epithalon", "DSIP", "Selank"
];

export default function Schedule() {
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [newReminder, setNewReminder] = useState({
    peptide_name: '',
    time: '08:00',
    days: [],
    dosage: '',
    unit: 'mcg',
    is_active: true
  });

  const { data: reminders, isLoading } = useQuery({
    queryKey: ['reminders'],
    queryFn: () => base44.entities.Reminder.list(),
    initialData: []
  });

  const createMutation = useMutation({
    mutationFn: (data) => base44.entities.Reminder.create({
      ...data,
      dosage: parseFloat(data.dosage)
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['reminders'] });
      setOpen(false);
      setNewReminder({
        peptide_name: '',
        time: '08:00',
        days: [],
        dosage: '',
        unit: 'mcg',
        is_active: true
      });
    }
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.Reminder.update(id, data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['reminders'] })
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => base44.entities.Reminder.delete(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['reminders'] })
  });

  const toggleDay = (day) => {
    setNewReminder(prev => ({
      ...prev,
      days: prev.days.includes(day)
        ? prev.days.filter(d => d !== day)
        : [...prev.days, day]
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    createMutation.mutate(newReminder);
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="max-w-3xl mx-auto px-4 py-8">
        <Link to={createPageUrl('Home')} className="inline-flex items-center gap-2 text-slate-600 hover:text-slate-900 mb-6">
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Dashboard</span>
        </Link>

        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-semibold text-slate-900">My Schedule</h1>
            <p className="text-slate-500">Manage your peptide reminders</p>
          </div>
          
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button className="rounded-xl bg-gradient-to-r from-rose-500 to-pink-600 hover:from-rose-600 hover:to-pink-700">
                <Plus className="w-4 h-4 mr-2" />
                Add Reminder
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-md">
              <DialogHeader>
                <DialogTitle>New Reminder</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4 pt-4">
                <div className="space-y-2">
                  <Label>Peptide</Label>
                  <Select
                    value={newReminder.peptide_name}
                    onValueChange={(v) => setNewReminder({ ...newReminder, peptide_name: v })}
                  >
                    <SelectTrigger className="rounded-xl">
                      <SelectValue placeholder="Select peptide" />
                    </SelectTrigger>
                    <SelectContent>
                      {commonPeptides.map(p => (
                        <SelectItem key={p} value={p}>{p}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Dosage</Label>
                    <Input
                      type="number"
                      step="0.1"
                      value={newReminder.dosage}
                      onChange={(e) => setNewReminder({ ...newReminder, dosage: e.target.value })}
                      className="rounded-xl"
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Unit</Label>
                    <Select
                      value={newReminder.unit}
                      onValueChange={(v) => setNewReminder({ ...newReminder, unit: v })}
                    >
                      <SelectTrigger className="rounded-xl">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="mcg">mcg</SelectItem>
                        <SelectItem value="mg">mg</SelectItem>
                        <SelectItem value="IU">IU</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label>Time</Label>
                  <Input
                    type="time"
                    value={newReminder.time}
                    onChange={(e) => setNewReminder({ ...newReminder, time: e.target.value })}
                    className="rounded-xl"
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label>Days</Label>
                  <div className="flex gap-2">
                    {daysOfWeek.map(day => (
                      <button
                        key={day}
                        type="button"
                        onClick={() => toggleDay(day)}
                        className={cn(
                          "w-10 h-10 rounded-lg text-sm font-medium transition-all",
                          newReminder.days.includes(day)
                            ? "bg-rose-500 text-white"
                            : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                        )}
                      >
                        {day.charAt(0)}
                      </button>
                    ))}
                  </div>
                </div>

                <Button
                  type="submit"
                  className="w-full rounded-xl bg-gradient-to-r from-rose-500 to-pink-600 hover:from-rose-600 hover:to-pink-700"
                  disabled={createMutation.isPending}
                >
                  {createMutation.isPending ? 'Creating...' : 'Create Reminder'}
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        {reminders.length === 0 ? (
          <div className="bg-white rounded-2xl p-12 border border-slate-100 text-center">
            <Calendar className="w-12 h-12 text-slate-300 mx-auto mb-4" />
            <h3 className="font-medium text-slate-600 mb-2">No reminders yet</h3>
            <p className="text-sm text-slate-400">Create your first reminder to stay on track</p>
          </div>
        ) : (
          <div className="space-y-4">
            {reminders.map(reminder => (
              <div
                key={reminder.id}
                className={cn(
                  "bg-white rounded-2xl p-6 border border-slate-100 transition-opacity",
                  !reminder.is_active && "opacity-60"
                )}
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-start gap-4">
                    <div className={cn(
                      "w-12 h-12 rounded-xl flex items-center justify-center",
                      reminder.is_active ? "bg-rose-50" : "bg-slate-100"
                    )}>
                      {reminder.is_active ? (
                        <Bell className="w-6 h-6 text-rose-500" />
                      ) : (
                        <BellOff className="w-6 h-6 text-slate-400" />
                      )}
                    </div>
                    <div>
                      <h3 className="font-semibold text-slate-900">{reminder.peptide_name}</h3>
                      <p className="text-sm text-slate-500">
                        {reminder.dosage} {reminder.unit} at {reminder.time}
                      </p>
                      <div className="flex gap-1 mt-2">
                        {daysOfWeek.map(day => (
                          <span
                            key={day}
                            className={cn(
                              "w-6 h-6 rounded text-xs flex items-center justify-center",
                              (reminder.days || []).includes(day)
                                ? "bg-rose-100 text-rose-600 font-medium"
                                : "bg-slate-50 text-slate-300"
                            )}
                          >
                            {day.charAt(0)}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-4">
                    <div className="flex items-center gap-2">
                      <span className="text-sm text-slate-500">
                        {reminder.is_active ? 'Active' : 'Paused'}
                      </span>
                      <Switch
                        checked={reminder.is_active}
                        onCheckedChange={(checked) => 
                          updateMutation.mutate({ 
                            id: reminder.id, 
                            data: { is_active: checked } 
                          })
                        }
                      />
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => deleteMutation.mutate(reminder.id)}
                      className="text-slate-400 hover:text-red-500"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}