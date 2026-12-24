import { msg } from '../../../shared/i18n/language.ts';
import React, { useLayoutEffect, useRef, useState } from 'react';
import { Maximize2, X } from 'lucide-react';
import type { ProductImageDetail } from '../types/product';
import { ProductImage } from '../../../shared/components/ProductImage';

interface ImageGalleryProps {
  images: ProductImageDetail[];
  productName: string;
}

const STAGE_CLASS =
  'relative aspect-4/5 w-full overflow-hidden bg-mist lg:aspect-auto lg:h-[min(62.5vw,900px)]';

/** Full-screen view of one photo; mount it only while open. */
function ZoomDialog({
  src,
  productName,
  caption,
  onClose,
}: {
  src: string;
  productName: string;
  caption: string;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);

  // Closing before React detaches the dialog lets the browser restore focus.
  useLayoutEffect(() => {
    const node = dialog.current;
    node?.showModal();
    return () => node?.close();
  }, []);

  return (
    <dialog
      ref={dialog}
      aria-label={productName}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      className="dialog-panel m-auto max-h-[96dvh] max-w-[min(96vw,1024px)] overflow-hidden"
    >
      <div className="flex items-center justify-between gap-4 py-1 pr-1 pl-4">
        <p className="min-w-0 truncate text-sm">
          <span className="font-semibold">{productName}</span>{' '}
          <span className="text-ink-soft">{caption}</span>
        </p>
        <button
          type="button"
          aria-label={msg('Close')}
          onClick={onClose}
          className="btn-icon"
        >
          <X aria-hidden="true" className="size-5.5" strokeWidth={1.6} />
        </button>
      </div>
      <img
        src={src}
        alt={productName}
        className="mx-auto max-h-[calc(96dvh-52px)] w-auto max-w-full object-contain"
      />
    </dialog>
  );
}

/**
 * Product photos (US-09): one large photo with thumbnails over it on wide
 * screens and below it on phones, and a full-screen view.
 *
 * @param {ImageGalleryProps} props - Photos and the product name for alt texts.
 * @returns {React.JSX.Element} Gallery, or a "no image" panel without photos.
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
      <ProductImage src={null} alt={productName} className={STAGE_CLASS} />
    );
  }
  const canZoom = brokenUrl !== activeUrl;

  return (
    <div className="relative">
      <div className={STAGE_CLASS}>
        <ProductImage
          src={activeUrl}
          alt={msg('{0} - Image {1}', productName, activeIndex + 1)}
          onError={() => setBrokenUrl(activeUrl)}
          className="size-full object-cover object-[50%_20%]"
        />

        <span
          aria-hidden="true"
          className="absolute bottom-0 left-0 bg-white px-3 py-1.5 text-[13px] leading-4.5 font-medium lg:hidden"
        >
          {activeIndex + 1} / {sortedImages.length}
        </span>

        {canZoom && (
          <button
            type="button"
            onClick={() => setIsZoomOpen(true)}
            title={msg('Zoom image')}
            aria-label={msg('Zoom image')}
            className="btn-icon absolute right-0 bottom-0 bg-white lg:right-8 lg:bottom-8"
          >
            <Maximize2
              aria-hidden="true"
              className="size-5"
              strokeWidth={1.6}
            />
          </button>
        )}
      </div>

      {sortedImages.length > 1 && (
        <div
          role="group"
          aria-label={msg('Product photos')}
          className="flex gap-2.5 overflow-x-auto px-5 pt-3 pb-1 lg:absolute lg:bottom-8 lg:left-10 lg:max-h-[calc(100%-4rem)] lg:flex-col lg:overflow-x-hidden lg:overflow-y-auto lg:p-0.5"
        >
          {sortedImages.map((img, idx) => {
            const isSelected = activeIndex === idx;
            return (
              <button
                type="button"
                key={img.id || idx}
                aria-current={isSelected}
                onClick={() => setActiveIndex(idx)}
                className={`h-[85px] w-17 shrink-0 cursor-pointer overflow-hidden border-2 bg-mist transition-colors focus-visible:outline-offset-0 ${
                  isSelected
                    ? 'border-ink'
                    : 'border-white hover:border-line-muted'
                }`}
              >
                <ProductImage
                  src={img.imageUrl}
                  alt={msg('{0} - Thumbnail {1}', productName, idx + 1)}
                  className="size-full object-cover object-center"
                />
              </button>
            );
          })}
        </div>
      )}

      {isZoomOpen && (
        <ZoomDialog
          src={activeUrl}
          productName={productName}
          caption={msg('Image {0}', activeIndex + 1)}
          onClose={() => setIsZoomOpen(false)}
        />
      )}
    </div>
  );
};
