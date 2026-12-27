import { categoryLabel } from '../../../shared/i18n/labels.ts';
import { msg } from '../../../shared/i18n/language.ts';
import { localizeApiError } from '../../../shared/api/localizeApiError.ts';
import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { X } from 'lucide-react';
import { formatVND } from '../../../shared/utils/formatters';
import { ProductGridSkeleton } from '../../catalog/components/productGridSkeleton';
import { useWishlist } from '../hooks/useWishlist';
import type { WishlistItem } from '../types/wishlistType';
import { ProductImage } from '../../../shared/components/ProductImage';

/** Saved products of the signed-in customer. */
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

  return (
    <div>
      <div className="shop-title flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 max-sm:pb-4">
        <h1 className="shop-h1">{msg('Wishlist')}</h1>
        {items.length > 0 && (
          <p className="shop-sub">
            {items.length} {msg('saved designs')}
          </p>
        )}
      </div>

      <div role="status">
        {toastMessage && (
          <p className="shop-note mt-6 wrap-anywhere">{toastMessage}</p>
        )}
      </div>

      {isLoading ? (
        <ProductGridSkeleton count={4} className="sm:pt-6" />
      ) : isError ? (
        <div role="alert" className="pt-8">
          <h2 className="shop-h2">{msg('Could not load wishlist')}</h2>
          <p className="pt-2 text-ink-soft">
            {localizeApiError(error, msg('Connection failed. Try again.'))}
          </p>
          <button
            type="button"
            onClick={() => refetch()}
            className="shop-btn mt-6"
          >
            {msg('Retry')}
          </button>
        </div>
      ) : items.length === 0 ? (
        <div className="pt-8">
          <h2 className="shop-h2">{msg('Your wishlist is empty')}</h2>
          <p className="max-w-150 pt-2 text-pretty text-ink-soft">
            {msg(
              'Explore our latest collections and tap the heart to save an item.',
            )}
          </p>
          <Link to="/products" className="shop-btn mt-6">
            {msg('Explore products')}
          </Link>
        </div>
      ) : (
        <div className="shop-grid sm:pt-6">
          {items.map((item: WishlistItem) => {
            const isRemoving = removingId === item.id;
            const displayPrice = item.minPrice || item.basePrice;
            const productPath = `/products/${item.slug}`;

            return (
              <article
                key={item.id}
                className="@container relative flex min-w-0 flex-col"
              >
                {/* The name below is the same link, so this one is skipped by keyboards. */}
                <Link
                  to={productPath}
                  tabIndex={-1}
                  aria-hidden="true"
                  className="block aspect-3/4 bg-ground"
                >
                  <ProductImage
                    src={item.primaryImageUrl}
                    alt=""
                    className="size-full object-cover mix-blend-multiply"
                  />
                </Link>
                <div className="flex-1 pt-3 pr-11 max-sm:pt-2.5 max-sm:pl-3">
                  <p className="shop-sub max-sm:text-[13px] max-sm:leading-[18px]">
                    {item.categoryName
                      ? categoryLabel(item.categoryName)
                      : msg('Fashion')}
                  </p>
                  <Link
                    to={productPath}
                    className="-mt-[9px] -mb-[11px] block py-[11px] text-base leading-[22px] wrap-anywhere underline-offset-3 hover:underline max-sm:-mt-2.5 max-sm:-mb-3 max-sm:py-3 max-sm:text-[15px] max-sm:leading-5"
                  >
                    {item.name}
                  </Link>
                  <p className="shop-price pt-1.5 max-sm:text-lg max-sm:leading-[22px]">
                    {formatVND(displayPrice)}
                  </p>
                  <p
                    className={`pt-1 text-sm leading-5 max-sm:text-[13px] max-sm:leading-[18px] ${
                      item.inStock ? 'text-ok' : 'text-ink-soft'
                    }`}
                  >
                    {item.inStock
                      ? msg('In stock')
                      : msg('Temporarily unavailable')}
                  </p>
                </div>
                <div className="pt-4 pr-2 max-sm:px-3 max-sm:pt-3.5">
                  <Link
                    to={productPath}
                    aria-label={`${msg('View and choose a size')}: ${item.name}`}
                    className="shop-btn shop-btn-outline w-full px-2 max-sm:min-h-12 max-sm:text-sm"
                  >
                    {msg('View and choose a size')}
                  </Link>
                </div>
                <button
                  type="button"
                  disabled={isRemoving}
                  onClick={() => handleRemove(item.id, item.name)}
                  title={msg('Remove from wishlist')}
                  aria-label={`${msg('Remove from wishlist')}: ${item.name}`}
                  className="shop-icon-btn absolute top-[calc(100cqw*4/3+2px)] right-0"
                >
                  <X className="size-[22px]" strokeWidth={1.6} aria-hidden />
                </button>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
