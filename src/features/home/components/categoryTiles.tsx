import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { msg } from '../../../shared/i18n/language.ts';
import { useCategoryTree } from '../../catalog';
import { CategoryImage } from '../../catalog/components/categoryImage';
import { listHomeCategories } from '../../catalog/utils/homeCategories';

const GRID =
  '-mx-2 grid grid-cols-3 gap-x-1 gap-y-2 sm:mx-0 sm:grid-cols-6 sm:gap-x-2 sm:gap-y-3';

/** "Shop by category": every second-level category, then a tile for the newest products. */
export function CategoryTiles() {
  const { data: tree = [], isLoading, isError, refetch } = useCategoryTree();
  const categories = listHomeCategories(tree);

  return (
    <section
      aria-labelledby="home-categories"
      className="shop-wrap pt-10 sm:pt-14"
    >
      <h2 id="home-categories" className="shop-h2 pb-6">
        {msg('Shop by category')}
      </h2>

      {isError && (
        <div role="alert" className="border-t border-line pt-6">
          <p>{msg('Could not load categories.')}</p>
          <button
            type="button"
            onClick={() => refetch()}
            className="shop-btn shop-btn-outline mt-5"
          >
            {msg('Retry')}
          </button>
        </div>
      )}

      {isLoading ? (
        <div className={GRID} aria-busy="true">
          {Array.from({ length: 12 }, (_, index) => (
            <div key={index} aria-hidden="true">
              <div className="flex h-24 items-center justify-center">
                <div className="shop-skeleton h-24 w-18" />
              </div>
              <div className="shop-skeleton mx-auto mt-2 mb-3 h-4 w-3/5" />
            </div>
          ))}
        </div>
      ) : categories.length > 0 ? (
        <>
          <ul className={GRID}>
            {categories.map((category) => (
              <CategoryTile
                key={category.id}
                to={`/categories/${encodeURIComponent(category.slug)}`}
                label={category.name}
              >
                <CategoryImage
                  src={category.imageUrl}
                  className="size-24 object-contain"
                />
              </CategoryTile>
            ))}
            <CategoryTile to="/products" label={msg('New in')}>
              <span
                aria-hidden="true"
                className="flex size-15 items-center justify-center bg-ink text-base font-bold text-white uppercase"
              >
                {msg('New')}
              </span>
            </CategoryTile>
          </ul>
          <Link
            to="/products"
            className="shop-btn shop-btn-outline mx-auto mt-5 flex w-full max-w-[540px] font-normal uppercase sm:mt-7"
          >
            {msg('View all product categories')}
          </Link>
        </>
      ) : (
        !isError && (
          <p className="border-t border-line pt-6">
            {msg('No categories to show yet.')}
          </p>
        )
      )}
    </section>
  );
}

function CategoryTile({
  to,
  label,
  children,
}: {
  to: string;
  label: string;
  children: ReactNode;
}) {
  return (
    <li>
      <Link
        to={to}
        className="block h-full text-center underline-offset-4 hover:underline"
      >
        <span className="flex h-24 items-center justify-center">
          {children}
        </span>
        <span className="block pt-1 pb-2.5 text-[13px] leading-[18px] uppercase wrap-anywhere sm:px-1">
          {label}
        </span>
      </Link>
    </li>
  );
}
