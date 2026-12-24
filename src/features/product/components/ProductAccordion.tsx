import { msg, uiLocale } from '../../../shared/i18n/language.ts';
import { fitLabels } from '../types/product';
import { ReviewPhotos } from './reviewPhotos';
import { StatusMark } from '../../../shared/components/statusMark';
import React from 'react';
import { Star } from 'lucide-react';
import type { ProductDetail } from '../types/product';

const TEXT_CLASS =
  'pt-3.5 text-[17px] leading-7 whitespace-pre-line wrap-anywhere lg:text-lg lg:leading-7.5';

/**
 * Description and material of a product, side by side on wide screens.
 *
 * @param {{ product: ProductDetail }} props - Product to describe.
 * @returns {React.JSX.Element | null} Sections, or nothing when both are empty.
 */
export function ProductDescription({ product }: { product: ProductDetail }) {
  if (!product.description && !product.material) return null;

  return (
    <div className="grid gap-x-14 gap-y-10 lg:grid-cols-[minmax(0,7fr)_minmax(0,4fr)]">
      {product.description && (
        <section>
          <h2 className="type-h2">{msg('Description')}</h2>
          <p className={TEXT_CLASS}>{product.description}</p>
        </section>
      )}
      {product.material && (
        <section>
          <h2 className="type-h2">{msg('Material')}</h2>
          <p className={TEXT_CLASS}>{product.material}</p>
        </section>
      )}
    </div>
  );
}

/** Product whose reviews are listed. */
interface ProductReviewsProps {
  product: ProductDetail;
  /** Scrolls to the reviews once mounted, for links ending in #reviews. */
  showReviews?: boolean;
}

/**
 * Customer reviews with rating, fit, photos and proof of purchase.
 *
 * @param {ProductReviewsProps} props - Product and whether to scroll here.
 * @returns {React.JSX.Element} Section with every review, or a note when none exist.
 */
export function ProductReviews({ product, showReviews }: ProductReviewsProps) {
  const reviews = React.useRef<HTMLElement>(null);
  React.useEffect(() => {
    if (showReviews) reviews.current?.scrollIntoView({ block: 'start' });
  }, [showReviews]);

  return (
    <section
      ref={reviews}
      id="reviews"
      className="grid scroll-mt-28 gap-y-6 lg:grid-cols-2"
    >
      <div>
        <h2 className="type-h2">{msg('Customer reviews')}</h2>
        {product.reviews.length > 0 && (
          <p className="pt-2 text-ink-soft">
            {product.avgRating.toFixed(1)} / 5,{' '}
            {msg('{0} reviews', product.reviews.length)}
          </p>
        )}
      </div>

      {product.reviews.length === 0 ? (
        <p className="text-ink-soft">
          {msg('No reviews yet. Review your purchase after delivery.')}
        </p>
      ) : (
        <ul className="border-t border-ink">
          {product.reviews.map((rev) => (
            <li key={rev.id} className="border-b border-line py-5">
              <div className="flex items-center justify-between gap-4">
                <div
                  role="img"
                  aria-label={rev.rating + msg(' out of 5 stars')}
                  className="flex items-center gap-1"
                >
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star
                      key={i}
                      aria-hidden="true"
                      strokeWidth={1.6}
                      className={`size-4 ${
                        i < rev.rating
                          ? 'fill-wine text-wine'
                          : 'text-line-muted'
                      }`}
                    />
                  ))}
                </div>
                <span className="text-sm text-ink-soft">
                  {new Date(rev.createdAt).toLocaleDateString(uiLocale)}
                </span>
              </div>
              <p className="pt-2.5 whitespace-pre-wrap wrap-anywhere">
                {rev.comment}
              </p>
              <ReviewPhotos ids={rev.imageIds ?? []} />
              {(rev.fitFeedback || rev.verifiedPurchase) && (
                <div className="flex flex-wrap items-center gap-x-5 gap-y-1 pt-2.5 text-sm">
                  {rev.fitFeedback && (
                    <span className="text-ink-soft">
                      {msg('Reviewed fit: {0}', fitLabels[rev.fitFeedback - 1])}
                    </span>
                  )}
                  {rev.verifiedPurchase && (
                    <StatusMark tone="ok">
                      {msg('Verified purchase')}
                    </StatusMark>
                  )}
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
