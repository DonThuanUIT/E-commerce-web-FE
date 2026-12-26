import { msg } from '../../../shared/i18n/language.ts';
import React, { useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Heart, Star } from 'lucide-react';
import { useProductWishlistStatus } from '../../wishlist';
import { bump } from '../../../shared/utils/motion.ts';
import { formatVND } from '../../../shared/utils/formatters';
import type { ProductSummary } from '../types/catalogType';
import { ProductImage } from '../../../shared/components/ProductImage';
import { ProductCardOptions } from './productCardOptions';

interface ProductCardProps {
  product: ProductSummary;
}

/** Product in a grid: photo, name, price, rating and a wishlist button beside the name. */
export const ProductCard: React.FC<ProductCardProps> = ({ product }) => {
  const navigate = useNavigate();
  const heart = useRef<SVGSVGElement>(null);
  // The second photo is downloaded only when a mouse first reaches the card.
  const [hovered, setHovered] = useState(false);
  const [secondReady, setSecondReady] = useState(false);
  const { isWishlisted, toggleWishlist, isAuthenticated, isToggling } =
    useProductWishlistStatus(product.id);

  const displayPrice = product.minPrice ?? product.basePrice;
  const hasLowerVariantPrice =
    product.minPrice !== null && product.minPrice < product.basePrice;

  const hasRating = product.reviewCount > 0 && product.avgRating !== null;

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
      if (!isWishlisted) bump(heart.current);
    } catch {
      // Errors are surfaced cleanly by the wishlist status query/mutation state
    }
  };

  return (
    <article className="@container relative min-w-0">
      <Link
        to={`/products/${product.slug}`}
        className="group block"
        onPointerEnter={(e) => {
          if (e.pointerType === 'mouse') setHovered(true);
        }}
      >
        <div className="relative aspect-3/4 overflow-hidden bg-ground">
          <ProductImage
            src={product.primaryImageUrl}
            alt={product.name}
            loading="lazy"
            className={`shop-zoom size-full object-cover mix-blend-multiply ${
              secondReady ? 'group-hover:opacity-0' : ''
            }`}
          />
          {hovered && product.secondImageUrl && (
            <img
              src={product.secondImageUrl}
              alt=""
              onLoad={() => setSecondReady(true)}
              className={`shop-zoom absolute inset-0 size-full object-cover opacity-0 mix-blend-multiply ${
                secondReady ? 'group-hover:opacity-100' : ''
              }`}
            />
          )}
        </div>
        <div className="pt-3 pr-12 @max-[240px]:pt-2.5 @max-[240px]:pr-11 @max-[240px]:pl-3">
          <ProductCardOptions attributes={product.attributes ?? []} />
          <span className="line-clamp-2 text-base leading-[22px] decoration-1 underline-offset-3 group-hover:underline @max-[240px]:text-[15px] @max-[240px]:leading-5">
            {product.name}
          </span>
          <span
            className={`shop-price flex flex-wrap items-baseline gap-x-2.5 pt-1.5 @max-[240px]:text-lg @max-[240px]:leading-[22px] ${
              hasLowerVariantPrice ? 'text-alert' : ''
            }`}
          >
            {formatVND(displayPrice)}
            {hasLowerVariantPrice && (
              <s className="text-[15px] leading-5 text-ink-soft @max-[240px]:text-sm @max-[240px]:leading-[18px]">
                {formatVND(product.basePrice)}
              </s>
            )}
          </span>
          {(hasRating || product.soldCount > 0) && (
            <span className="shop-sub flex flex-wrap items-center gap-x-3 pt-1 @max-[240px]:text-[13px] @max-[240px]:leading-[18px]">
              {hasRating && (
                <span className="inline-flex items-center gap-[5px]">
                  <Star
                    className="size-3.5 fill-current text-ink"
                    aria-hidden
                  />
                  <b className="font-semibold text-ink">
                    {product.avgRating?.toFixed(1)}
                  </b>
                  ({product.reviewCount})
                </span>
              )}
              {product.soldCount > 0 && (
                <span>{msg('{0} sold', product.soldCount)}</span>
              )}
            </span>
          )}
        </div>
      </Link>
      {/* Beside the name: the photo is 4/3 of the card width tall. */}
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
        className="shop-icon-btn absolute top-[calc(100cqw*4/3+4px)] -right-0.5 @max-[240px]:right-0"
      >
        <Heart
          ref={heart}
          className={`size-6 ${isWishlisted ? 'fill-current' : ''}`}
          strokeWidth={1.6}
          aria-hidden
        />
      </button>
    </article>
  );
};
