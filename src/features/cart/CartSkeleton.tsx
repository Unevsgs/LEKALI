import { PageHeading } from '@/components/EmptyState';

export function CartSkeleton({ eyebrow, title }: { eyebrow: string; title: string }) {
  return (
    <div className="container-x py-10">
      <PageHeading eyebrow={eyebrow} title={title} />
      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_380px]" role="status" aria-label="Loading">
        <div className="space-y-3">{[0, 1, 2].map((i) => <div key={i} className="shimmer h-28 rounded-3xl border" />)}</div>
        <div className="shimmer h-64 rounded-3xl border" />
      </div>
    </div>
  );
}
