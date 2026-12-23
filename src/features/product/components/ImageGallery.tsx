import { msg } from '../../../shared/i18n/language.ts';
import React, { useState } from 'react';
import { Maximize2, X } from 'lucide-react';
import type { ProductImageDetail } from '../types/product';
import { ProductImage } from '../../../shared/components/ProductImage';

interface ImageGalleryProps {
  images: ProductImageDetail[];
  productName: string;
}

/**
 * Editorial Luxury Product Image Gallery component (US-09).
 *
 * Implements a primary focal image showcase on top with an interactive
 * thumbnail strip directly underneath.
 */
export const ImageGallery: React.FC<ImageGalleryProps> = ({
  images,
  productName,
}) => {
  // Sort images by displayOrder ascending
  const sortedImages = [...images].sort(
    (a, b) => a.displayOrder - b.displayOrder,
  );

  const [activeIndex, setActiveIndex] = useState(() =>
    Math.max(
      0,
      sortedImages.findIndex((img) => img.isPrimary),
    ),
  );
  const [brokenUrl, setBrokenUrl] = useState<string | null>(null);
  const [isZoomOpen, setIsZoomOpen] = useState(false);

  const activeUrl = sortedImages[activeIndex]?.imageUrl;
  if (!activeUrl) {
    return (
      <ProductImage
        src={null}
        alt={productName}
        className="aspect-3/4 w-full overflow-hidden rounded-2xl border border-neutral-200"
      />
    );
  }
  const canZoom = brokenUrl !== activeUrl;

  return (
    <div className="space-y-4">
      {/* 1. Primary Focal Image (Khung ảnh chính lớn ở trên) */}
      <div className="group relative aspect-3/4 w-full overflow-hidden rounded-2xl border border-neutral-200 bg-neutral-100 shadow-sm">
        <ProductImage
          src={activeUrl}
          alt={msg('{0} - Image {1}', productName, activeIndex + 1)}
          onError={() => setBrokenUrl(activeUrl)}
          className="h-full w-full object-cover object-center"
        />

        {canZoom && (
          <button
            type="button"
            onClick={() => setIsZoomOpen(true)}
            className="absolute right-4 bottom-4 flex min-h-11 cursor-pointer items-center gap-1.5 rounded-full bg-neutral-900/80 px-4 text-xs font-medium text-white hover:bg-neutral-900"
          >
            <Maximize2 className="h-3.5 w-3.5" aria-hidden />
            <span>{msg('Zoom image')}</span>
          </button>
        )}
      </div>

      {/* 2. Thumbnails Strip (Hàng ảnh thu nhỏ bên dưới) */}
      <div className="space-y-1.5">
        <div className="text-[11px] font-medium tracking-wider text-neutral-400 uppercase">
          {msg('{0} images', sortedImages.length)}
        </div>
        <div className="flex gap-3 overflow-x-auto pb-1.5">
          {sortedImages.map((img, idx) => {
            const isSelected = activeIndex === idx;
            return (
              <button
                type="button"
                key={img.id || idx}
                aria-current={isSelected}
                onClick={() => setActiveIndex(idx)}
                className={`group relative aspect-3/4 w-20 flex-shrink-0 cursor-pointer overflow-hidden rounded-xl border bg-neutral-100 transition-all duration-200 sm:w-24 ${
                  isSelected
                    ? 'border-neutral-900 ring-2 ring-neutral-900 ring-offset-2'
                    : 'border-neutral-200 opacity-70 hover:border-neutral-400 hover:opacity-100'
                }`}
              >
                <ProductImage
                  src={img.imageUrl}
                  alt={msg('{0} - Thumbnail {1}', productName, idx + 1)}
                  className="h-full w-full object-cover object-center transition-transform duration-300 group-hover:scale-110"
                />
                {isSelected && (
                  <span className="absolute inset-x-0 bottom-0 bg-neutral-900/75 py-0.5 text-center text-[9px] font-medium text-white">
                    {msg('Viewing')}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* 3. Modal Fullscreen Inspection */}
      {isZoomOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-md"
          onClick={() => setIsZoomOpen(false)}
        >
          <div
            className="relative flex max-h-[92vh] max-w-5xl flex-col items-center justify-center overflow-hidden rounded-2xl bg-neutral-950 p-2 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setIsZoomOpen(false)}
              className="absolute top-4 right-4 z-10 flex cursor-pointer items-center gap-1.5 rounded-full bg-white/20 px-3 py-1.5 text-xs font-medium text-white backdrop-blur-md transition-colors hover:bg-white/30"
            >
              <X className="h-4 w-4" />
              <span>{msg('Close (Esc)')}</span>
            </button>

            <img
              src={activeUrl}
              alt={productName}
              className="max-h-[85vh] w-auto max-w-full rounded-lg object-contain shadow-lg"
            />

            <div className="mt-3 flex items-center gap-2 text-xs text-neutral-400">
              <span>{productName}</span>
              <span>•</span>
              <span>{msg('Image {0}', activeIndex + 1)}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
