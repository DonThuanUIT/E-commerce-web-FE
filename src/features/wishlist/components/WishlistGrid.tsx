import { msg } from '../../../shared/i18n/language.ts';
import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Heart, RefreshCw, ShoppingBag, Sparkles, Trash2 } from 'lucide-react';
import { formatVND } from '../../../shared/utils/formatters';
import { useWishlist } from '../hooks/useWishlist';
import type { WishlistItem } from '../types/wishlistType';
import { ProductImage } from '../../../shared/components/ProductImage';

export const WishlistGrid: React.FC = () => {
  const { items, isLoading, isError, error, refetch, removeFromWishlist } =
    useWishlist();
  const [removingId, setRemovingId] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const handleRemove = async (productId: string, productName: string) => {
    try {
      setRemovingId(productId);
      await removeFromWishlist(productId);
      setToastMessage(msg('Removed "{0}" from wishlist.', productName));
      setTimeout(() => setToastMessage(null), 3000);
    } catch {
      setToastMessage(msg('Could not remove product. Try again.'));
      setTimeout(() => setToastMessage(null), 3000);
    } finally {
      setRemovingId(null);
    }
  };

  // 1. Loading Skeleton
  if (isLoading) {
    return (
      <div className="mx-auto min-h-screen max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="animate-pulse space-y-8">
          <div className="h-6 w-48 rounded-xs bg-mist" />
          <div className="h-4 w-96 rounded-xs bg-mist" />
          <div className="grid grid-cols-2 gap-6 sm:grid-cols-3 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="space-y-3">
                <div className="aspect-3/4 rounded-xs bg-mist" />
                <div className="h-4 w-3/4 rounded-xs bg-mist" />
                <div className="h-4 w-1/2 rounded-xs bg-mist" />
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // 2. Error State
  if (isError) {
    return (
      <div className="mx-auto flex min-h-[60vh] max-w-md flex-col items-center justify-center px-4 text-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-xs bg-mist-light text-danger">
          <Heart className="h-6 w-6" />
        </div>
        <h2 className="mt-4 text-xl font-bold text-ink">
          {msg('Could not load wishlist')}
        </h2>
        <p className="mt-2 text-sm text-ink-soft">
          {error instanceof Error
            ? error.message
            : msg('Connection failed. Try again.')}
        </p>
        <button
          type="button"
          onClick={() => refetch()}
          className="mt-6 flex items-center gap-2 rounded-xs bg-wine px-4 py-2 text-sm font-semibold text-white hover:bg-wine-deep"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          <span>{msg('Retry')}</span>
        </button>
      </div>
    );
  }

  return (
    <div className="rounded-xs border border-line bg-white p-6">
      <div>
        {/* Title & Count */}
        <div className="mb-8 border-b border-line pb-6">
          <div className="flex items-center gap-2 text-sm font-semibold text-ink-soft">
            <Heart className="h-3.5 w-3.5 fill-current text-danger" />
            <span>{msg('YOUR COLLECTION')}</span>
          </div>
          <div className="mt-2 flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-baseline">
            <h1 className="text-3xl font-extrabold text-ink">
              {msg('Wishlist')}
            </h1>
            <span className="text-sm text-ink-soft">
              {items.length} {msg('saved designs')}
            </span>
          </div>
          <p className="mt-1 text-sm text-ink-soft">
            {msg('Save your favorite pieces to complete your wardrobe.')}
          </p>
        </div>

        {/* Feedback Alert */}
        {toastMessage && (
          <div className="mb-6 rounded-xs border border-line bg-mist-light p-3 text-sm text-ink">
            {toastMessage}
          </div>
        )}

        {/* 3. Empty State */}
        {items.length === 0 ? (
          <div className="flex min-h-[50vh] flex-col items-center justify-center rounded-xs border border-dashed border-field p-8 text-center sm:p-16">
            <div className="flex h-16 w-16 items-center justify-center rounded-xs bg-mist-light text-ink-soft">
              <Heart className="h-8 w-8" />
            </div>
            <h3 className="mt-4 text-lg font-bold text-ink">
              {msg('Your wishlist is empty')}
            </h3>
            <p className="mt-2 max-w-md text-sm leading-relaxed text-ink-soft">
              {msg(
                'Explore our latest collections and tap the heart to save an item.',
              )}
            </p>
            <Link
              to="/products"
              className="mt-6 inline-flex items-center gap-2 rounded-xs bg-wine px-6 py-3 text-sm font-semibold text-white transition-all hover:bg-wine-deep active:scale-95"
            >
              <Sparkles className="h-4 w-4" />
              <span>{msg('Explore products')}</span>
            </Link>
          </div>
        ) : (
          /* 4. Product Grid */
          <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-4 lg:gap-x-6">
            {items.map((item: WishlistItem) => {
              const isRemoving = removingId === item.id;
              const displayPrice = item.minPrice || item.basePrice;

              return (
                <div
                  key={item.id}
                  className="group relative flex flex-col justify-between space-y-3"
                >
                  {/* Image Container */}
                  <div className="relative aspect-3/4 overflow-hidden rounded-xs bg-mist">
                    <ProductImage
                      src={item.primaryImageUrl}
                      alt={item.name}
                      className="h-full w-full object-cover object-center transition-transform duration-500 group-hover:scale-105"
                    />

                    {/* Remove Button */}
                    <button
                      type="button"
                      disabled={isRemoving}
                      onClick={() => handleRemove(item.id, item.name)}
                      title={msg('Remove from wishlist')}
                      className="absolute top-2.5 right-2.5 flex h-8 w-8 items-center justify-center rounded-xs bg-white/90 text-ink-soft transition-all hover:bg-mist-light hover:text-danger active:scale-95"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>

                    {/* Stock Status Tag */}
                    <div className="absolute bottom-2.5 left-2.5">
                      {item.inStock ? (
                        <span className="rounded-xs bg-ok/90 px-2 py-0.5 text-[13px] font-semibold text-white">
                          {msg('In stock')}
                        </span>
                      ) : (
                        <span className="rounded-xs bg-danger/90 px-2 py-0.5 text-[13px] font-semibold text-white">
                          {msg('Temporarily unavailable')}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Product Details */}
                  <div className="space-y-1">
                    <span className="text-[13px] text-ink-soft">
                      {item.categoryName || msg('FASHION')}
                    </span>
                    <Link
                      to={`/products/${item.slug}`}
                      className="block truncate text-sm font-semibold text-ink transition-colors hover:text-ink-soft"
                    >
                      {item.name}
                    </Link>
                    <p className="text-sm font-bold text-ink">
                      {formatVND(displayPrice)}
                    </p>
                  </div>

                  {/* CTA: View / Buy */}
                  <Link
                    to={`/products/${item.slug}`}
                    className="flex w-full items-center justify-center gap-1.5 rounded-xs border border-ink bg-white py-2 text-sm font-semibold text-ink transition-all hover:bg-wine hover:text-white"
                  >
                    <ShoppingBag className="h-3.5 w-3.5" />
                    <span>{msg('View & select size')}</span>
                  </Link>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
