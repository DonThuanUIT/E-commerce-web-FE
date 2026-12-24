import { useState } from 'react';
import { categoryLabel } from '../../../shared/i18n/labels.ts';
import { msg } from '../../../shared/i18n/language.ts';
import { useCategoryTree } from '../../catalog';
import { CategoryImage } from '../../catalog/components/categoryImage';
import { CategoryMenu } from '../../catalog/components/categoryMenu';
import {
  CategoryTile,
  CategoryWordTile,
} from '../../catalog/components/categoryTile';
import { listHomeCategories } from '../../catalog/utils/homeCategories';

const GRID =
  '-mx-2 grid grid-cols-3 gap-x-1 gap-y-2 sm:mx-0 sm:grid-cols-6 sm:gap-x-2 sm:gap-y-3';

/** "Shop by category": every second-level category, then a tile for the newest products. */
export function CategoryTiles() {
  const { data: tree = [], isLoading, isError, refetch } = useCategoryTree();
  const categories = listHomeCategories(tree);
  const [menuOpen, setMenuOpen] = useState(false);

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
                label={categoryLabel(category.name)}
              >
                <CategoryImage
                  src={category.imageUrl}
                  className="size-24 object-contain"
                />
              </CategoryTile>
            ))}
            <CategoryWordTile
              to="/products"
              label={msg('New in')}
              word={msg('New')}
            />
          </ul>
          <button
            type="button"
            aria-haspopup="dialog"
            onClick={() => setMenuOpen(true)}
            className="shop-btn shop-btn-outline mx-auto mt-5 flex w-full max-w-[540px] font-normal uppercase sm:mt-7"
          >
            {msg('View all product categories')}
          </button>
          {menuOpen && <CategoryMenu onClose={() => setMenuOpen(false)} />}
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
