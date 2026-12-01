import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import type { LucideIcon } from 'lucide-react';

interface Props {
  icon: LucideIcon;
  title: string;
  body: string;
  action?: { label: string; to: string };
  children?: ReactNode;
}

export function EmptyState({ icon: Icon, title, body, action, children }: Props) {
  return (
    <div className="flex flex-col items-center rounded-3xl border border-dashed px-6 py-16 text-center">
      <span className="grid h-16 w-16 place-items-center rounded-2xl bg-primary/15 text-brand">
        <Icon className="h-8 w-8" />
      </span>
      <h2 className="mt-5 font-display text-xl font-bold tracking-[-0.02em] text-foreground">{title}</h2>
      <p className="mt-2 max-w-sm text-sm leading-[1.5] text-muted-foreground">{body}</p>
      {action && (
        <Link to={action.to} className="mt-6 inline-flex h-11 items-center rounded-full bg-primary px-5 text-sm font-bold text-primary-foreground transition hover:brightness-110">
          {action.label}
        </Link>
      )}
      {children}
    </div>
  );
}

export function PageHeading({ eyebrow, title, body }: { eyebrow: string; title: string; body?: string }) {
  return (
    <div>
      <p className="text-xs font-bold uppercase tracking-[0.2em] text-brand">{eyebrow}</p>
      <h1 className="mt-2 font-display text-3xl font-bold tracking-[-0.03em] text-foreground sm:text-4xl">{title}</h1>
      {body && <p className="mt-2 max-w-2xl leading-[1.5] text-muted-foreground">{body}</p>}
    </div>
  );
}
