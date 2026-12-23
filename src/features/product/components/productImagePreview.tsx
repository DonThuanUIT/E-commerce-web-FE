import { msg } from '../../../shared/i18n/language.ts';
import { useState } from 'react';
import { ImageOff } from 'lucide-react';
import { getProductImagePreviewUrl } from '../utils/productForm';

/** Dynamic gallery image and its accessible description. */
interface ProductImagePreviewProps {
  /** User-entered URL; only HTTP(S) links are previewed. */
  imageUrl: string;
  /** Describes the gallery position without relying on the image content. */
  alt: string;
}

/**
 * Displays a user-supplied image in the design's portrait thumbnail slot.
 * A failed or unsupported URL shows an explicit fallback. Changing a failed URL
 * attempts the new source without requiring the gallery row to remount.
 * @param {ProductImagePreviewProps} props - URL and accessible gallery description.
 * @returns {React.JSX.Element} Portrait preview or a visible unavailable-image state.
 */
export function ProductImagePreview({
  imageUrl,
  alt,
}: ProductImagePreviewProps) {
  const source = getProductImagePreviewUrl(imageUrl);
  const [failedSource, setFailedSource] = useState<string | null>(null);
  return (
    <div className="flex aspect-[3/4] items-center justify-center overflow-hidden rounded-lg bg-surface-container-low">
      {source && source !== failedSource ? (
        <img
          src={source}
          alt={alt}
          referrerPolicy="no-referrer"
          onError={() => setFailedSource(source)}
          className="h-full w-full object-cover"
        />
      ) : (
        <div className="flex flex-col items-center gap-2 p-2 text-center text-secondary">
          <ImageOff aria-hidden="true" className="h-5 w-5" />
          <span className="font-body text-[10px]">
            {msg('Preview unavailable')}
          </span>
        </div>
      )}
    </div>
  );
}
