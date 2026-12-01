import { Link } from 'react-router-dom';
import { ArrowLeft, type LucideIcon } from 'lucide-react';

interface Props {
  icon: LucideIcon;
  eyebrow: string;
  title: string;
  body: string;
  features: string[];
}

export function ComingSoonPage({ icon: Icon, eyebrow, title, body, features }: Props) {
  return (
    <div className="container-x pt-10">
      <div className="relative overflow-hidden rounded-[2rem] glass p-8 sm:p-14">
        <div className="pointer-events-none absolute -right-20 -top-20 h-72 w-72 rounded-full bg-gradient-to-br from-violet-500/25 to-pink-500/25 blur-3xl" />
        <div className="relative max-w-2xl">
          <span className="grid h-14 w-14 place-items-center rounded-2xl bg-primary text-primary-foreground">
            <Icon className="h-7 w-7" />
          </span>
          <p className="mt-6 text-xs font-bold uppercase tracking-[0.2em] text-brand">{eyebrow}</p>
          <h1 className="mt-2 font-display text-3xl font-bold tracking-[-0.03em] text-foreground sm:text-5xl">{title}</h1>
          <p className="mt-4 text-muted-foreground">{body}</p>
          <ul className="mt-8 grid gap-2 sm:grid-cols-2">
            {features.map((f) => (
              <li key={f} className="flex items-center gap-2 rounded-xl border bg-background/40 px-4 py-3 text-sm text-foreground">
                <span className="h-1.5 w-1.5 rounded-full bg-primary" /> {f}
              </li>
            ))}
          </ul>
          <Link to="/" className="mt-8 inline-flex h-11 items-center gap-2 rounded-full border px-5 text-sm font-medium text-foreground transition hover:border-primary/50 hover:text-brand">
            <ArrowLeft className="h-4 w-4" /> Keep shopping
          </Link>
        </div>
      </div>
    </div>
  );
}
