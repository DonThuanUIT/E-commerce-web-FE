import { useState, type FormEvent } from 'react';
import { Search } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { Dialog } from '../../../shared/components/Dialog';
import { categoryLabel } from '../../../shared/i18n/labels.ts';
import { msg } from '../../../shared/i18n/language.ts';
import { LanguageMenu } from '../../../shared/i18n/languageMenu';
import { useCategoryTree } from '../hooks/useCatalog';
import type { CategoryTreeNode } from '../types/catalogType';
import { listHomeCategories } from '../utils/homeCategories';
import { CategoryImage } from './categoryImage';
import { CategoryTile, CategoryWordTile } from './categoryTile';

const categoryPath = (category: CategoryTreeNode) =>
  `/categories/${encodeURIComponent(category.slug)}`;

const MORE_LINKS = [
  { label: msg('All products'), to: '/products' },
  { label: msg('Track order'), to: '/track-order' },
  { label: msg('Wishlist'), to: '/account/wishlist' },
  { label: msg('Body measurements'), to: '/account/measurements' },
  { label: msg('Contact support'), to: '/support' },
];

/**
 * The store menu, a sheet from the top of the screen: one top category at a time, a search box
 * and links to other pages.
 */
export function CategoryMenu({
  focusSearch = false,
  onClose,
}: {
  /** Starts in the search box. */
  focusSearch?: boolean;
  onClose: () => void;
}) {
  const { data: tree = [] } = useCategoryTree();
  const navigate = useNavigate();
  const [activeId, setActiveId] = useState(tree[0]?.id);
  const [query, setQuery] = useState('');
  const active = tree.find((category) => category.id === activeId) ?? tree[0];

  const handleSearch = (event: FormEvent) => {
    event.preventDefault();
    const trimmed = query.trim();
    onClose();
    navigate(
      trimmed ? `/products?q=${encodeURIComponent(trimmed)}` : '/products',
    );
  };

  return (
    <Dialog
      variant="top"
      title={msg('Product categories')}
      onClose={onClose}
      header={
        <>
          <span className="text-[21px] leading-7 font-bold tracking-[-0.01em] max-[359px]:hidden desk:text-2xl">
            ATELIER
          </span>
          <div className="flex min-w-0 flex-1 overflow-x-auto desk:pl-4">
            {tree.map((category) => (
              <button
                key={category.id}
                type="button"
                aria-pressed={category === active}
                onClick={() => setActiveId(category.id)}
                className={`relative min-h-11 cursor-pointer px-3.5 text-[15px] whitespace-nowrap uppercase after:absolute after:inset-x-3.5 after:bottom-1 after:h-0.5 after:bg-current hover:text-ink focus-visible:-outline-offset-2 ${
                  category === active
                    ? 'text-ink'
                    : 'text-ink-soft after:hidden'
                }`}
              >
                {categoryLabel(category.name)}
              </button>
            ))}
          </div>
          <div className="max-sm:hidden">
            <LanguageMenu className="text-ink hover:bg-ground" />
          </div>
        </>
      }
    >
      <div
        className="mx-auto max-w-[928px] px-4 pt-3 pb-8 sm:pt-4 sm:pb-10"
        // The link has already handled a plain click; other clicks open a new tab.
        onClick={(event) => {
          if (event.defaultPrevented && (event.target as Element).closest('a'))
            onClose();
        }}
      >
        <form
          role="search"
          onSubmit={handleSearch}
          className="mb-6 flex h-12 items-center rounded-full border border-field pr-1 focus-within:outline-2 focus-within:outline-offset-1 focus-within:outline-ink sm:mb-8"
        >
          <input
            type="search"
            data-autofocus={focusSearch || undefined}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={msg('Search products...')}
            aria-label={msg('Search products')}
            className="h-11 min-w-0 flex-1 bg-transparent pl-[18px] outline-none placeholder:text-ink-soft placeholder:opacity-100 focus-visible:outline-none"
          />
          <button
            type="submit"
            aria-label={msg('Search')}
            className="shop-icon-btn"
          >
            <Search className="size-[22px]" strokeWidth={1.6} aria-hidden />
          </button>
        </form>

        {active && (
          <ul
            key={active.id}
            aria-label={categoryLabel(active.name)}
            className="shop-in -mx-2 grid grid-cols-3 gap-x-1 gap-y-2 sm:mx-0 sm:grid-cols-6 sm:gap-x-2 sm:gap-y-4"
          >
            {listHomeCategories([active]).map((category) => (
              <CategoryTile
                key={category.id}
                to={categoryPath(category)}
                label={categoryLabel(category.name)}
              >
                <CategoryImage
                  src={category.imageUrl}
                  className="size-24 object-contain"
                />
              </CategoryTile>
            ))}
            {active.children.length > 0 && (
              <CategoryWordTile
                to={categoryPath(active)}
                label={msg('View all {0}', categoryLabel(active.name))}
                word={msg('All')}
              />
            )}
            <CategoryWordTile
              to="/products"
              label={msg('New in')}
              word={msg('New')}
            />
          </ul>
        )}

        <nav
          aria-label={msg('Other pages')}
          className="mt-6 border-t border-line pt-3 sm:mt-8 sm:flex sm:flex-wrap sm:justify-center sm:gap-x-8"
        >
          {MORE_LINKS.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className="flex min-h-11 items-center underline-offset-4 hover:underline"
            >
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="-mx-2.5 pt-2 sm:hidden">
          <LanguageMenu className="text-ink hover:bg-ground" />
        </div>
      </div>
    </Dialog>
  );
}
