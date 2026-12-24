import React, { useState, type ReactNode } from 'react';
import { ProductImage } from '../../../shared/components/ProductImage';
import { msg } from '../../../shared/i18n/language.ts';
import type { ProductImageDetail } from '../types/product';
import { PhotoDialog } from './photoDialog';

interface ImageGalleryProps {
  images: ProductImageDetail[];
  productName: string;
  /** Text that fills the last cell of an odd grid, or a row of its own. */
  children?: ReactNode;
}

/**
 * Product photos (US-09): a two-column grid, or a strip to swipe through on phones. Each
 * photo opens enlarged. On phones the parts join the page's column (`display: contents`),
 * so the purchase panel can sit between the photos and the text.
 */
export const ImageGallery: React.FC<ImageGalleryProps> = ({
  images,
  productName,
  children,
}) => {
  // The primary photo leads, then the display order.
  const sortedImages = [...images].sort(
    (a, b) =>
      Number(b.isPrimary) - Number(a.isPrimary) ||
      a.displayOrder - b.displayOrder,
  );
  const [swipedTo, setSwipedTo] = useState(0);
  const [zoomed, setZoomed] = useState<number | null>(null);
  const [brokenUrls, setBrokenUrls] = useState<string[]>([]);

  const photos = sortedImages.map((image, index) => ({
    src: image.imageUrl,
    alt: msg('{0} - Image {1}', productName, index + 1),
  }));
  const zoomable = photos.filter(({ src }) => !brokenUrls.includes(src));
  // Without photos the "no image" box still takes one cell.
  const isOdd = Math.max(1, photos.length) % 2 === 1;

  return (
    <div className="min-w-0 gap-1 max-sm:contents sm:grid desk:grid-cols-2">
      <div
        role="group"
        aria-label={msg('Product photos')}
        onScroll={(event) => {
          const strip = event.currentTarget;
          setSwipedTo(Math.round(strip.scrollLeft / strip.clientWidth));
        }}
        className="flex snap-x snap-mandatory overflow-x-auto [scrollbar-width:none] sm:contents"
      >
        {photos.length === 0 && (
          <ProductImage
            src={null}
            alt={productName}
            className="aspect-3/4 w-full"
          />
        )}
        {photos.map(({ src, alt }, index) => (
          <button
            type="button"
            key={sortedImages[index].id || index}
            disabled={brokenUrls.includes(src)}
            aria-label={`${msg('Zoom image')}: ${alt}`}
            onClick={() => setZoomed(zoomable.findIndex((p) => p.src === src))}
            className="block aspect-3/4 w-full flex-none cursor-zoom-in snap-start overflow-hidden bg-ground focus-visible:-outline-offset-4 disabled:cursor-default"
          >
            <ProductImage
              src={src}
              alt={alt}
              onError={() => setBrokenUrls((urls) => [...urls, src])}
              className="size-full object-cover"
            />
          </button>
        ))}
      </div>
      {photos.length > 1 && (
        <span
          aria-hidden="true"
          className="pointer-events-none relative -mt-9 mr-3 mb-3 h-6 self-end rounded-full bg-white px-2.5 py-[3px] text-[13px] leading-[18px] tabular-nums sm:hidden"
        >
          {swipedTo + 1} / {photos.length}
        </span>
      )}
      {children && (
        <div
          className={`grid content-start gap-8 pt-14 text-balance max-sm:order-2 max-sm:px-4 sm:pt-8 ${
            isOdd ? 'desk:px-6' : 'desk:col-span-2 desk:grid-cols-2 desk:gap-1'
          }`}
        >
          {children}
        </div>
      )}
      {zoomed !== null && zoomable[zoomed] && (
        <PhotoDialog
          title={productName}
          photos={zoomable}
          index={zoomed}
          onIndexChange={setZoomed}
          onClose={() => setZoomed(null)}
        />
      )}
    </div>
  );
};
