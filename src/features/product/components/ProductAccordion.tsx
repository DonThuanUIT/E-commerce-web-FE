import { msg, uiLocale } from '../../../shared/i18n/language.ts';
import { fitLabels } from '../types/product';
import { ReviewPhotos } from './reviewPhotos';
import React, { useState } from 'react';
import { ChevronDown, ChevronUp, Star, BadgeCheck } from 'lucide-react';
import type { ProductDetail } from '../types/product';

interface ProductAccordionProps {
  product: ProductDetail;
  showReviews?: boolean;
}

/**
 * Editorial Collapsible Accordion for Product Details, Materials, and Reviews.
 */
export const ProductAccordion: React.FC<ProductAccordionProps> = ({
  product,
  showReviews,
}) => {
  const [openSection, setOpenSection] = useState<string | null>(() =>
    showReviews ? 'reviews' : 'description',
  );

  const reviews = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => {
    if (showReviews) reviews.current?.scrollIntoView({ block: 'center' });
  }, [showReviews]);

  const toggleSection = (section: string) => {
    setOpenSection(openSection === section ? null : section);
  };

  return (
    <div className="divide-y divide-neutral-200 border-t border-b border-neutral-200">
      {/* 1. Description */}
      {product.description && (
        <div>
          <button
            type="button"
            aria-expanded={openSection === 'description'}
            onClick={() => toggleSection('description')}
            className="flex w-full items-center justify-between py-4 text-left text-sm font-semibold tracking-wide text-neutral-900 uppercase"
          >
            <span>{msg('Description')}</span>
            {openSection === 'description' ? (
              <ChevronUp className="h-4 w-4 text-neutral-500" />
            ) : (
              <ChevronDown className="h-4 w-4 text-neutral-500" />
            )}
          </button>

          {openSection === 'description' && (
            <p className="pb-5 text-sm leading-relaxed whitespace-pre-line wrap-anywhere text-neutral-700">
              {product.description}
            </p>
          )}
        </div>
      )}

      {/* 2. Material */}
      {product.material && (
        <div>
          <button
            type="button"
            aria-expanded={openSection === 'material'}
            onClick={() => toggleSection('material')}
            className="flex w-full items-center justify-between py-4 text-left text-sm font-semibold tracking-wide text-neutral-900 uppercase"
          >
            <span>{msg('Material')}</span>
            {openSection === 'material' ? (
              <ChevronUp className="h-4 w-4 text-neutral-500" />
            ) : (
              <ChevronDown className="h-4 w-4 text-neutral-500" />
            )}
          </button>

          {openSection === 'material' && (
            <p className="pb-5 text-sm leading-relaxed whitespace-pre-line wrap-anywhere text-neutral-700">
              {product.material}
            </p>
          )}
        </div>
      )}

      {/* 3. Customer Reviews */}
      <div ref={reviews} id="reviews" className="scroll-mt-28">
        <button
          type="button"
          aria-expanded={openSection === 'reviews'}
          onClick={() => toggleSection('reviews')}
          className="flex w-full items-center justify-between py-4 text-left text-sm font-semibold tracking-wide text-neutral-900 uppercase"
        >
          <span>
            {msg('Reviews (')}
            {product.reviews.length}){' '}
            {product.reviews.length > 0 && (
              <span className="ml-2 rounded bg-neutral-100 px-2 py-1 text-xs">
                {product.avgRating.toFixed(1)} / 5
              </span>
            )}
          </span>
          {openSection === 'reviews' ? (
            <ChevronUp className="h-4 w-4 text-neutral-500" />
          ) : (
            <ChevronDown className="h-4 w-4 text-neutral-500" />
          )}
        </button>

        {openSection === 'reviews' && (
          <div className="space-y-4 pb-5">
            {product.reviews.length === 0 ? (
              <p className="text-xs text-neutral-500">
                {msg('No reviews yet. Review your purchase after delivery.')}
              </p>
            ) : (
              product.reviews.map((rev) => (
                <div
                  key={rev.id}
                  className="space-y-2 rounded-xl border border-stone-200 bg-stone-50 p-4 text-xs"
                >
                  <div className="flex items-center justify-between">
                    <div
                      role="img"
                      aria-label={rev.rating + msg(' out of 5 stars')}
                      className="flex items-center gap-1 text-amber-500"
                    >
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star
                          key={i}
                          className={`h-3.5 w-3.5 ${
                            i < rev.rating ? 'fill-current' : 'text-neutral-300'
                          }`}
                        />
                      ))}
                    </div>
                    <span className="text-xs text-neutral-600">
                      {new Date(rev.createdAt).toLocaleDateString(uiLocale)}
                    </span>
                  </div>
                  {rev.fitFeedback && (
                    <p className="font-medium text-neutral-600">
                      {msg('Fit ·')} {fitLabels[rev.fitFeedback - 1]}
                    </p>
                  )}
                  <p className="text-sm leading-relaxed whitespace-pre-wrap wrap-anywhere text-neutral-800">
                    {rev.comment}
                  </p>
                  <ReviewPhotos ids={rev.imageIds ?? []} />
                  {rev.verifiedPurchase && (
                    <p className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-semibold text-emerald-900">
                      <BadgeCheck size={15} aria-hidden />
                      {msg('Verified purchase')}
                    </p>
                  )}
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
};
