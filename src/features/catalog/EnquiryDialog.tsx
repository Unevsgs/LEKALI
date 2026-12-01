import { useState, type FormEvent } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { supabase } from '@/lib/supabase';
import { formatNPR } from '@/lib/format';
import { useAuth } from '@/features/auth/AuthProvider';
import { Field, Notice, SubmitButton, TextInput } from '@/features/auth/FormBits';
import type { Product } from './types';

type Kind = 'offer' | 'contact' | 'booking';

export function enquiryKind(product: Product): Kind {
  if (product.template === 'classified') return 'offer';
  if (product.template === 'service') return 'booking';
  return 'contact';
}

const copy: Record<Kind, { title: string; body: string; cta: string; placeholder: string }> = {
  offer: { title: 'Make an offer', body: 'The seller can accept, decline or reply. Payment stays protected by Lekali.', cta: 'Send offer', placeholder: 'Hi, is this still available? I can pick it up this weekend.' },
  contact: { title: 'Contact seller', body: 'Ask about viewing, test rides, paperwork or price. Your number is shared only if you allow it.', cta: 'Send message', placeholder: 'Namaste, I am interested. When can I come for a viewing?' },
  booking: { title: 'Book this service', body: 'Pick a date and describe the job. The provider confirms the exact time.', cta: 'Request booking', placeholder: 'Kitchen sink is leaking under the cabinet.' },
};

function tomorrow() {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return d.toISOString().slice(0, 10);
}

export function EnquiryDialog({ product, open, onOpenChange }: { product: Product; open: boolean; onOpenChange: (open: boolean) => void }) {
  const kind = enquiryKind(product);
  const text = copy[kind];
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [amount, setAmount] = useState(String(Math.round(product.price * 0.9)));
  const [message, setMessage] = useState('');
  const [date, setDate] = useState(tomorrow());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!user) {
      toast.error('Please sign in to contact sellers.');
      navigate('/login', { state: { from: location.pathname } });
      return;
    }
    const offer = Number(amount);
    if (kind === 'offer' && (!Number.isInteger(offer) || offer < 1)) return setError('Enter a valid offer amount in rupees.');
    if (message.trim().length < 2) return setError('Please write a short message.');
    setBusy(true);
    setError(null);
    const { error: err } = await supabase.from('inquiries').insert({
      product_id: product.id,
      kind,
      offer_amount: kind === 'offer' ? offer : null,
      message: message.trim().slice(0, 500),
      preferred_date: kind === 'booking' ? date : null,
    });
    setBusy(false);
    if (err) {
      console.error('enquiry failed', err);
      setError('Could not send right now. Please try again.');
      return;
    }
    toast.success(kind === 'offer' ? `Offer of ${formatNPR(offer)} sent` : 'Sent to the seller', {
      description: 'Track replies in My account, Enquiries.',
      action: { label: 'View', onClick: () => navigate('/account/enquiries') },
    });
    setMessage('');
    onOpenChange(false);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md rounded-3xl">
        <DialogHeader className="text-left">
          <DialogTitle className="font-display text-2xl tracking-[-0.02em]">{text.title}</DialogTitle>
          <DialogDescription>{text.body}</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="mt-2 space-y-4">
          <div className="flex items-center gap-3 rounded-2xl border bg-muted/30 p-3">
            <img src={product.image} alt="" className="h-14 w-14 rounded-xl object-cover" />
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-foreground">{product.title}</p>
              <p className="text-sm font-bold text-brand">{formatNPR(product.price)}</p>
            </div>
          </div>
          {kind === 'offer' && (
            <Field label="Your offer (Rs.)">
              <TextInput inputMode="numeric" value={amount} onChange={(e) => setAmount(e.target.value.replace(/\D/g, '').slice(0, 9))} />
            </Field>
          )}
          {kind === 'booking' && (
            <Field label="Preferred date">
              <TextInput type="date" min={tomorrow()} value={date} onChange={(e) => setDate(e.target.value)} />
            </Field>
          )}
          <Field label="Message" hint={`${message.length}/500`}>
            <textarea
              value={message}
              onChange={(e) => setMessage(e.target.value.slice(0, 500))}
              rows={4}
              placeholder={text.placeholder}
              className="w-full rounded-xl border bg-background/60 px-4 py-3 text-[15px] text-foreground outline-none transition placeholder:text-muted-foreground focus:border-primary/70 focus:ring-4 focus:ring-primary/15"
            />
          </Field>
          {error && <Notice tone="error">{error}</Notice>}
          {!user && <Notice tone="warning">You will be asked to sign in before this is sent.</Notice>}
          <SubmitButton loading={busy}>{text.cta}</SubmitButton>
        </form>
      </DialogContent>
    </Dialog>
  );
}
