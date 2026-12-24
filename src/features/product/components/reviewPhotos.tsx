import { msg } from '../../../shared/i18n/language.ts';
import { useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { axiosInstance } from '../../../config/axios';

/**
 * Thumbnails of the photos in a review, opening a full-screen viewer that also
 * follows the left and right arrow keys.
 *
 * @param {{ ids: string[] }} props - Image IDs of the review.
 * @returns {React.JSX.Element | null} Thumbnails, or nothing without photos.
 */
export function ReviewPhotos({ ids }: { ids: string[] }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [selected, setSelected] = useState<number | null>(null);
  if (!ids.length) return null;

  const photos = ids.map((id) =>
    axiosInstance.getUri({ url: '/v1/products/review-images/' + id }),
  );
  function move(step: number) {
    setSelected((i) =>
      i === null ? null : (i + step + photos.length) % photos.length,
    );
  }
  return (
    <div className="flex flex-wrap gap-2 pt-3">
      {photos.map((src, i) => (
        <button
          key={src}
          type="button"
          aria-label={msg('Enlarge photo ') + (i + 1)}
          onClick={() => {
            setSelected(i);
            dialog.current?.showModal();
          }}
          className="cursor-zoom-in overflow-hidden bg-mist"
        >
          <img
            loading="lazy"
            className="h-[85px] w-17 object-cover"
            src={src}
            alt={msg('Customer photo ') + (i + 1)}
          />
        </button>
      ))}
      <dialog
        aria-label={msg('Review photo')}
        ref={dialog}
        onClose={() => setSelected(null)}
        onKeyDown={(e) => {
          if (e.key === 'ArrowLeft') move(-1);
          if (e.key === 'ArrowRight') move(1);
        }}
        className="dialog-panel m-auto max-h-[96dvh] w-[min(94vw,900px)] max-w-none"
      >
        {selected !== null && photos[selected] && (
          <>
            <div className="flex items-center justify-between gap-3 py-1 pr-1 pl-4">
              <p className="text-sm font-semibold">{msg('Customer photos')}</p>
              <button
                className="btn-icon"
                type="button"
                aria-label={msg('Close photo')}
                onClick={() => dialog.current?.close()}
              >
                <X aria-hidden="true" className="size-5.5" strokeWidth={1.6} />
              </button>
            </div>
            <img
              src={photos[selected]}
              alt={msg('Customer photo ') + (selected + 1)}
              className="mx-auto max-h-[calc(94dvh-8rem)] w-full object-contain"
            />
            {photos.length > 1 && (
              <div className="flex items-center justify-center gap-6 p-1">
                <button
                  type="button"
                  aria-label={msg('Previous image')}
                  className="btn-icon"
                  onClick={() => move(-1)}
                >
                  <ChevronLeft
                    aria-hidden="true"
                    className="size-5.5"
                    strokeWidth={1.6}
                  />
                </button>
                <span aria-live="polite" className="text-sm">
                  {selected + 1} / {photos.length}
                </span>
                <button
                  type="button"
                  aria-label={msg('Next image')}
                  className="btn-icon"
                  onClick={() => move(1)}
                >
                  <ChevronRight
                    aria-hidden="true"
                    className="size-5.5"
                    strokeWidth={1.6}
                  />
                </button>
              </div>
            )}
          </>
        )}
      </dialog>
    </div>
  );
}
