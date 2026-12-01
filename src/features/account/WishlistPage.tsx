import { Heart } from 'lucide-react';
import { EmptyState } from '@/components/EmptyState';
import { ProductCard } from '@/features/catalog/ProductCard';
import { useWishlist } from '@/features/wishlist/WishlistProvider';

export function WishlistPage() {
  const { items } = useWishlist();
  return (
    <section>
      <h2 className="font-display text-2xl font-bold tracking-[-0.02em] text-foreground">Wishlist</h2>
      <p className="mt-1 text-sm text-muted-foreground">Items you saved for later, on this device.</p>
      {items.length === 0 ? (
        <div className="mt-6"><EmptyState icon={Heart} title="Nothing saved yet" body="Tap the heart on any listing to keep it here." action={{ label: 'Explore listings', to: '/c/all' }} /></div>
      ) : (
        <div className="mt-6 grid grid-cols-1 gap-4 min-[480px]:grid-cols-2 xl:grid-cols-3">
          {items.map((p) => <ProductCard key={p.id} product={p} />)}
        </div>
      )}
    </section>
  );
}
