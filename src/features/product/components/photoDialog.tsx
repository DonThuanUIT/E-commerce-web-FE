import { useEffect } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Dialog } from '../../../shared/components/Dialog';
import { msg } from '../../../shared/i18n/language.ts';

interface PhotoDialogProps {
  title: string;
  photos: { src: string; alt: string }[];
  index: number;
  onIndexChange: (index: number) => void;
  onClose: () => void;
}

/** Enlarged photo with previous and next; the arrow keys work too. */
export function PhotoDialog({
  title,
  photos,
  index,
  onIndexChange,
  onClose,
}: PhotoDialogProps) {
  const count = photos.length;
  const move = (step: number) => onIndexChange((index + step + count) % count);

  useEffect(() => {
    if (count < 2) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'ArrowLeft') onIndexChange((index - 1 + count) % count);
      if (event.key === 'ArrowRight') onIndexChange((index + 1) % count);
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [count, index, onIndexChange]);

  return (
    <Dialog title={title} variant="wide" onClose={onClose}>
      <img
        src={photos[index].src}
        alt={photos[index].alt}
        className="max-h-[calc(100dvh-240px)] w-full bg-ground object-contain"
      />
      {count > 1 && (
        <div className="flex items-center justify-between pt-3">
          <button
            type="button"
            aria-label={msg('Previous image')}
            onClick={() => move(-1)}
            className="shop-icon-btn"
          >
            <ChevronLeft className="size-6" strokeWidth={1.6} aria-hidden />
          </button>
          <span aria-live="polite" className="shop-sub tabular-nums">
            {index + 1} / {count}
          </span>
          <button
            type="button"
            aria-label={msg('Next image')}
            onClick={() => move(1)}
            className="shop-icon-btn"
          >
            <ChevronRight className="size-6" strokeWidth={1.6} aria-hidden />
          </button>
        </div>
      )}
    </Dialog>
  );
}
