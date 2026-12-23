import { msg } from '../../../shared/i18n/language.ts';
import { useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { axiosInstance } from '../../../config/axios';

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
  const control =
    'grid size-11 place-items-center rounded-full bg-white/15 text-white hover:bg-white/30 focus-visible:ring-2';
  return (
    <div className="flex flex-wrap gap-2 pt-2">
      {photos.map((src, i) => (
        <button
          key={src}
          type="button"
          aria-label={msg('Enlarge photo ') + (i + 1)}
          onClick={() => {
            setSelected(i);
            dialog.current?.showModal();
          }}
          className="cursor-zoom-in overflow-hidden rounded-md"
        >
          <img
            loading="lazy"
            className="size-20 object-cover"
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
        className="m-auto max-h-[96dvh] w-[min(94vw,900px)] max-w-none rounded-xl bg-neutral-950 text-white backdrop:bg-black/80"
      >
        {selected !== null && photos[selected] && (
          <>
            <div className="flex items-center justify-between gap-3 p-2 pl-4">
              <p className="text-sm font-medium">{msg('Customer photos')}</p>
              <button
                className={control}
                type="button"
                aria-label={msg('Close photo')}
                onClick={() => dialog.current?.close()}
              >
                <X size={21} />
              </button>
            </div>
            <img
              src={photos[selected]}
              alt={msg('Customer photo ') + (selected + 1)}
              className="mx-auto max-h-[calc(94dvh-8rem)] w-full object-contain"
            />
            {photos.length > 1 && (
              <div className="flex items-center justify-center gap-6 p-2">
                <button
                  type="button"
                  aria-label={msg('Previous image')}
                  className={control}
                  onClick={() => move(-1)}
                >
                  <ChevronLeft size={20} />
                </button>
                <span aria-live="polite" className="text-sm tabular-nums">
                  {selected + 1} / {photos.length}
                </span>
                <button
                  type="button"
                  aria-label={msg('Next image')}
                  className={control}
                  onClick={() => move(1)}
                >
                  <ChevronRight size={20} />
                </button>
              </div>
            )}
          </>
        )}
      </dialog>
    </div>
  );
}
