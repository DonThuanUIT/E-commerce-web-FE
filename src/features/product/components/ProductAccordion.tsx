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
    <div className="divide-y divide-line border-t border-b border-line">
      {/* 1. Description */}
      {product.description && (
        <div>
          <button
            type="button"
            aria-expanded={openSection === 'description'}
            onClick={() => toggleSection('description')}
            className="flex w-full items-center justify-between py-4 text-left text-sm font-semibold text-ink"
          >
            <span>{msg('Description')}</span>
            {openSection === 'description' ? (
              <ChevronUp className="h-4 w-4 text-ink-soft" />
            ) : (
              <ChevronDown className="h-4 w-4 text-ink-soft" />
            )}
          </button>

          {openSection === 'description' && (
            <p className="pb-5 text-sm leading-relaxed whitespace-pre-line wrap-anywhere text-ink">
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
            className="flex w-full items-center justify-between py-4 text-left text-sm font-semibold text-ink"
          >
            <span>{msg('Material')}</span>
            {openSection === 'material' ? (
              <ChevronUp className="h-4 w-4 text-ink-soft" />
            ) : (
              <ChevronDown className="h-4 w-4 text-ink-soft" />
            )}
          </button>

          {openSection === 'material' && (
            <p className="pb-5 text-sm leading-relaxed whitespace-pre-line wrap-anywhere text-ink">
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
          className="flex w-full items-center justify-between py-4 text-left text-sm font-semibold text-ink"
        >
          <span>
            {msg('Reviews (')}
            {product.reviews.length}){' '}
            {product.reviews.length > 0 && (
              <span className="ml-2 rounded-xs bg-mist-light px-2 py-1 text-sm">
                {product.avgRating.toFixed(1)} / 5
              </span>
            )}
          </span>
          {openSection === 'reviews' ? (
            <ChevronUp className="h-4 w-4 text-ink-soft" />
          ) : (
            <ChevronDown className="h-4 w-4 text-ink-soft" />
          )}
        </button>

        {openSection === 'reviews' && (
          <div className="space-y-4 pb-5">
            {product.reviews.length === 0 ? (
              <p className="text-sm text-ink-soft">
                {msg('No reviews yet. Review your purchase after delivery.')}
              </p>
            ) : (
              product.reviews.map((rev) => (
                <div
                  key={rev.id}
                  className="space-y-2 rounded-xs border border-line bg-mist-light p-4 text-sm"
                >
                  <div className="flex items-center justify-between">
                    <div
                      role="img"
                      aria-label={rev.rating + msg(' out of 5 stars')}
                      className="flex items-center gap-1 text-wine"
                    >
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star
                          key={i}
                          className={`h-3.5 w-3.5 ${
                            i < rev.rating ? 'fill-current' : 'text-line'
                          }`}
                        />
                      ))}
                    </div>
                    <span className="text-sm text-ink-soft">
                      {new Date(rev.createdAt).toLocaleDateString(uiLocale)}
                    </span>
                  </div>
                  {rev.fitFeedback && (
                    <p className="font-medium text-ink-soft">
                      {msg('Fit ·')} {fitLabels[rev.fitFeedback - 1]}
                    </p>
                  )}
                  <p className="text-sm leading-relaxed whitespace-pre-wrap wrap-anywhere text-ink">
                    {rev.comment}
                  </p>
                  <ReviewPhotos ids={rev.imageIds ?? []} />
                  {rev.verifiedPurchase && (
                    <p className="inline-flex items-center gap-1.5 rounded-xs bg-mist-light px-2.5 py-1 text-sm font-semibold text-ok">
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
