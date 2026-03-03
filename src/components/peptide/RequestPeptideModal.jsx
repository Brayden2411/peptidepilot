import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { base44 } from '@/api/base44Client';
import { Check } from 'lucide-react';

export default function RequestPeptideModal({ open, onClose }) {
  const [peptideName, setPeptideName] = useState('');
  const [reason, setReason] = useState('');
  const [sent, setSent] = useState(false);
  const [sending, setSending] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSending(true);
    // Send email to admin
    await base44.integrations.Core.SendEmail({
      to: 'admin@peptidetrack.app',
      subject: `Peptide Addition Request: ${peptideName}`,
      body: `A user requested to add a peptide to the library.\n\nPeptide name: ${peptideName}\n\nReason / notes:\n${reason || 'Not provided'}`,
    });
    setSent(true);
    setSending(false);
  };

  const handleClose = () => {
    setSent(false);
    setPeptideName('');
    setReason('');
    onClose();
  };

  return (
    <Dialog open={open} onOpenChange={(v) => !v && handleClose()}>
      <DialogContent className="sm:max-w-sm bg-slate-900 border-slate-800 text-slate-200">
        <DialogHeader>
          <DialogTitle className="text-slate-100">Request Peptide Addition</DialogTitle>
        </DialogHeader>
        {sent ? (
          <div className="flex flex-col items-center gap-3 py-6">
            <div className="w-12 h-12 rounded-full bg-teal-500/20 flex items-center justify-center">
              <Check className="w-6 h-6 text-teal-400" />
            </div>
            <p className="text-slate-200 font-medium">Request sent!</p>
            <p className="text-sm text-slate-400 text-center">We'll review your request and add it to the library if approved.</p>
            <Button onClick={handleClose} className="rounded-xl bg-teal-500 hover:bg-teal-600 text-slate-950">Done</Button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4 pt-2">
            <div className="space-y-1.5">
              <Label className="text-slate-300">Peptide Name</Label>
              <Input
                value={peptideName}
                onChange={e => setPeptideName(e.target.value)}
                placeholder="e.g. BPC-157"
                required
                className="bg-slate-800 border-slate-700 text-white rounded-xl"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-slate-300">Notes <span className="text-slate-500 font-normal">(optional)</span></Label>
              <Textarea
                value={reason}
                onChange={e => setReason(e.target.value)}
                placeholder="Why should this be added?"
                rows={3}
                className="bg-slate-800 border-slate-700 text-white rounded-xl resize-none"
              />
            </div>
            <Button
              type="submit"
              disabled={sending || !peptideName.trim()}
              className="w-full rounded-xl bg-teal-500 hover:bg-teal-600 text-slate-950 font-semibold"
            >
              {sending ? 'Sending...' : 'Send Request'}
            </Button>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}