import { Link } from 'react-router-dom';
import { BadgeCheck, CheckCircle2, Clock, HandCoins, Leaf, MapPin, MessageCircle, Mountain, RotateCcw, ShieldCheck, Truck, Wallet } from 'lucide-react';
import { PageHeading } from '@/components/EmptyState';

function Card({ icon: Icon, title, children }: { icon: typeof ShieldCheck; title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-3xl glass p-6">
      <span className="grid h-11 w-11 place-items-center rounded-2xl bg-primary text-primary-foreground"><Icon className="h-5 w-5" /></span>
      <h3 className="mt-5 text-lg font-bold text-foreground">{title}</h3>
      <div className="mt-2 text-sm leading-[1.5] text-muted-foreground">{children}</div>
    </div>
  );
}

export function ProtectPage() {
  const flow = [
    { icon: Wallet, title: 'You pay Lekali', body: 'Your payment is held in a protected escrow account, not sent to the seller.' },
    { icon: Truck, title: 'Seller ships', body: 'The seller packs and dispatches. You track every step in My Orders.' },
    { icon: CheckCircle2, title: 'You confirm', body: 'Received it as described? Confirm delivery and the seller is paid.' },
    { icon: RotateCcw, title: 'Or raise an issue', body: 'Wrong, damaged or missing? Open a dispute and our team steps in. Your money stays held.' },
  ];
  return (
    <div className="container-x py-10">
      <PageHeading eyebrow="Lekali Protect" title="Your money is safe until you are happy." body="Every purchase on Lekali is covered by escrow. Sellers only get paid after you receive what you ordered." />
      <ol className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {flow.map((f, i) => (
          <li key={f.title}><Card icon={f.icon} title={`${i + 1}. ${f.title}`}>{f.body}</Card></li>
        ))}
      </ol>
      <div className="mt-10 grid gap-4 md:grid-cols-3">
        <Card icon={BadgeCheck} title="Verified sellers">Every seller passes citizenship or PAN/VAT checks before listing.</Card>
        <Card icon={Clock} title="7-day protection">You have seven days after delivery to report a problem.</Card>
        <Card icon={HandCoins} title="Full refunds">Approved disputes are refunded in full to your original payment method.</Card>
      </div>
    </div>
  );
}

const faqs = [
  { id: 'returns', q: 'How do returns and refunds work?', a: 'Report an issue within 7 days of delivery from My Orders. Once the return is approved and the item is back with the seller, your money is refunded in full. Cash on delivery refunds go to your eSewa or Khalti wallet.' },
  { id: 'delivery', q: 'How long does delivery take?', a: 'Kathmandu Valley: same day or next day. Other cities: 2 to 4 days. Remote districts: up to 7 days. Orders above Rs. 2,000 ship free.' },
  { id: 'cancel', q: 'Can I cancel an order?', a: 'Yes. Open My Orders and tap Cancel while the order is still "Placed". After the seller confirms, contact support.' },
  { id: 'pay', q: 'Which payment methods are accepted?', a: 'Cash on delivery is live now. eSewa, Khalti, Fonepay and ConnectIPS are being connected and will appear at checkout.' },
  { id: 'sell', q: 'How do I become a seller?', a: 'Go to Sell on Lekali, create your store and upload your citizenship or PAN/VAT. Our team reviews within one working day.' },
];

export function HelpPage() {
  return (
    <div className="container-x py-10">
      <PageHeading eyebrow="Help Center" title="How can we help?" body="Answers to common questions, and real people when you need them." />
      <div className="mt-10 grid gap-8 lg:grid-cols-[1fr_360px]">
        <div className="space-y-3">
          {faqs.map((f) => (
            <details key={f.id} id={f.id} className="group scroll-mt-28 rounded-2xl border bg-card/40 p-5 open:border-primary/40">
              <summary className="cursor-pointer list-none font-bold text-foreground marker:hidden">{f.q}</summary>
              <p className="mt-3 text-sm leading-[1.5] text-muted-foreground">{f.a}</p>
            </details>
          ))}
          <Link to="/account/orders" className="inline-flex h-11 items-center rounded-full bg-primary px-5 text-sm font-bold text-primary-foreground transition hover:brightness-110">Track my orders</Link>
        </div>
        <aside id="contact" className="scroll-mt-28 space-y-3 rounded-3xl border bg-card/40 p-6">
          <h2 className="text-lg font-bold text-foreground">Contact support</h2>
          <p className="text-sm text-muted-foreground">Sunday to Friday, 9 AM to 7 PM. For order problems, open the order in My Orders so we see the details straight away.</p>
          <Link to="/account/orders" className="flex items-center gap-3 rounded-xl border px-4 py-3 text-sm font-medium text-foreground transition hover:border-primary/50"><Truck className="h-4 w-4 text-brand" /> Help with an order</Link>
          <Link to="/account/enquiries" className="flex items-center gap-3 rounded-xl border px-4 py-3 text-sm font-medium text-foreground transition hover:border-primary/50"><MessageCircle className="h-4 w-4 text-brand" /> My seller conversations</Link>
        </aside>
      </div>
    </div>
  );
}

export function AboutPage() {
  return (
    <div className="container-x py-10">
      <PageHeading eyebrow="About Lekali" title="Born in the hills of Ilam. Built for all of Nepal." body="Lekali connects Nepali makers, farmers and shops with buyers in every district, with payments protected end to end." />
      <section className="mt-10 grid gap-6 rounded-[2rem] border bg-card/40 p-6 sm:p-10 lg:grid-cols-[auto_1fr] lg:items-center">
        <span className="grid h-24 w-24 place-items-center rounded-3xl bg-primary font-display text-3xl font-bold text-primary-foreground">DR</span>
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-brand">Founder & owner</p>
          <h2 className="mt-2 font-display text-3xl font-bold tracking-[-0.03em] text-foreground">Devendra Rimal</h2>
          <p className="mt-1 flex items-center gap-2 text-sm font-medium text-foreground"><Leaf className="h-4 w-4 text-brand" /> Ilam Organic</p>
          <p className="mt-4 max-w-2xl leading-[1.5] text-muted-foreground">
            Lekali started with a simple idea: a tea grower in Ilam should be able to sell to a family in Kathmandu or Dhangadhi as safely as any big brand. Lekali Protect, verified sellers and nationwide delivery make that possible.
          </p>
        </div>
      </section>
      <div className="mt-6 grid gap-4 md:grid-cols-3">
        <Card icon={Mountain} title="Local first">Ilam tea, Himalayan honey, Dhaka and handicrafts sit next to the latest phones.</Card>
        <Card icon={ShieldCheck} title="Trust by design">Escrow on every order, KYC for every seller, an audit trail for every decision.</Card>
        <Card icon={MapPin} title="All 77 districts">Province, district, municipality and ward addressing built in.</Card>
      </div>
    </div>
  );
}
