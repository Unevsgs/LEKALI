import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';

interface Props {
  eyebrow: string;
  title: string;
  action?: { label: string; to: string };
  children?: ReactNode;
}

export function SectionHeading({ eyebrow, title, action, children }: Props) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4 md:mb-8">
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-brand">{eyebrow}</p>
        <h2 className="mt-2 font-display text-2xl font-bold tracking-[-0.03em] text-foreground sm:text-3xl lg:text-4xl">{title}</h2>
      </div>
      <div className="flex items-center gap-3">
        {children}
        {action && (
          <Link to={action.to} className="group inline-flex items-center gap-1.5 text-sm font-medium text-foreground hover:text-brand">
            {action.label}
            <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
          </Link>
        )}
      </div>
    </div>
  );
}
