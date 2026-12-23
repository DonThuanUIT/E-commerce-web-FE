import { attributeLabel } from '../../../shared/i18n/labels.ts';
import { msg } from '../../../shared/i18n/language.ts';
import React, { useMemo, useState, useRef, useEffect } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import {
  ChevronLeft,
  ChevronRight,
  LayoutGrid,
  Columns2,
  RefreshCw,
  SearchX,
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
import { ProductCard } from './ProductCard';

const SORT_OPTIONS = [
  { value: 'createdAt,desc', label: msg('Newest') },
  { value: 'price,asc', label: msg('Price: low to high') },
  { value: 'price,desc', label: msg('Price: high to low') },
  { value: 'soldCount,desc', label: msg('Best sellers') },
  { value: 'avgRating,desc', label: msg('Top rated') },
];

const DEFAULT_PAGE_SIZE = 12;

/**
 * Product Catalog & Filtered Browsing view matching Stitch [UI-03] (US-06, US-07).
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
      onResetFilters={handleResetFilters}
    />
  );

  const pageTitle = categoryDetail
    ? categoryDetail.name
    : searchKeyword
      ? msg('Search results: "{0}"', searchKeyword)
      : msg('Atelier collection');

  const totalCount = searchKeyword
    ? displayedProducts.length
    : (productPage?.totalElements ?? 0);

  return (
    <main className="mx-auto max-w-[1440px] px-4 py-5 sm:px-6 lg:px-10">
      {/* Breadcrumb & Count */}
      <div className="mb-4 flex flex-col gap-4 border-b border-[#eaeaea] pb-6 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <nav className="mb-2 flex items-center gap-2 text-xs text-[#71717a]">
            <Link to="/" className="hover:text-black">
              {msg('Home')}
            </Link>
            <span>/</span>
            <Link to="/products" className="hover:text-black">
              {msg('Product')}
            </Link>
            {categoryDetail && (
              <>
                <span>/</span>
                <span className="font-semibold text-black">
                  {categoryDetail.name}
                </span>
              </>
            )}
          </nav>

          <p className="text-[11px] font-semibold tracking-[0.08em] text-[#71717a] uppercase">
            ATELIER
          </p>
          <h1 className="mt-1 text-2xl font-medium tracking-tight text-black sm:text-3xl">
            {pageTitle}
          </h1>
          <p className="mt-1.5 text-xs text-[#71717a]">
            {totalCount} {msg('products')}
          </p>
        </div>

        {/* Sort & Grid Density Controls */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            aria-haspopup="dialog"
            onClick={() => sheet.current?.showModal()}
            className="flex h-11 items-center gap-2 rounded-md border border-neutral-300 px-3 text-sm lg:hidden"
          >
            <SlidersHorizontal size={16} /> {msg('Filters')}
            {filterCount > 0 && ' (' + filterCount + ')'}
          </button>
          <dialog
            ref={sheet}
            aria-label={msg('Product filters')}
            className="fixed inset-x-0 top-auto bottom-0 mx-auto max-h-[88dvh] w-full max-w-xl overscroll-contain [&_aside]:border-0 [&_aside]:pt-0 rounded-t-2xl backdrop:bg-black/50 open:starting:translate-y-full motion-safe:transition-transform"
            onClick={(e) => {
              if (
                e.target === e.currentTarget ||
                (e.target instanceof Element && e.target.closest('a'))
              )
                sheet.current?.close();
            }}
          >
            <div className="sticky top-0 z-10 flex items-center justify-between bg-white px-5 py-1">
              <strong>{msg('Choose filters')}</strong>
              <button
                aria-label={msg('Close filters')}
                type="button"
                className="grid size-11 place-items-center"
                onClick={() => sheet.current?.close()}
              >
                <X size={20} />
              </button>
            </div>
            {filters}
            <div className="sticky bottom-0 bg-white p-3">
              <button
                type="button"
                className="h-11 w-full rounded-md bg-black text-sm text-white"
                onClick={() => sheet.current?.close()}
              >
                {msg('Show results')}
              </button>
            </div>
          </dialog>
          <div className="flex min-w-0 flex-1 items-center gap-2 lg:flex-none">
            <label
              htmlFor="catalog-sort"
              className="max-lg:sr-only text-[11px] font-semibold tracking-wider text-[#71717a] uppercase"
            >
              {msg('Sort by:')}
            </label>
            <select
              id="catalog-sort"
              value={sort}
              onChange={(e) => handleSortChange(e.target.value)}
              className="h-11 min-w-0 w-full rounded-md border border-[#eaeaea] bg-white px-3 text-xs font-medium text-[#333333] focus:border-black focus:outline-none"
            >
              {SORT_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div className="hidden items-center rounded-md border border-[#eaeaea] bg-white p-0.5 lg:flex">
            <button
              type="button"
              onClick={() => setGridCols(2)}
              title={msg('Two columns')}
              className={`cursor-pointer rounded p-1.5 transition ${
                gridCols === 2
                  ? 'bg-black text-white'
                  : 'text-[#71717a] hover:text-black'
              }`}
            >
              <Columns2 className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setGridCols(3)}
              title={msg('Three columns')}
              className={`cursor-pointer rounded p-1.5 transition ${
                gridCols === 3
                  ? 'bg-black text-white'
                  : 'text-[#71717a] hover:text-black'
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Active Filter Chips */}
      {filterCount > 0 && (
        <div className="mb-6 flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-semibold tracking-wider text-[#71717a] uppercase">
            {msg('Filters:')}
          </span>
          {searchKeyword && (
            <button
              type="button"
              onClick={handleClearSearchKeyword}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-[#eaeaea] bg-white px-2.5 py-1 text-xs text-[#333333] hover:border-black"
            >
              <span>
                {msg('Keyword:')} {searchKeyword}
              </span>
              <X className="h-3 w-3" />
            </button>
          )}
          {(minPrice !== null || maxPrice !== null) && (
            <button
              type="button"
              onClick={() => handleApplyPriceRange(null, null)}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-[#eaeaea] bg-white px-2.5 py-1 text-xs text-[#333333] hover:border-black"
            >
              <span>
                {minPrice === null
                  ? msg('Up to {0}', formatVND(maxPrice ?? 0))
                  : maxPrice === null
                    ? msg('From {0}', formatVND(minPrice))
                    : `${formatVND(minPrice)} – ${formatVND(maxPrice)}`}
              </span>
              <X className="h-3 w-3" />
            </button>
          )}
          {selectedAttributeIds.map((attrId) => (
            <button
              key={attrId}
              type="button"
              onClick={() => handleToggleAttribute(attrId)}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-[#eaeaea] bg-white px-2.5 py-1 text-xs text-[#333333] hover:border-black"
            >
              <span>{attributeLabelMap.get(attrId) || msg('Attribute')}</span>
              <X className="h-3 w-3" />
            </button>
          ))}
          {inStockOnly && (
            <button
              type="button"
              onClick={() => handleToggleInStock(false)}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-[#eaeaea] bg-white px-2.5 py-1 text-xs text-[#333333] hover:border-black"
            >
              <span>{msg('In stock')}</span>
              <X className="h-3 w-3" />
            </button>
          )}
          <button
            type="button"
            onClick={handleResetFilters}
            className="ml-2 cursor-pointer text-xs font-semibold text-black underline underline-offset-4"
          >
            {msg('Clear all filters')}
          </button>
        </div>
      )}

      {/* Main Split Grid: Sidebar + Products */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="hidden lg:col-span-3 lg:block">{filters}</div>

        <div className="lg:col-span-9">
          {isLoading ? (
            <div
              className={`grid grid-cols-2 gap-4 sm:gap-6 ${
                gridCols === 2 ? 'lg:grid-cols-2' : 'lg:grid-cols-3'
              }`}
            >
              {Array.from({ length: 6 }).map((_, idx) => (
                <div
                  key={idx}
                  className="animate-pulse border border-[#eaeaea] bg-white p-3"
                >
                  <div className="aspect-3/4 bg-[#eeeeee]" />
                  <div className="mt-3 h-4 w-3/4 bg-[#eeeeee]" />
                  <div className="mt-2 h-4 w-1/3 bg-[#eeeeee]" />
                </div>
              ))}
            </div>
          ) : isError ? (
            <div className="rounded-md border border-rose-200 bg-rose-50 p-8 text-center">
              <p className="text-sm font-medium text-rose-800">
                {error instanceof Error
                  ? error.message
                  : msg('Could not load products')}
              </p>
              <button
                type="button"
                onClick={() => refetch()}
                className="mt-4 inline-flex cursor-pointer items-center gap-2 rounded-md border border-rose-300 bg-white px-4 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-50"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                <span>{msg('Retry')}</span>
              </button>
            </div>
          ) : displayedProducts.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-md border border-dashed border-[#cfc4c5] bg-white px-6 py-16 text-center">
              <SearchX className="h-10 w-10 text-[#71717a]" />
              <h2 className="mt-4 text-base font-semibold text-black">
                {msg('No matching products')}
              </h2>
              <p className="mt-1.5 max-w-md text-xs leading-relaxed text-[#71717a]">
                {msg('Remove filters or try another keyword.')}
              </p>
              <button
                type="button"
                onClick={handleResetFilters}
                className="mt-5 cursor-pointer rounded-md bg-black px-5 py-2.5 text-xs font-medium tracking-wider text-white uppercase hover:bg-[#1f1f1f]"
              >
                {msg('All products')}
              </button>
            </div>
          ) : (
            <>
              <div
                className={`grid grid-cols-2 gap-4 sm:gap-6 ${
                  gridCols === 2 ? 'lg:grid-cols-2' : 'lg:grid-cols-3'
                }`}
              >
                {displayedProducts.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>

              {/* Pagination (server-side when not filtering client-side by keyword) */}
              {!searchKeyword && productPage && productPage.totalPages > 1 && (
                <div className="mt-10 flex items-center justify-between border-t border-[#eaeaea] pt-6 text-xs">
                  <span className="text-[#71717a]">
                    {msg('Page')} {productPage.page + 1} /{' '}
                    {productPage.totalPages} ({productPage.totalElements}{' '}
                    {msg('items)')}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={productPage.first}
                      onClick={() => handlePageChange(productPage.page - 1)}
                      className="inline-flex h-9 cursor-pointer items-center gap-1 rounded-md border border-[#eaeaea] bg-white px-3 font-medium text-[#333333] hover:border-black disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <ChevronLeft className="h-3.5 w-3.5" />
                      <span>{msg('Previous')}</span>
                    </button>
                    <button
                      type="button"
                      disabled={productPage.last}
                      onClick={() => handlePageChange(productPage.page + 1)}
                      className="inline-flex h-9 cursor-pointer items-center gap-1 rounded-md border border-[#eaeaea] bg-white px-3 font-medium text-[#333333] hover:border-black disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <span>{msg('Next')}</span>
                      <ChevronRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </main>
  );
};
