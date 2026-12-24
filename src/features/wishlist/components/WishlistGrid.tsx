import { msg } from '../../../shared/i18n/language.ts';
import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Trash2 } from 'lucide-react';
import { StatusMark } from '../../../shared/components/statusMark';
import { formatVND } from '../../../shared/utils/formatters';
import { useWishlist } from '../hooks/useWishlist';
import type { WishlistItem } from '../types/wishlistType';
import { ProductImage } from '../../../shared/components/ProductImage';

const GRID_CLASS =
  'grid grid-cols-2 gap-x-3 gap-y-9 sm:grid-cols-3 lg:gap-x-5 lg:gap-y-14';

/**
 * Saved products of the signed-in customer, each with its stock and a way to
 * remove it.
 *
 * @returns {React.JSX.Element} Wishlist section of the account pages.
 */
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
      <div className="animate-pulse">
        <div className="mb-10 h-10 w-64 bg-mist" />
        <div className={GRID_CLASS}>
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i}>
              <div className="aspect-4/5 bg-mist" />
              <div className="mt-3.5 h-4 w-3/4 bg-mist" />
              <div className="mt-2 h-4 w-1/2 bg-mist" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  // 2. Error State
  if (isError) {
    return (
      <div className="flex max-w-xl flex-col items-start gap-5">
        <h2 className="type-h2">{msg('Could not load wishlist')}</h2>
        <p role="alert" className="notice w-full text-danger">
          {error instanceof Error
            ? error.message
            : msg('Connection failed. Try again.')}
        </p>
        <button
          type="button"
          onClick={() => refetch()}
          className="btn btn-outline"
        >
          {msg('Retry')}
        </button>
      </div>
    );
  }

  return (
    <div>
      {/* Title & Count */}
      <div className="flex flex-wrap items-baseline justify-between gap-x-8 gap-y-1 pb-7 lg:pb-10">
        <h1 className="type-h1">{msg('Wishlist')}</h1>
        {items.length > 0 && (
          <p className="text-ink-soft">
            {items.length} {msg('saved designs')}
          </p>
        )}
      </div>

      {/* Feedback Alert */}
      {toastMessage && (
        <p role="status" className="notice mb-7">
          {toastMessage}
        </p>
      )}

      {/* 3. Empty State */}
      {items.length === 0 ? (
        <div className="max-w-[520px] border-t border-ink pt-7">
          <h2 className="type-h3">{msg('Your wishlist is empty')}</h2>
          <p className="pt-2 pb-6 text-ink-soft">
            {msg(
              'Explore our latest collections and tap the heart to save an item.',
            )}
          </p>
          <Link to="/products" className="btn btn-primary">
            {msg('Explore products')}
          </Link>
        </div>
      ) : (
        /* 4. Product Grid */
        <div className={GRID_CLASS}>
          {items.map((item: WishlistItem) => {
            const isRemoving = removingId === item.id;
            const displayPrice = item.minPrice || item.basePrice;

            return (
              <article
                key={item.id}
                className="group relative flex min-w-0 flex-col"
              >
                <div className="relative aspect-4/5 overflow-hidden bg-mist">
                  <ProductImage
                    src={item.primaryImageUrl}
                    alt={item.name}
                    className="size-full object-cover object-center transition-transform duration-600 ease-[cubic-bezier(.2,.7,.2,1)] group-hover:scale-[1.03] motion-reduce:transform-none"
                  />

                  {/* Remove Button */}
                  <button
                    type="button"
                    disabled={isRemoving}
                    onClick={() => handleRemove(item.id, item.name)}
                    title={msg('Remove from wishlist')}
                    aria-label={`${msg('Remove from wishlist')}: ${item.name}`}
                    className="btn-icon absolute top-0 right-0 bg-white"
                  >
                    <Trash2
                      aria-hidden="true"
                      className="size-5"
                      strokeWidth={1.6}
                    />
                  </button>
                </div>

                {/* Product Details */}
                <div className="flex-1 pt-3 pb-4">
                  {item.categoryName && (
                    <p className="text-sm leading-5 text-ink-soft">
                      {item.categoryName}
                    </p>
                  )}
                  <Link
                    to={`/products/${item.slug}`}
                    className="line-clamp-2 text-[15px] leading-5.5 font-[550] underline-offset-4 hover:underline sm:text-base"
                  >
                    {item.name}
                  </Link>
                  <p className="pb-1.5 text-[15px] leading-5.5 font-[550] sm:text-base">
                    {formatVND(displayPrice)}
                  </p>
                  {item.inStock ? (
                    <StatusMark tone="ok">{msg('In stock')}</StatusMark>
                  ) : (
                    <div className="[&>span]:whitespace-normal">
                      <StatusMark tone="danger" hollow>
                        {msg('Temporarily unavailable')}
                      </StatusMark>
                    </div>
                  )}
                </div>

                {/* CTA: View / Buy */}
                <Link
                  to={`/products/${item.slug}`}
                  className="btn btn-outline min-h-11 w-full px-2"
                >
                  {msg('View and choose a size')}
                </Link>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
