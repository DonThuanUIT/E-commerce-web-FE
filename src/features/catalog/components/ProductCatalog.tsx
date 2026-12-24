import { attributeLabel } from '../../../shared/i18n/labels.ts';
import { msg } from '../../../shared/i18n/language.ts';
import React, { useMemo, useState, useRef, useEffect } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import {
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Columns2,
  Columns3,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import {
  formatVND,
  normalizeSearchText,
} from '../../../shared/utils/formatters';
import {
  useCatalogProducts,
  useCategoryDetail,
  useCategoryFilters,
  useCategoryTree,
} from '../hooks/useCatalog';
import type { CatalogQueryParams } from '../types/catalogType';
import { CatalogFilterSidebar } from './CatalogFilterSidebar';
import { ProductCard, ProductCardSkeleton } from './ProductCard';

const SORT_OPTIONS = [
  { value: 'createdAt,desc', label: msg('Newest') },
  { value: 'price,asc', label: msg('Price: low to high') },
  { value: 'price,desc', label: msg('Price: high to low') },
  { value: 'soldCount,desc', label: msg('Best sellers') },
  { value: 'avgRating,desc', label: msg('Top rated') },
];

const DEFAULT_PAGE_SIZE = 12;

/** Applied filter that is removed when pressed. */
function FilterChip({
  label,
  onRemove,
}: {
  label: string;
  onRemove: () => void;
}) {
  return (
    <button
      type="button"
      aria-label={msg('Remove filter: {0}', label)}
      onClick={onRemove}
      className="inline-flex min-h-11 cursor-pointer items-center gap-2 text-left text-[15px] leading-5 font-medium underline-offset-4 hover:text-wine hover:underline"
    >
      {label}
      <X aria-hidden="true" className="size-3.5 shrink-0" strokeWidth={2} />
    </button>
  );
}

/**
 * Product list with filters kept in the URL, sorting and paging (US-06, US-07).
 *
 * @returns {React.JSX.Element} Main content of the product and category pages.
 */
export const ProductCatalog: React.FC = () => {
  const { slug: categorySlug } = useParams<{ slug?: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const [gridCols, setGridCols] = useState<2 | 3>(3);

  const searchKeyword = searchParams.get('q')?.trim() || '';
  const sort = searchParams.get('sort') || 'createdAt,desc';
  const minPriceParam = searchParams.get('minPrice');
  const maxPriceParam = searchParams.get('maxPrice');
  const minPrice = minPriceParam ? Number(minPriceParam) : null;
  const maxPrice = maxPriceParam ? Number(maxPriceParam) : null;
  const inStockOnly = searchParams.get('inStock') === 'true';
  const selectedAttributeIds = searchParams.getAll('attr').filter(Boolean);
  const currentPage = Math.max(0, Number(searchParams.get('page') || '0') || 0);

  const queryParams: CatalogQueryParams = useMemo(
    () => ({
      page: searchKeyword ? 0 : currentPage,
      size: searchKeyword ? 50 : DEFAULT_PAGE_SIZE,
      sort,
      minPrice:
        minPrice !== null && !Number.isNaN(minPrice) ? minPrice : undefined,
      maxPrice:
        maxPrice !== null && !Number.isNaN(maxPrice) ? maxPrice : undefined,
      attributeValueIds:
        selectedAttributeIds.length > 0 ? selectedAttributeIds : undefined,
      inStock: inStockOnly,
    }),
    [
      currentPage,
      inStockOnly,
      maxPrice,
      minPrice,
      searchKeyword,
      selectedAttributeIds,
      sort,
    ],
  );

  const { data: categories = [] } = useCategoryTree();
  const { data: categoryDetail } = useCategoryDetail(categorySlug);
  const { data: filterOptions } = useCategoryFilters(categorySlug);
  const {
    data: productPage,
    isLoading,
    isError,
    error,
    refetch,
  } = useCatalogProducts(categorySlug, queryParams);

  const displayedProducts = useMemo(() => {
    const rawItems = productPage?.items ?? [];
    if (!searchKeyword) return rawItems;

    const normalizedQuery = normalizeSearchText(searchKeyword);
    return rawItems.filter(
      (item) =>
        normalizeSearchText(item.name).includes(normalizedQuery) ||
        normalizeSearchText(item.slug).includes(normalizedQuery),
    );
  }, [productPage?.items, searchKeyword]);

  const attributeLabelMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const attr of filterOptions?.attributes ?? []) {
      for (const val of attr.values) {
        map.set(
          val.id,
          `${attributeLabel(attr.name)}: ${attributeLabel(val.value)}`,
        );
      }
    }
    return map;
  }, [filterOptions]);

  const updateParams = (mutate: (next: URLSearchParams) => void) => {
    const next = new URLSearchParams(searchParams);
    mutate(next);
    setSearchParams(next);
  };

  const handleSortChange = (nextSort: string) => {
    updateParams((next) => {
      next.set('sort', nextSort);
      next.delete('page');
    });
  };

  const handleToggleAttribute = (valueId: string) => {
    updateParams((next) => {
      const existing = next.getAll('attr');
      next.delete('attr');
      if (existing.includes(valueId)) {
        for (const id of existing) {
          if (id !== valueId) next.append('attr', id);
        }
      } else {
        for (const id of existing) next.append('attr', id);
        next.append('attr', valueId);
      }
      next.delete('page');
    });
  };

  const handleApplyPriceRange = (min: number | null, max: number | null) => {
    updateParams((next) => {
      if (min !== null) next.set('minPrice', String(min));
      else next.delete('minPrice');
      if (max !== null) next.set('maxPrice', String(max));
      else next.delete('maxPrice');
      next.delete('page');
    });
  };

  const handleToggleInStock = (checked: boolean) => {
    updateParams((next) => {
      if (checked) next.set('inStock', 'true');
      else next.delete('inStock');
      next.delete('page');
    });
  };

  const handleClearSearchKeyword = () => {
    updateParams((next) => {
      next.delete('q');
      next.delete('page');
    });
  };

  const handleResetFilters = () => {
    setSearchParams(new URLSearchParams());
  };

  const handlePageChange = (targetPage: number) => {
    updateParams((next) => {
      if (targetPage <= 0) next.delete('page');
      else next.set('page', String(targetPage));
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const filterCount =
    Number(Boolean(searchKeyword)) +
    Number(minPrice !== null || maxPrice !== null) +
    Number(inStockOnly) +
    selectedAttributeIds.length;
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [categorySlug]);

  const sheet = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const desktop = window.matchMedia('(min-width: 64rem)');
    const close = () => sheet.current?.close();
    desktop.addEventListener('change', close);
    return () => desktop.removeEventListener('change', close);
  }, []);
  const filters = (
    <CatalogFilterSidebar
      categories={categories}
      activeCategorySlug={categorySlug}
      filterOptions={filterOptions}
      selectedAttributeIds={selectedAttributeIds}
      minPrice={minPrice}
      maxPrice={maxPrice}
      inStockOnly={inStockOnly}
      onToggleAttribute={handleToggleAttribute}
      onApplyPriceRange={handleApplyPriceRange}
      onToggleInStock={handleToggleInStock}
    />
  );

  const pageTitle = categoryDetail
    ? categoryDetail.name
    : searchKeyword
      ? msg('Search results: "{0}"', searchKeyword)
      : msg('All products');

  const totalCount = searchKeyword
    ? displayedProducts.length
    : (productPage?.totalElements ?? 0);

  // Tabs show the branch being viewed, or every subcategory on the full list.
  const activeBranch = categories.find(
    (cat) =>
      cat.slug === categorySlug ||
      cat.children.some((child) => child.slug === categorySlug),
  );
  const tabCategories = activeBranch
    ? activeBranch.children
    : categories.flatMap((cat) => (cat.children.length ? cat.children : [cat]));
  const categoryTabs = [
    {
      to: activeBranch ? `/categories/${activeBranch.slug}` : '/products',
      label: msg('All'),
      active: activeBranch ? activeBranch.slug === categorySlug : !categorySlug,
    },
    ...tabCategories.map((cat) => ({
      to: `/categories/${cat.slug}`,
      label: cat.name,
      active: cat.slug === categorySlug,
    })),
  ];
  const gridClass = `grid grid-cols-2 gap-x-3 gap-y-9 lg:gap-x-5 lg:gap-y-14 ${
    gridCols === 2 ? 'lg:grid-cols-2' : 'lg:grid-cols-2 xl:grid-cols-3'
  }`;

  return (
    <main className="page-frame">
      <nav
        aria-label={msg('Breadcrumb')}
        className="flex flex-wrap items-center gap-x-2.5 pt-1 text-sm text-ink-soft lg:pt-3"
      >
        <Link
          to="/"
          className="inline-flex min-h-11 items-center text-ink hover:text-wine"
        >
          {msg('Home')}
        </Link>
        <span aria-hidden="true">/</span>
        {categoryDetail ? (
          <>
            <Link
              to="/products"
              className="inline-flex min-h-11 items-center text-ink hover:text-wine"
            >
              {msg('Product')}
            </Link>
            <span aria-hidden="true">/</span>
            <span aria-current="page">{categoryDetail.name}</span>
          </>
        ) : (
          <Link
            to="/products"
            className="inline-flex min-h-11 items-center hover:text-wine"
          >
            {msg('Product')}
          </Link>
        )}
      </nav>

      <div className="flex flex-wrap items-baseline justify-between gap-x-8 gap-y-1 pt-1 pb-4 lg:pt-5 lg:pb-7">
        <h1
          className={
            searchKeyword
              ? 'type-h1 min-w-0 wrap-break-word'
              : 'min-w-0 text-[40px] leading-[47px] font-[450] tracking-[-0.035em] text-balance font-stretch-expanded wrap-break-word lg:-ml-[0.04em] lg:text-[80px] lg:leading-[90px]'
          }
        >
          {pageTitle}
        </h1>
        <p className="text-ink-soft lg:type-h3 lg:text-ink">
          {totalCount} {msg('products')}
        </p>
      </div>

      {tabCategories.length > 0 && (
        <nav
          aria-label={msg('Subcategories')}
          className="-mx-5 flex gap-x-6 overflow-x-auto border-b border-line px-5 [scrollbar-width:none] lg:mx-0 lg:gap-x-7 lg:px-0 [&::-webkit-scrollbar]:hidden"
        >
          {categoryTabs.map((tab) => (
            <Link
              key={tab.to}
              to={tab.to}
              aria-current={tab.active ? 'page' : undefined}
              className={`flex min-h-13 flex-none items-center border-b-3 pt-[3px] text-[15px] leading-5 whitespace-nowrap hover:text-wine focus-visible:-outline-offset-2 ${
                tab.active
                  ? 'border-wine font-semibold text-wine'
                  : 'border-transparent font-medium'
              }`}
            >
              {tab.label}
            </Link>
          ))}
        </nav>
      )}

      {/* Main Split Grid: Sidebar + Products */}
      <div className="pt-3 lg:grid lg:grid-cols-[248px_minmax(0,1fr)] lg:items-start lg:gap-x-10 lg:pt-6">
        <div className="hidden lg:block">
          <div className="flex min-h-13 items-center justify-between">
            <h2 className="type-h3">{msg('Filters')}</h2>
            <button
              type="button"
              onClick={handleResetFilters}
              className="btn btn-text px-0"
            >
              {msg('Reset')}
            </button>
          </div>
          {filters}
        </div>

        <section aria-label={msg('Product results')} className="min-w-0">
          <div className="flex min-h-13 flex-wrap items-center justify-between gap-x-6 gap-y-1 pb-3">
            <button
              type="button"
              aria-haspopup="dialog"
              onClick={() => sheet.current?.showModal()}
              className="btn btn-outline min-h-11 px-4.5 lg:hidden"
            >
              <SlidersHorizontal
                aria-hidden="true"
                className="size-4"
                strokeWidth={1.8}
              />
              {msg('Filters')}
              {filterCount > 0 && ' (' + filterCount + ')'}
            </button>
            <dialog
              ref={sheet}
              aria-label={msg('Product filters')}
              className="dialog-panel fixed inset-x-0 top-auto bottom-0 mx-auto max-h-[92dvh] w-full max-w-xl overscroll-contain motion-safe:transition-transform open:starting:translate-y-full"
              onClick={(e) => {
                if (
                  e.target === e.currentTarget ||
                  (e.target instanceof Element && e.target.closest('a'))
                )
                  sheet.current?.close();
              }}
            >
              <div className="sticky top-0 z-10 flex min-h-16 items-center justify-between bg-white pr-2.5 pl-5">
                <h2 className="type-h2">{msg('Filters')}</h2>
                <button
                  aria-label={msg('Close filters')}
                  type="button"
                  className="btn-icon"
                  onClick={() => sheet.current?.close()}
                >
                  <X
                    aria-hidden="true"
                    className="size-5.5"
                    strokeWidth={1.6}
                  />
                </button>
              </div>
              <div className="px-5">{filters}</div>
              <div className="sticky bottom-0 z-10 flex gap-3 border-t border-line bg-white px-5 pt-3 pb-5">
                <button
                  type="button"
                  className="btn btn-text"
                  onClick={handleResetFilters}
                >
                  {msg('Reset')}
                </button>
                <button
                  type="button"
                  className="btn btn-primary flex-1"
                  onClick={() => sheet.current?.close()}
                >
                  {isLoading || isError
                    ? msg('Show results')
                    : msg('Show {0} results', totalCount)}
                </button>
              </div>
            </dialog>

            {/* Active Filter Chips */}
            {filterCount > 0 && (
              <div className="flex min-w-0 flex-wrap items-center gap-x-5 max-lg:order-last max-lg:w-full lg:flex-1">
                {searchKeyword && (
                  <FilterChip
                    label={`${msg('Keyword:')} ${searchKeyword}`}
                    onRemove={handleClearSearchKeyword}
                  />
                )}
                {(minPrice !== null || maxPrice !== null) && (
                  <FilterChip
                    label={
                      minPrice === null
                        ? msg('Up to {0}', formatVND(maxPrice ?? 0))
                        : maxPrice === null
                          ? msg('From {0}', formatVND(minPrice))
                          : `${formatVND(minPrice)} – ${formatVND(maxPrice)}`
                    }
                    onRemove={() => handleApplyPriceRange(null, null)}
                  />
                )}
                {selectedAttributeIds.map((attrId) => (
                  <FilterChip
                    key={attrId}
                    label={attributeLabelMap.get(attrId) || msg('Attribute')}
                    onRemove={() => handleToggleAttribute(attrId)}
                  />
                ))}
                {inStockOnly && (
                  <FilterChip
                    label={msg('In stock')}
                    onRemove={() => handleToggleInStock(false)}
                  />
                )}
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="btn btn-text px-0 font-medium text-ink-soft"
                >
                  {msg('Clear all filters')}
                </button>
              </div>
            )}

            {/* Sort & Grid Density Controls */}
            <div className="ml-auto flex flex-none items-center gap-5">
              <div className="relative flex items-center gap-2 text-[15px] whitespace-nowrap">
                <label
                  htmlFor="catalog-sort"
                  className="text-ink-soft max-lg:sr-only"
                >
                  {msg('Sort by:')}
                </label>
                <select
                  id="catalog-sort"
                  value={sort}
                  onChange={(e) => handleSortChange(e.target.value)}
                  className="field-sizing-content h-11 cursor-pointer appearance-none bg-transparent pr-6 font-semibold"
                >
                  {SORT_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  aria-hidden="true"
                  className="pointer-events-none absolute right-0 size-4"
                  strokeWidth={1.8}
                />
              </div>

              <div className="-mr-2.5 hidden xl:flex">
                {([2, 3] as const).map((columns) => {
                  const GridIcon = columns === 2 ? Columns2 : Columns3;
                  const label =
                    columns === 2
                      ? msg('Two-column grid')
                      : msg('Three-column grid');
                  return (
                    <button
                      key={columns}
                      type="button"
                      onClick={() => setGridCols(columns)}
                      title={label}
                      aria-label={label}
                      aria-pressed={gridCols === columns}
                      className={`btn-icon ${gridCols === columns ? '' : 'text-field'}`}
                    >
                      <GridIcon
                        aria-hidden="true"
                        className="size-5.5"
                        strokeWidth={1.6}
                      />
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {isLoading ? (
            <div className={gridClass}>
              {Array.from({ length: 6 }).map((_, idx) => (
                <ProductCardSkeleton key={idx} />
              ))}
            </div>
          ) : isError ? (
            <div className="flex flex-col items-start gap-5 pt-2">
              <p role="alert" className="notice w-full text-danger">
                {error instanceof Error
                  ? error.message
                  : msg('Could not load products')}
              </p>
              <button
                type="button"
                onClick={() => refetch()}
                className="btn btn-outline"
              >
                {msg('Retry')}
              </button>
            </div>
          ) : displayedProducts.length === 0 ? (
            <div className="max-w-[520px] py-10 lg:py-14">
              <h2 className="type-h2">{msg('No matching products')}</h2>
              <p className="pt-3 pb-6 text-ink-soft">
                {msg('Remove filters or try another keyword.')}
              </p>
              <button
                type="button"
                onClick={handleResetFilters}
                className="btn btn-primary"
              >
                {msg('All products')}
              </button>
            </div>
          ) : (
            <>
              <div className={gridClass}>
                {displayedProducts.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>

              {/* Pagination (server-side when not filtering client-side by keyword) */}
              {!searchKeyword && productPage && productPage.totalPages > 1 && (
                <nav
                  aria-label={msg('Pages')}
                  className="mt-14 flex flex-wrap items-center justify-between gap-x-6 gap-y-4 border-t border-ink pt-6 lg:mt-18"
                >
                  <span className="text-ink-soft">
                    {msg('Page')} {productPage.page + 1} /{' '}
                    {productPage.totalPages} ({productPage.totalElements}{' '}
                    {msg('items)')}
                  </span>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      disabled={productPage.first}
                      onClick={() => handlePageChange(productPage.page - 1)}
                      className="btn btn-outline min-h-11 px-4"
                    >
                      <ChevronLeft aria-hidden="true" className="size-4" />
                      {msg('Previous')}
                    </button>
                    <button
                      type="button"
                      disabled={productPage.last}
                      onClick={() => handlePageChange(productPage.page + 1)}
                      className="btn btn-outline min-h-11 px-4"
                    >
                      {msg('Next')}
                      <ChevronRight aria-hidden="true" className="size-4" />
                    </button>
                  </div>
                </nav>
              )}
            </>
          )}
        </section>
      </div>
    </main>
  );
};
