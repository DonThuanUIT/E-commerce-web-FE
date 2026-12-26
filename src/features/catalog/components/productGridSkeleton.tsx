import { msg } from '../../../shared/i18n/language.ts';

/** Product grid while loading, with blocks the size of `ProductCard`. */
export function ProductGridSkeleton({
  count,
  className = '',
}: {
  count: number;
  className?: string;
}) {
  return (
    <div
      role="group"
      aria-busy="true"
      aria-label={msg('Loading products…')}
      className={`shop-grid ${className}`}
    >
      {Array.from({ length: count }, (_, index) => (
        <div key={index} aria-hidden="true">
          <div className="shop-skeleton aspect-3/4" />
          <div className="shop-skeleton mt-3.5 h-4 max-sm:mx-3" />
          <div className="shop-skeleton mt-2.5 h-5 w-[45%] max-sm:mx-3" />
          <div className="shop-skeleton mt-2.5 h-3.5 w-3/5 max-sm:mx-3" />
        </div>
      ))}
    </div>
  );
}
