import { motion } from 'framer-motion';
import { Check, CircleDollarSign, Package, PackageCheck, ShieldCheck, Truck, X } from 'lucide-react';
import { cn } from '@/lib/utils';

const steps = [
  { id: 'placed', label: 'Placed', icon: ShieldCheck },
  { id: 'confirmed', label: 'Confirmed', icon: Check },
  { id: 'packed', label: 'Packed', icon: Package },
  { id: 'shipped', label: 'On the way', icon: Truck },
  { id: 'delivered', label: 'Delivered', icon: PackageCheck },
] as const;

const escrowCopy: Record<string, { title: string; body: string; tone: string }> = {
  not_funded: { title: 'Pay on delivery', body: 'You pay cash to the rider. Lekali then holds it until you confirm the order is right.', tone: 'text-sky-400' },
  held: { title: 'Lekali is holding the payment', body: 'The seller is paid only after the buyer confirms, minus Lekali commission. Problems? Open a dispute first.', tone: 'text-amber-400' },
  released: { title: 'Payment released to the seller', body: 'This order is complete. Thank you for using Lekali Protect.', tone: 'text-emerald-400' },
  refunded: { title: 'Refunded to the buyer', body: 'Lekali resolved a dispute in the buyer\u2019s favour.', tone: 'text-destructive' },
};

export function EscrowTimeline({ status, escrow }: { status: string; escrow: string }) {
  const cancelled = status === 'cancelled';
  const current = Math.max(0, steps.findIndex((s) => s.id === (status === 'awaiting_payment' ? 'placed' : status)));
  const e = escrowCopy[escrow] ?? escrowCopy.not_funded;

  return (
    <section className="rounded-3xl border bg-card/40 p-5 sm:p-6">
      {cancelled ? (
        <p className="flex items-center gap-2 font-bold text-destructive"><X className="h-5 w-5" /> This order was cancelled</p>
      ) : (
        <ol className="relative grid grid-cols-5 gap-1">
          <div aria-hidden className="absolute left-[10%] right-[10%] top-5 h-0.5 bg-muted" />
          <motion.div aria-hidden className="absolute left-[10%] top-5 h-0.5 origin-left bg-primary" initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ duration: 1, ease: [0.16, 1, 0.3, 1] }} style={{ width: `${(current / (steps.length - 1)) * 80}%` }} />
          {steps.map((s, i) => {
            const done = i <= current;
            return (
              <li key={s.id} className="relative flex flex-col items-center gap-2 text-center">
                <motion.span initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ delay: i * 0.08 }} className={cn('relative z-10 grid h-10 w-10 place-items-center rounded-full border-2 transition', done ? 'border-primary bg-primary text-primary-foreground shadow-[0_0_24px_-4px_rgba(198,255,61,0.7)]' : 'border-muted bg-background text-muted-foreground')}>
                  <s.icon className="h-4 w-4" />
                </motion.span>
                <span className={cn('text-[11px] font-bold leading-[1.2] sm:text-xs', done ? 'text-foreground' : 'text-muted-foreground')}>{s.label}</span>
              </li>
            );
          })}
        </ol>
      )}
      <div className="mt-6 flex items-start gap-3 rounded-2xl bg-muted/50 p-4">
        <CircleDollarSign className={cn('h-5 w-5 shrink-0', e.tone)} />
        <div>
          <p className={cn('text-sm font-bold', e.tone)}>{e.title}</p>
          <p className="mt-1 text-xs leading-[1.5] text-muted-foreground">{e.body}</p>
        </div>
      </div>
    </section>
  );
}
