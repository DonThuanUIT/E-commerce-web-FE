import { msg } from '../../../shared/i18n/language.ts';
import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Heart, Star } from 'lucide-react';
import { useProductWishlistStatus } from '../../wishlist';
import { formatVND } from '../../../shared/utils/formatters';
import type { ProductSummary } from '../types/catalogType';
import { ProductImage } from '../../../shared/components/ProductImage';

interface ProductCardProps {
  product: ProductSummary;
  /**
   * Large version for the lead product of a section. From lg up its photo fills
   * whatever height the surrounding grid gives it.
   */
  featured?: boolean;
}

/**
 * Product photo, name and price without a frame, with a wishlist heart on the
 * photo. Rating and units sold appear only when the product has them.
 *
 * @param {ProductCardProps} props - Product to show and the card size.
 * @returns {React.JSX.Element} Card linking to the product page.
 */
export const ProductCard: React.FC<ProductCardProps> = ({
  product,
  featured = false,
}) => {
  const navigate = useNavigate();
  const { isWishlisted, toggleWishlist, isAuthenticated, isToggling } =
    useProductWishlistStatus(product.id);

  const displayPrice = product.minPrice ?? product.basePrice;
  const hasLowerVariantPrice =
    product.minPrice !== null && product.minPrice < product.basePrice;

  const handleToggleWishlist = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    if (!isAuthenticated) {
      navigate(
        `/auth/login?redirect=${encodeURIComponent(`/products/${product.slug}`)}`,
      );
      return;
    }

    try {
      await toggleWishlist();
    } catch {
      // Errors are surfaced cleanly by the wishlist status query/mutation state
    }
  };

  return (
    <article
      className={`group relative min-w-0 ${featured ? 'flex h-full flex-col' : ''}`}
    >
      <div
        className={`relative ${featured ? 'aspect-4/5 sm:aspect-3/2 lg:aspect-auto lg:min-h-0 lg:flex-1' : ''}`}
      >
        <Link
          to={`/products/${product.slug}`}
          className={`block overflow-hidden bg-mist ${featured ? 'absolute inset-0' : 'aspect-4/5'}`}
        >
          <ProductImage
            src={product.primaryImageUrl}
            alt={product.name}
            loading="lazy"
            className="size-full object-cover object-center transition-transform duration-600 ease-[cubic-bezier(.2,.7,.2,1)] group-hover:scale-[1.03] motion-reduce:transform-none"
          />
        </Link>
        {/* Wishlist Toggle Button */}
        <button
          type="button"
          disabled={isToggling}
          onClick={handleToggleWishlist}
          title={
            isWishlisted ? msg('Remove from favorites') : msg('Add to wishlist')
          }
          aria-label={
            isWishlisted ? msg('Remove from favorites') : msg('Add to wishlist')
          }
          className="absolute top-1.5 right-1.5 inline-flex size-11 cursor-pointer items-center justify-center rounded-xs text-ink hover:text-wine disabled:cursor-wait disabled:opacity-60"
        >
          <Heart
            aria-hidden="true"
            strokeWidth={1.6}
            className={`size-6 transition-transform active:scale-90 ${
              isWishlisted ? 'fill-wine stroke-white' : 'fill-white'
            }`}
          />
        </button>
      </div>

      <div
        className={`grid gap-x-4 gap-y-0.5 ${
          featured
            ? 'grid-cols-[minmax(0,1fr)_auto] px-5 pt-4 lg:pr-10 lg:pl-0'
            : 'pt-2.5 sm:grid-cols-[minmax(0,1fr)_auto] sm:pt-3.5'
        }`}
      >
        <Link
          to={`/products/${product.slug}`}
          className={`underline-offset-4 group-hover:underline ${
            featured
              ? 'type-h2'
              : 'line-clamp-2 text-[15px] leading-5 font-[550] sm:text-base sm:leading-5.5'
          }`}
        >
          {product.name}
        </Link>

        <p
          className={`font-[550] whitespace-nowrap ${
            featured
              ? 'self-end text-right text-lg leading-6.5'
              : 'text-[15px] leading-5 sm:text-right sm:text-base sm:leading-5.5'
          }`}
        >
          {formatVND(displayPrice)}
          {hasLowerVariantPrice && (
            <s
              className={`text-sm leading-5 font-normal text-ink-soft ${featured ? 'block' : 'ml-2 sm:ml-0 sm:block'}`}
            >
              {formatVND(product.basePrice)}
            </s>
          )}
        </p>

        {(product.reviewCount > 0 || product.soldCount > 0) && (
          <p className="flex flex-wrap items-center gap-x-3 text-sm leading-5 text-ink-soft sm:col-start-1">
            {product.reviewCount > 0 && product.avgRating !== null && (
              <span className="inline-flex items-center gap-1">
                <Star aria-hidden="true" className="size-3.5 fill-current" />
                <span className="sr-only">
                  {msg(
                    'Rated {0} out of 5 from {1} reviews',
                    product.avgRating.toFixed(1),
                    product.reviewCount,
                  )}
                </span>
                <span aria-hidden="true">
                  {product.avgRating.toFixed(1)} ({product.reviewCount})
                </span>
              </span>
            )}
            {product.soldCount > 0 && (
              <span>
                {msg('Sold')} {product.soldCount}
              </span>
            )}
          </p>
        )}
      </div>
    </article>
  );
};

/**
 * Placeholder with the proportions of a product card, shown while products load.
 *
 * @returns {React.JSX.Element} Pulsing photo and two text lines.
 */
export function ProductCardSkeleton() {
  return (
    <div className="animate-pulse">
      <div className="aspect-4/5 bg-mist" />
      <div className="mt-3.5 h-4 w-3/4 bg-mist" />
      <div className="mt-2 h-4 w-1/3 bg-mist" />
    </div>
  );
}
