import { useEffect, useRef } from 'react';
import { Star } from 'lucide-react';
import { msg, uiLocale } from '../../../shared/i18n/language.ts';
import { fitLabels, type ProductDetail } from '../types/product';
import { ReviewPhotos } from './reviewPhotos';

/** Description and material, separated into distinct bounded panels below the gallery. */
export function ProductText({ product }: { product: ProductDetail }) {
  const hasBoth = Boolean(product.description && product.material);
  return (
    <div
      aria-label={msg('Product details')}
      className="mt-8 border-t border-line pt-8 max-sm:order-2 max-sm:px-4 sm:mt-12 sm:pt-10"
    >
      <div
        className={`grid gap-6 ${hasBoth ? 'desk:grid-cols-2 desk:gap-6' : ''}`}
      >
        {product.description && (
          <section
            aria-labelledby="product-description-title"
            className="rounded-lg border border-line bg-ground/40 p-5 sm:p-6"
          >
            <h2
              id="product-description-title"
              className="shop-h2 border-b border-line pb-3"
            >
              {msg('Description')}
            </h2>
            <p className="pt-4 text-[15px] leading-relaxed wrap-anywhere whitespace-pre-line text-ink">
              {product.description}
            </p>
          </section>
        )}
        {product.material && (
          <section
            aria-labelledby="product-material-title"
            className="rounded-lg border border-line bg-ground/40 p-5 sm:p-6"
          >
            <h2
              id="product-material-title"
              className="shop-h2 border-b border-line pb-3"
            >
              {msg('Material')}
            </h2>
            <p className="pt-4 text-[15px] leading-relaxed wrap-anywhere whitespace-pre-line text-ink">
              {product.material}
            </p>
          </section>
        )}
      </div>
    </div>
  );
}

/** Customer reviews. `showReviews` scrolls to them, for links that end in `#reviews`. */
export function ProductReviews({
  product,
  showReviews,
}: {
  product: ProductDetail;
  showReviews?: boolean;
}) {
  const section = useRef<HTMLElement>(null);
  useEffect(() => {
    if (showReviews) section.current?.scrollIntoView({ block: 'start' });
  }, [showReviews]);

  return (
    <section
      ref={section}
      id="reviews"
      aria-labelledby="reviews-title"
      className="mt-10 min-w-0 scroll-mt-6 border-t border-line pt-8 max-sm:order-3 max-sm:px-4 sm:mt-12 sm:pt-10"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-2 pb-5">
        <h2 id="reviews-title" className="shop-h2">
          {msg('Reviews from buyers')}
        </h2>
        {product.reviews.length > 0 && (
          <p className="flex items-center gap-2 text-sm font-medium text-ink">
            <Star className="size-[18px] fill-current" aria-hidden />
            {product.avgRating.toFixed(1)} / 5,{' '}
            {msg('{0} reviews', product.reviews.length)}
          </p>
        )}
      </div>
      {product.reviews.length === 0 ? (
        <p className="rounded-lg border border-line bg-ground/40 px-5 py-6 text-sm text-ink-soft">
          {msg('No reviews yet. Review your purchase after delivery.')}
        </p>
      ) : (
        <ol className="border-t border-line">
          {product.reviews.map((rev) => (
            <li key={rev.id} className="border-b border-line py-5">
              <div className="flex items-center justify-between gap-4 pb-2">
                <span
                  role="img"
                  aria-label={rev.rating + msg(' out of 5 stars')}
                  className="inline-flex gap-[3px]"
                >
                  {Array.from({ length: 5 }, (_, i) => (
                    <Star
                      key={i}
                      className={`size-4 ${
                        i < rev.rating ? 'fill-current' : 'text-field'
                      }`}
                      strokeWidth={1.6}
                      aria-hidden
                    />
                  ))}
                </span>
                <span className="shop-sub">
                  {new Date(rev.createdAt).toLocaleDateString(uiLocale)}
                </span>
              </div>
              <p className="wrap-anywhere whitespace-pre-wrap">{rev.comment}</p>
              <ReviewPhotos ids={rev.imageIds ?? []} />
              {rev.fitFeedback && (
                <p className="shop-sub pt-1.5">
                  {msg('Fit: {0}', fitLabels[rev.fitFeedback - 1])}
                </p>
              )}
              {rev.verifiedPurchase && (
                <p className="pt-0.5 text-sm leading-5">
                  {msg('Verified purchase')}
                </p>
              )}
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
