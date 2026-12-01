import { useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { isPurchasable, useCart } from '@/features/cart/CartProvider';
import { useWishlist } from '@/features/wishlist/WishlistProvider';
import type { Product } from './types';

export function useProductActions(product: Product) {
  const navigate = useNavigate();
  const { add } = useCart();
  const { has, toggle } = useWishlist();
  const purchasable = isPurchasable(product);

  const addToCart = useCallback(
    (quantity = 1) => {
      add(product.id, quantity);
      toast.success('Added to cart', {
        description: product.title,
        action: { label: 'View cart', onClick: () => navigate('/cart') },
      });
    },
    [add, navigate, product.id, product.title],
  );

  const buyNow = useCallback(
    (quantity = 1) => {
      add(product.id, quantity);
      navigate('/checkout');
    },
    [add, navigate, product.id],
  );

  const toggleWishlist = useCallback(() => {
    const added = toggle(product.id);
    if (added) {
      toast.success('Saved to wishlist', { action: { label: 'View', onClick: () => navigate('/account/wishlist') } });
    } else {
      toast('Removed from wishlist');
    }
  }, [navigate, product.id, toggle]);

  const primary = useCallback(() => {
    if (purchasable) addToCart();
    else navigate(`/p/${product.id}?action=enquire`);
  }, [addToCart, navigate, product.id, purchasable]);

  return { purchasable, saved: has(product.id), addToCart, buyNow, toggleWishlist, primary };
}
