import { msg } from '../i18n/language.ts';
import { useState, type ComponentProps } from 'react';
import { ImageOff } from 'lucide-react';

type ProductImageProps = Omit<ComponentProps<'img'>, 'src' | 'alt'> & {
  src: string | null | undefined;
  alt: string;
};

/**
 * Product photo that says so when there is none or it fails to load, instead of showing
 * a stock photo of another product. Needs a sized `className`; boxes narrower than 6rem
 * show only the icon.
 */
export function ProductImage({
  src,
  alt,
  className = '',
  onError,
  ...rest
}: ProductImageProps) {
  // Holds the URL, not a flag, so a new `src` is tried again.
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  if (!src || failedSrc === src) {
    return (
      <div
        role="img"
        aria-label={`${alt} (${msg('No image available')})`}
        title={msg('No image available')}
        className={`@container ${className}`}
      >
        <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-neutral-100 text-neutral-600">
          <ImageOff className="h-5 w-5" aria-hidden />
          <span className="hidden text-xs font-medium @min-[6rem]:block">
            {msg('No image available')}
          </span>
        </div>
      </div>
    );
  }

  return (
    <img
      {...rest}
      src={src}
      alt={alt}
      className={className}
      onError={(event) => {
        setFailedSrc(src);
        onError?.(event);
      }}
    />
  );
}
