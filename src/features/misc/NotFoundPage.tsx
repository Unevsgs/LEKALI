import { Link } from 'react-router-dom';
import { ArrowLeft, Compass } from 'lucide-react';

export function NotFoundPage() {
  return (
    <div className="container-x flex flex-col items-center py-24 text-center">
      <span className="grid h-16 w-16 place-items-center rounded-2xl bg-muted text-brand">
        <Compass className="h-8 w-8" />
      </span>
      <h1 className="mt-6 font-display text-4xl font-bold tracking-[-0.03em] text-foreground">Lost in the hills?</h1>
      <p className="mt-3 max-w-md text-muted-foreground">We could not find that page. It may have moved, or the link is incorrect.</p>
      <Link to="/" className="mt-8 inline-flex h-11 items-center gap-2 rounded-full bg-primary px-5 text-sm font-bold text-primary-foreground transition hover:brightness-110">
        <ArrowLeft className="h-4 w-4" /> Back to home
      </Link>
    </div>
  );
}
