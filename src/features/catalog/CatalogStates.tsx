import { RefreshCw, WifiOff } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useCatalog } from './CatalogProvider';

export function CardSkeleton({ className }: { className?: string }) {
  return (
    <div className={cn('overflow-hidden rounded-2xl glass', className)} aria-hidden>
      <div className="shimmer aspect-[4/3] bg-muted" />
      <div className="space-y-3 p-4">
        <div className="shimmer h-3 w-1/3 rounded-full bg-muted" />
        <div className="shimmer h-4 w-4/5 rounded-full bg-muted" />
        <div className="shimmer h-4 w-1/2 rounded-full bg-muted" />
        <div className="flex items-end justify-between pt-2">
          <div className="shimmer h-5 w-20 rounded-full bg-muted" />
          <div className="shimmer h-10 w-24 rounded-xl bg-muted" />
        </div>
      </div>
    </div>
  );
}

export function GridSkeleton({ count = 8 }: { count?: number }) {
  return (
    <div role="status" aria-label="Loading listings" className="grid grid-cols-1 gap-4 min-[480px]:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {Array.from({ length: count }, (_, i) => <CardSkeleton key={i} />)}
    </div>
  );
}

export function CatalogError({ className }: { className?: string }) {
  const { reload } = useCatalog();
  return (
    <div className={cn('flex flex-col items-center rounded-3xl glass px-6 py-16 text-center', className)}>
      <span className="grid h-14 w-14 place-items-center rounded-2xl bg-destructive/15 text-destructive">
        <WifiOff className="h-7 w-7" />
      </span>
      <h3 className="mt-5 font-display text-xl font-bold text-foreground">We couldn't load listings</h3>
      <p className="mt-2 max-w-sm text-sm leading-[1.5] text-muted-foreground">Check your connection and try again.</p>
      <button type="button" onClick={reload} className="mt-6 inline-flex h-11 items-center gap-2 rounded-full bg-primary px-5 text-sm font-bold text-primary-foreground transition hover:brightness-110 active:scale-95">
        <RefreshCw className="h-4 w-4" /> Try again
      </button>
    </div>
  );
}
