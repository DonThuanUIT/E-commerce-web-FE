import { useState } from 'react';
import { axiosInstance } from '../../../config/axios';
import { msg } from '../../../shared/i18n/language.ts';
import { PhotoDialog } from './photoDialog';

/** Photos of one review; each opens enlarged. */
export function ReviewPhotos({ ids }: { ids: string[] }) {
  const [selected, setSelected] = useState<number | null>(null);
  if (!ids.length) return null;

  const photos = ids.map((id, i) => ({
    src: axiosInstance.getUri({ url: '/v1/products/review-images/' + id }),
    alt: msg('Customer photo ') + (i + 1),
  }));
  return (
    <div className="flex flex-wrap gap-1 pt-3">
      {photos.map(({ src, alt }, i) => (
        <button
          key={src}
          type="button"
          aria-label={msg('Enlarge photo ') + (i + 1)}
          onClick={() => setSelected(i)}
          className="w-22 cursor-zoom-in bg-ground"
        >
          <img
            loading="lazy"
            className="aspect-3/4 w-full object-cover"
            src={src}
            alt={alt}
          />
        </button>
      ))}
      {selected !== null && (
        <PhotoDialog
          title={msg('Customer photos')}
          photos={photos}
          index={selected}
          onIndexChange={setSelected}
          onClose={() => setSelected(null)}
        />
      )}
    </div>
  );
}
