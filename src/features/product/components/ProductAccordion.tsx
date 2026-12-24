import { useEffect, useRef } from 'react';
import { Star } from 'lucide-react';
import { msg, uiLocale } from '../../../shared/i18n/language.ts';
import { fitLabels, type ProductDetail } from '../types/product';
import { ReviewPhotos } from './reviewPhotos';

/** Description and material, shown beside the photos. */
export function ProductText({ product }: { product: ProductDetail }) {
  return (
    <>
      {product.description && (
        <section>
          <h2 className="shop-h2">{msg('Description')}</h2>
          <p className="pt-2 wrap-anywhere whitespace-pre-line">
            {product.description}
          </p>
        </section>
      )}
      {product.material && (
        <section>
          <h2 className="shop-h2">{msg('Material')}</h2>
          <p className="pt-2 wrap-anywhere whitespace-pre-line">
            {product.material}
          </p>
        </section>
      )}
    </>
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
      className="min-w-0 scroll-mt-6 pt-14 max-sm:order-3 max-sm:px-4 desk:pt-18"
    >
      <h2 id="reviews-title" className="shop-h2">
        {msg('Reviews from buyers')}
      </h2>
      {product.reviews.length === 0 ? (
        <p className="pt-3">
          {msg('No reviews yet. Review your purchase after delivery.')}
        </p>
      ) : (
        <>
          <p className="flex items-center gap-2 pt-3 pb-6">
            <Star className="size-[18px] fill-current" aria-hidden />
            {product.avgRating.toFixed(1)} / 5,{' '}
            {msg('{0} reviews', product.reviews.length)}
          </p>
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
                <p className="wrap-anywhere whitespace-pre-wrap">
                  {rev.comment}
                </p>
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
        </>
      )}
    </section>
  );
}
