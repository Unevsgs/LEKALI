import type { ReactNode } from 'react';
import { motion } from 'framer-motion';
import { BadgeCheck, ShieldCheck, Wallet } from 'lucide-react';

const perks = [
  { icon: ShieldCheck, title: 'Lekali Protect', body: 'Your money is held safely until you confirm delivery.' },
  { icon: BadgeCheck, title: 'Verified sellers', body: 'Every shop passes citizenship or PAN/VAT checks.' },
  { icon: Wallet, title: 'Pay your way', body: 'eSewa, Khalti, Fonepay, ConnectIPS or cash on delivery.' },
];

export function AuthShell({ eyebrow, title, subtitle, children }: { eyebrow: string; title: string; subtitle: string; children: ReactNode }) {
  return (
    <div className="container-x py-8 md:py-14">
      <div className="grid overflow-hidden rounded-[28px] border bg-card/40 lg:grid-cols-[1.05fr_1fr]">
        <aside className="relative hidden min-h-[640px] overflow-hidden lg:block">
          <img src="/hero-ilam.webp" alt="" className="absolute inset-0 h-full w-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-black via-black/60 to-black/10" />
          <div className="relative flex h-full flex-col justify-end p-10 text-white">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#C6FF3D]">Nepal's marketplace</p>
            <h2 className="mt-3 max-w-md font-display text-4xl font-bold leading-[1.1] tracking-[-0.03em]">
              From Ilam tea gardens to your doorstep.
            </h2>
            <ul className="mt-8 space-y-4">
              {perks.map(({ icon: Icon, title: t, body }, i) => (
                <motion.li
                  key={t}
                  initial={{ opacity: 0, x: -12 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.15 + i * 0.1 }}
                  className="flex items-start gap-3 rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur-md"
                >
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-[#C6FF3D] text-black">
                    <Icon className="h-[18px] w-[18px]" />
                  </span>
                  <span>
                    <span className="block text-sm font-bold">{t}</span>
                    <span className="block text-sm leading-[1.5] text-white/70">{body}</span>
                  </span>
                </motion.li>
              ))}
            </ul>
          </div>
        </aside>

        <section className="relative px-5 py-10 sm:px-10 md:py-14 lg:px-14">
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="mx-auto w-full max-w-md">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-brand">{eyebrow}</p>
            <h1 className="mt-3 font-display text-3xl font-bold leading-[1.15] tracking-[-0.03em] text-foreground sm:text-4xl">{title}</h1>
            <p className="mt-3 leading-[1.5] text-muted-foreground">{subtitle}</p>
            <div className="mt-8">{children}</div>
          </motion.div>
        </section>
      </div>
    </div>
  );
}
