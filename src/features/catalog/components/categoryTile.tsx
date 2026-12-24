import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';

interface CategoryTileProps {
  to: string;
  label: string;
  children: ReactNode;
}

/** Small picture with a name under it; goes in a list of categories. */
export function CategoryTile({ to, label, children }: CategoryTileProps) {
  return (
    <li>
      <Link
        to={to}
        className="group block h-full text-center underline-offset-4 hover:underline"
      >
        <span className="shop-zoom flex h-24 items-center justify-center">
          {children}
        </span>
        <span className="block pt-1 pb-2.5 text-[13px] leading-[18px] uppercase wrap-anywhere sm:px-1">
          {label}
        </span>
      </Link>
    </li>
  );
}

/** A word on a black square, in place of a photo. */
export function CategoryWord({ children }: { children: string }) {
  return (
    <span
      aria-hidden="true"
      className="flex h-15 min-w-15 items-center justify-center bg-ink px-2 text-base font-bold text-white uppercase"
    >
      {children}
    </span>
  );
}

/** The same tile with a word, for links that are not a category. */
export function CategoryWordTile({
  word,
  ...tile
}: Omit<CategoryTileProps, 'children'> & { word: string }) {
  return (
    <CategoryTile {...tile}>
      <CategoryWord>{word}</CategoryWord>
    </CategoryTile>
  );
}
