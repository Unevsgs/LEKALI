import { motion } from 'framer-motion';
import { BadgeCheck, Lock, PackageCheck, ShieldCheck, Wallet } from 'lucide-react';
import { SectionHeading } from './SectionHeading';

const steps = [
  { icon: Wallet, title: 'You pay', body: 'With eSewa, Khalti, Fonepay, ConnectIPS or cash on delivery.' },
  { icon: Lock, title: 'We hold it', body: 'Your money sits safely with Lekali, not the seller, while your order ships.' },
  { icon: PackageCheck, title: 'You confirm', body: 'Check your item and tap Confirm Delivery. Problem? Open a dispute instead.' },
  { icon: BadgeCheck, title: 'Seller gets paid', body: 'Funds release to the seller only after you are happy, or automatically after a few days.' },
];

export function ProtectSection() {
  return (
    <section className="container-x mt-24">
      <div className="relative overflow-hidden rounded-[2rem] glass p-6 sm:p-10 lg:p-14">
        <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-gradient-to-br from-violet-500/30 to-pink-500/30 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -left-24 h-72 w-72 rounded-full bg-primary/20 blur-3xl" />

        <div className="relative grid gap-10 lg:grid-cols-[1fr_1.6fr] lg:items-center">
          <div>
            <SectionHeading eyebrow="Lekali Protect" title="Buy from anyone. Trust every order." />
            <p className="-mt-2 max-w-md text-muted-foreground">
              Every purchase on Lekali is covered by escrow. Sellers never touch your money until the item is in your hands.
            </p>
            <div className="mt-6 inline-flex items-center gap-2 rounded-full bg-primary/10 px-4 py-2 text-sm font-medium text-brand">
              <ShieldCheck className="h-4 w-4" /> 100% money-back if it does not arrive
            </div>
          </div>

          <ol className="grid gap-3 sm:grid-cols-2">
            {steps.map((s, i) => (
              <motion.li
                key={s.title}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.08 }}
                className="relative rounded-2xl border bg-background/40 p-5"
              >
                <div className="flex items-center justify-between">
                  <span className="grid h-11 w-11 place-items-center rounded-xl bg-primary text-primary-foreground">
                    <s.icon className="h-5 w-5" />
                  </span>
                  <span className="font-display text-3xl font-bold text-foreground/10">0{i + 1}</span>
                </div>
                <h3 className="mt-4 font-bold text-foreground">{s.title}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{s.body}</p>
              </motion.li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
