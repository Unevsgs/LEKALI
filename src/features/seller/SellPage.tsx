import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, BadgeCheck, BarChart3, FileCheck2, Layers, Percent, ShieldCheck, Store, Wallet } from 'lucide-react';

const steps = [
  { icon: Store, title: 'Open your shop', body: 'Pick a store name and tell us if you sell as an individual or a registered business.' },
  { icon: FileCheck2, title: 'Verify with KYC', body: 'Upload citizenship or PAN/VAT. Our team reviews within one working day.' },
  { icon: Layers, title: 'List anything', body: 'The listing form adapts to what you sell: tea, phones, bikes, rooms or services.' },
  { icon: Wallet, title: 'Get paid safely', body: 'Buyers pay into Lekali Protect. Money is released to you after delivery.' },
];

const fees = [
  { category: 'Ilam tea, honey, handicrafts', rate: '5%' },
  { category: 'Fashion, electronics, home, fresh food', rate: '8%' },
  { category: 'Digital products', rate: '10%' },
  { category: 'Classifieds, services, vehicles, property', rate: 'Free' },
];

export function SellPage() {
  return (
    <div className="container-x py-10">
      <section className="relative overflow-hidden rounded-[2rem] bg-[#C6FF3D] p-8 sm:p-14">
        <div className="relative max-w-2xl">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#0A0A0B]/70">Sell on Lekali</p>
          <h1 className="mt-3 font-display text-4xl font-bold leading-[1.1] tracking-[-0.03em] text-[#0A0A0B] sm:text-6xl">Reach buyers in all 77 districts.</h1>
          <p className="mt-5 max-w-lg text-lg leading-[1.5] text-[#0A0A0B]/75">From a tea garden in Ilam to a phone shop on New Road. Open a verified store in minutes and get paid safely.</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link to="/seller" className="inline-flex h-12 items-center gap-2 rounded-full bg-[#0A0A0B] px-6 text-sm font-bold text-[#C6FF3D] transition hover:scale-[1.02]">
              Start selling <ArrowRight className="h-4 w-4" />
            </Link>
            <a href="#fees" className="inline-flex h-12 items-center rounded-full border border-[#0A0A0B]/25 px-6 text-sm font-bold text-[#0A0A0B] transition hover:bg-[#0A0A0B]/5">See fees</a>
          </div>
        </div>
        <Store className="pointer-events-none absolute -bottom-10 -right-10 h-72 w-72 text-[#0A0A0B]/10" />
      </section>

      <section className="mt-16">
        <h2 className="font-display text-3xl font-bold tracking-[-0.03em] text-foreground">How it works</h2>
        <ol className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map(({ icon: Icon, title, body }, i) => (
            <motion.li key={title} initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.06 }} className="rounded-3xl glass p-6">
              <span className="flex items-center gap-3">
                <span className="grid h-11 w-11 place-items-center rounded-2xl bg-primary text-primary-foreground"><Icon className="h-5 w-5" /></span>
                <span className="font-display text-sm font-bold text-muted-foreground">0{i + 1}</span>
              </span>
              <h3 className="mt-5 text-lg font-bold text-foreground">{title}</h3>
              <p className="mt-2 text-sm leading-[1.5] text-muted-foreground">{body}</p>
            </motion.li>
          ))}
        </ol>
      </section>

      <section id="fees" className="mt-16 grid scroll-mt-28 gap-8 lg:grid-cols-2">
        <div>
          <h2 className="flex items-center gap-2 font-display text-3xl font-bold tracking-[-0.03em] text-foreground"><Percent className="h-7 w-7 text-brand" /> Fees & commission</h2>
          <p className="mt-3 max-w-md leading-[1.5] text-muted-foreground">No monthly fee. You pay a small commission only when you make a sale. Payouts to your bank, eSewa or Khalti.</p>
          <ul className="mt-6 space-y-3 text-sm">
            {[{ icon: ShieldCheck, text: 'Escrow protection against fake orders and chargebacks' }, { icon: BadgeCheck, text: 'Verified badge after KYC approval' }, { icon: BarChart3, text: 'Sales and stock insights in Seller Center' }].map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-center gap-3 text-foreground"><Icon className="h-4 w-4 text-brand" /> {text}</li>
            ))}
          </ul>
        </div>
        <div className="overflow-hidden rounded-3xl border">
          <table className="w-full text-sm">
            <thead className="bg-muted/50 text-left"><tr><th className="px-5 py-3 font-bold text-foreground">Category</th><th className="px-5 py-3 text-right font-bold text-foreground">Commission</th></tr></thead>
            <tbody>
              {fees.map((f) => (
                <tr key={f.category} className="border-t"><td className="px-5 py-4 text-muted-foreground">{f.category}</td><td className="px-5 py-4 text-right font-bold text-foreground">{f.rate}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
