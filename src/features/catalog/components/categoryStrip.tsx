import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { msg } from '../../../shared/i18n/language.ts';
import { prefersReducedMotion } from '../../../shared/utils/motion.ts';
import { CategoryImage } from './categoryImage';
import { CategoryWord } from './categoryTile';

export interface CategoryStripTile {
  to: string;
  label: string;
  /** Without a photo the label is shown as a word on black. */
  imageUrl?: string | null;
  current: boolean;
}

interface CategoryStripProps {
  title: string;
  tiles: CategoryStripTile[];
  isLoading: boolean;
}

const ROW =
  '-mx-4 mt-3 flex items-start gap-2 overflow-x-auto px-4 py-0.5 [scrollbar-width:none] desk:-mx-0.5 desk:mt-3.5 desk:gap-3 desk:px-0.5';
const TILE = 'w-24 flex-none sm:w-28 desk:w-33';

/** Page title with arrows, above a row of category photos that scrolls sideways. */
export function CategoryStrip({ title, tiles, isLoading }: CategoryStripProps) {
  const row = useRef<HTMLUListElement>(null);
  const [overflows, setOverflows] = useState(false);
  const currentTo = tiles.find((tile) => tile.current)?.to;

  useEffect(() => {
    const list = row.current;
    if (!list) return;
    const observer = new ResizeObserver(() =>
      setOverflows(list.scrollWidth > list.clientWidth),
    );
    observer.observe(list);
    return () => observer.disconnect();
  }, [tiles.length, isLoading]);

  // A chosen category far to the right must not stay out of view.
  useEffect(() => {
    const list = row.current;
    const tile = list?.querySelector('[aria-current]');
    if (!list || !tile) return;
    const box = list.getBoundingClientRect();
    const target = tile.getBoundingClientRect();
    if (target.left < box.left || target.right > box.right)
      list.scrollLeft += target.left - box.left - 16;
  }, [currentTo]);

  const slide = (direction: 1 | -1) =>
    row.current?.scrollBy({
      left: direction * 576,
      behavior: prefersReducedMotion() ? 'auto' : 'smooth',
    });

  return (
    <>
      <div className="flex min-h-11 items-center justify-between gap-4 pt-1">
        <h1 className="shop-h1 wrap-anywhere">{title}</h1>
        {overflows && (
          <div className="-mr-2.5 flex flex-none max-desk:hidden">
            <button
              type="button"
              aria-label={msg('Previous categories')}
              onClick={() => slide(-1)}
              className="shop-icon-btn"
            >
              <ChevronLeft className="size-6" strokeWidth={1.6} aria-hidden />
            </button>
            <button
              type="button"
              aria-label={msg('Next categories')}
              onClick={() => slide(1)}
              className="shop-icon-btn"
            >
              <ChevronRight className="size-6" strokeWidth={1.6} aria-hidden />
            </button>
          </div>
        )}
      </div>

      {isLoading ? (
        <div className={ROW} aria-hidden="true">
          {Array.from({ length: 8 }, (_, index) => (
            <div key={index} className={TILE}>
              <div className="shop-skeleton aspect-3/4" />
              <div className="shop-skeleton mt-3 mb-1 h-4 w-3/4" />
            </div>
          ))}
        </div>
      ) : (
        tiles.length > 0 && (
          <nav aria-label={msg('Subcategory')}>
            <ul ref={row} className={ROW}>
              {tiles.map((tile) => (
                <li key={tile.to} className={TILE}>
                  <Link
                    to={tile.to}
                    aria-current={tile.current ? 'page' : undefined}
                    className="group block text-[13px] leading-[18px] focus-visible:-outline-offset-2 sm:text-sm sm:leading-5"
                  >
                    <span
                      className={`flex aspect-3/4 items-center justify-center overflow-hidden bg-ground ${
                        tile.current ? 'ring-1 ring-ink ring-offset-1' : ''
                      }`}
                    >
                      {tile.imageUrl === undefined ? (
                        <CategoryWord>{tile.label}</CategoryWord>
                      ) : (
                        <CategoryImage
                          src={tile.imageUrl}
                          className="shop-zoom size-full object-cover object-[50%_30%] mix-blend-multiply"
                        />
                      )}
                    </span>
                    <span
                      className={`block px-0.5 pt-2.5 pb-1 underline-offset-4 wrap-anywhere group-hover:underline ${
                        tile.current ? 'font-semibold' : ''
                      }`}
                    >
                      {tile.label}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        )
      )}
    </>
  );
}
