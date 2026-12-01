import { useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import { supabase } from '@/lib/supabase';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Field, Notice, SubmitButton } from '@/features/auth/FormBits';

export const disputeReasons = {
  not_received: 'I did not receive it',
  damaged: 'It arrived damaged',
  not_as_described: 'Not as described',
  wrong_item: 'Wrong item sent',
  other: 'Something else',
} as const;

export type DisputeReason = keyof typeof disputeReasons;

export function DisputeDialog({ orderId, open, onOpenChange, onOpened }: { orderId: string; open: boolean; onOpenChange: (o: boolean) => void; onOpened: () => void }) {
  const [reason, setReason] = useState<DisputeReason>('not_received');
  const [details, setDetails] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (details.trim().length < 10) return setError('Please describe the problem in at least 10 characters.');
    setBusy(true);
    setError(null);
    const { error: err } = await supabase.rpc('open_dispute', { p_order_id: orderId, p_reason: reason, p_details: details.trim() });
    setBusy(false);
    if (err) {
      console.error('dispute failed', err);
      return setError('We could not open a dispute for this order. It may already be resolved or paid out.');
    }
    toast.success('Dispute opened. Lekali is holding the payment while we review.');
    onOpenChange(false);
    onOpened();
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg rounded-3xl">
        <DialogHeader>
          <DialogTitle className="font-display text-xl">Report a problem</DialogTitle>
          <DialogDescription>The seller is not paid while a dispute is open. Our team usually replies within 24 hours.</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div className="grid grid-cols-2 gap-2">
            {(Object.keys(disputeReasons) as DisputeReason[]).map((r) => (
              <button key={r} type="button" onClick={() => setReason(r)} aria-pressed={reason === r} className={`rounded-xl border px-3 py-2.5 text-left text-sm font-medium transition ${reason === r ? 'border-primary bg-primary/10 text-foreground' : 'text-muted-foreground hover:text-foreground'}`}>
                {disputeReasons[r]}
              </button>
            ))}
          </div>
          <Field label="What happened?" hint={`${details.length}/1000`}>
            <textarea value={details} onChange={(e) => setDetails(e.target.value)} maxLength={1000} rows={4} className="w-full rounded-xl border bg-background/60 px-4 py-3 text-sm text-foreground outline-none transition focus:border-primary/60 focus:ring-2 focus:ring-primary/20" placeholder="The package arrived with the tea tins crushed..." />
          </Field>
          {error && <Notice tone="error">{error}</Notice>}
          <SubmitButton loading={busy}>Open dispute</SubmitButton>
        </form>
      </DialogContent>
    </Dialog>
  );
}
