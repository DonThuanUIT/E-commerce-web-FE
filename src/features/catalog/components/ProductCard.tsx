import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Heart, Star } from 'lucide-react';
import { useProductWishlistStatus } from '../../wishlist';
import { formatVND } from '../../../shared/utils/formatters';
import type { ProductSummary } from '../types/catalogType';

interface ProductCardProps {
  product: ProductSummary;
}

const FALLBACK_CARD_IMAGE =
  'https://images.unsplash.com/photo-1581655353564-df123a1eb820?auto=format&fit=crop&w=800&q=80';

/**
 * Editorial monochrome product card matching Stitch [UI-03].
 */
export const ProductCard: React.FC<ProductCardProps> = ({ product }) => {
  const navigate = useNavigate();
  const [imgSrc, setImgSrc] = useState<string>(
    product.primaryImageUrl || FALLBACK_CARD_IMAGE,
  );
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
    <article className="group flex flex-col justify-between border border-[#eaeaea] bg-white p-3 transition hover:border-black">
      <div>
        <Link
          to={`/products/${product.slug}`}
          className="relative block aspect-3/4 overflow-hidden bg-[#f3f3f3]"
        >
          <img
            src={imgSrc}
            alt={product.name}
            loading="lazy"
            onError={() => {
              if (imgSrc !== FALLBACK_CARD_IMAGE) {
                setImgSrc(FALLBACK_CARD_IMAGE);
              }
            }}
            className="h-full w-full object-cover object-center transition-transform duration-500 group-hover:scale-105"
          />

          {/* Top Left Editorial Tag */}
          <div className="absolute top-2.5 left-2.5 flex flex-col gap-1">
            {product.soldCount > 0 ? (
              <span className="rounded bg-black px-2 py-0.5 text-[10px] font-semibold tracking-wider text-white uppercase">
                Đã bán {product.soldCount}
              </span>
            ) : (
              <span className="rounded bg-white/95 px-2 py-0.5 text-[10px] font-semibold tracking-wider text-black uppercase">
                Atelier Piece
              </span>
            )}
          </div>

          {/* Wishlist Toggle Button */}
          <button
            type="button"
            disabled={isToggling}
            onClick={handleToggleWishlist}
            title={
              isWishlisted
                ? 'Xóa khỏi yêu thích'
                : 'Thêm vào danh sách yêu thích'
            }
            aria-label={
              isWishlisted
                ? 'Xóa khỏi yêu thích'
                : 'Thêm vào danh sách yêu thích'
            }
            className={`absolute top-2.5 right-2.5 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border transition ${
              isWishlisted
                ? 'border-rose-500 bg-rose-50 text-rose-600'
                : 'border-[#eaeaea] bg-white/95 text-[#333333] hover:border-black hover:text-black'
            }`}
          >
            <Heart
              className={`h-3.5 w-3.5 ${isWishlisted ? 'fill-current' : ''}`}
            />
          </button>
        </Link>

        <div className="mt-3 space-y-1.5">
          <Link
            to={`/products/${product.slug}`}
            className="block line-clamp-2 text-sm font-medium leading-snug text-[#1a1c1c] transition hover:underline"
          >
            {product.name}
          </Link>

          <div className="flex flex-wrap items-baseline gap-2">
            <span className="text-sm font-semibold text-black">
              {formatVND(displayPrice)}
            </span>
            {hasLowerVariantPrice && (
              <span className="text-xs text-[#71717a] line-through">
                {formatVND(product.basePrice)}
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="mt-3 flex items-center justify-between border-t border-[#f3f3f3] pt-2.5 text-[11px] text-[#71717a]">
        <div className="flex items-center gap-1">
          <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
          <span className="font-medium text-[#333333]">
            {product.avgRating !== null ? product.avgRating.toFixed(1) : '5.0'}
          </span>
          <span>({product.reviewCount})</span>
        </div>
        <Link
          to={`/products/${product.slug}`}
          className="text-[11px] font-semibold tracking-wider text-black uppercase hover:underline"
        >
          Xem chi tiết →
        </Link>
      </div>
    </article>
  );
};
