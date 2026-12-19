import React from 'react';
import { Link } from 'react-router-dom';
import { Star } from 'lucide-react';
import { formatVND } from '../../../shared/utils/formatters';
import type { ProductSummary } from '../../catalog/types/catalogType';

interface AssistantProductCardProps {
  /** Product mentioned in an assistant answer. */
  product: ProductSummary;
  /** Called after the shopper opens the product, e.g. to close the chat on small screens. */
  onNavigate?: () => void;
}

/**
 * Compact product row linking to the product detail page from an assistant answer.
 */
export const AssistantProductCard: React.FC<AssistantProductCardProps> = ({
  product,
  onNavigate,
}) => (
  <Link
    to={`/products/${encodeURIComponent(product.slug)}`}
    onClick={onNavigate}
    className="flex items-center gap-3 rounded-md border border-[#eaeaea] bg-white p-2 transition hover:border-black focus-visible:border-black focus-visible:outline-none"
  >
    {product.primaryImageUrl ? (
      <img
        src={product.primaryImageUrl}
        alt=""
        loading="lazy"
        className="h-14 w-11 shrink-0 rounded object-cover"
      />
    ) : (
      <div className="h-14 w-11 shrink-0 rounded bg-[#f4f4f5]" />
    )}
    <div className="min-w-0 flex-1">
      <p className="truncate text-xs font-semibold text-black">
        {product.name}
      </p>
      <p className="mt-0.5 text-xs text-[#333333]">
        {formatVND(product.minPrice ?? product.basePrice)}
      </p>
      {product.avgRating !== null && product.reviewCount > 0 && (
        <p className="mt-0.5 flex items-center gap-1 text-[11px] text-[#71717a]">
          <Star className="h-3 w-3 fill-current" aria-hidden="true" />
          {product.avgRating.toFixed(1)} ({product.reviewCount})
        </p>
      )}
    </div>
  </Link>
);
