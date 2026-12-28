import { categoryLabel, attributeLabel } from '../../../shared/i18n/labels.ts';
import { msg } from '../../../shared/i18n/language.ts';
import React, { useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { ArrowDownWideNarrow, SlidersHorizontal } from 'lucide-react';
import { Dialog } from '../../../shared/components/Dialog';
import { SelectMenu } from '../../../shared/components/SelectMenu';
import { ApiRequestError } from '../../../shared/api/apiRequestError.ts';
import { localizeApiError } from '../../../shared/api/localizeApiError.ts';
import { prefersReducedMotion } from '../../../shared/utils/motion.ts';
import { formatVND } from '../../../shared/utils/formatters';
import { listHomeCategories } from '../utils/homeCategories';
import {
  useCatalogProducts,
  useCategoryDetail,
  useCategoryFilters,
  useCategoryTree,
} from '../hooks/useCatalog';
import { MAX_KEYWORD_LENGTH } from '../utils/catalogQuery';
import { catalogTitle } from '../utils/catalogTitle.ts';
import type {
  CatalogQueryParams,
  CategoryTreeNode,
} from '../types/catalogType';
import { CatalogFilterSidebar } from './CatalogFilterSidebar';
import { CategoryStrip, type CategoryStripTile } from './categoryStrip';
import { FilterChip } from './filterChip';
import { ProductCard } from './ProductCard';
import { ProductGridSkeleton } from './productGridSkeleton';

const SORT_OPTIONS = [
  { value: 'createdAt,desc', label: msg('Newest') },
  { value: 'price,asc', label: msg('Price: low to high') },
  { value: 'price,desc', label: msg('Price: high to low') },
  { value: 'soldCount,desc', label: msg('Best sellers') },
  { value: 'avgRating,desc', label: msg('Top rated') },
];

const DEFAULT_PAGE_SIZE = 12;

/** Categories from the top of the tree down to `slug`, or an empty list. */
function findCategoryPath(
  nodes: CategoryTreeNode[],
  slug: string | undefined,
): CategoryTreeNode[] {
  if (!slug) return [];
  for (const node of nodes) {
    if (node.slug === slug) return [node];
    const rest = findCategoryPath(node.children, slug);
    if (rest.length > 0) return [node, ...rest];
  }
  return [];
}

const categoryUrl = (slug: string) => `/categories/${slug}`;

/** All products or one category, with search, filters, sorting and pages (US-06, US-07). */
export const ProductCatalog: React.FC = () => {
  const { slug: categorySlug } = useParams<{ slug?: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const [filtersOpen, setFiltersOpen] = useState(false);

  const searchKeyword =
    searchParams.get('q')?.trim().slice(0, MAX_KEYWORD_LENGTH) || '';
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
      page: currentPage,
      size: DEFAULT_PAGE_SIZE,
      sort,
      minPrice:
        minPrice !== null && !Number.isNaN(minPrice) ? minPrice : undefined,
      maxPrice:
        maxPrice !== null && !Number.isNaN(maxPrice) ? maxPrice : undefined,
      attributeValueIds:
        selectedAttributeIds.length > 0 ? selectedAttributeIds : undefined,
      inStock: inStockOnly,
      keyword: searchKeyword || undefined,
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

  const { data: categories = [], isLoading: categoriesLoading } =
    useCategoryTree();
  const { data: categoryDetail, error: categoryError } =
    useCategoryDetail(categorySlug);
  const categoryMissing =
    categoryError instanceof ApiRequestError && categoryError.status === 404;
  const { data: filterOptions } = useCategoryFilters(categorySlug);
  const {
    data: productPage,
    isLoading,
    isPlaceholderData,
    // A failed refresh keeps the products that are already loaded.
    isLoadingError: isError,
    error,
    refetch,
  } = useCatalogProducts(categorySlug, queryParams);

  const displayedProducts = productPage?.items ?? [];

  const attributeMap = useMemo(() => {
    const map = new Map<string, { label: string; colorHex: string | null }>();
    for (const attr of filterOptions?.attributes ?? []) {
      for (const val of attr.values) {
        map.set(val.id, {
          label: `${attributeLabel(attr.name)}: ${attributeLabel(val.value)}`,
          colorHex: val.colorHex,
        });
      }
    }
    return map;
  }, [filterOptions]);

  const updateParams = (mutate: (next: URLSearchParams) => void) => {
    const next = new URLSearchParams(searchParams);
    mutate(next);
    setSearchParams(next, { preventScrollReset: true });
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
    setSearchParams(new URLSearchParams(), { preventScrollReset: true });
  };

  const handlePageChange = (targetPage: number) => {
    updateParams((next) => {
      if (targetPage <= 0) next.delete('page');
      else next.set('page', String(targetPage));
    });
    window.scrollTo({
      top: 0,
      behavior: prefersReducedMotion() ? 'auto' : 'smooth',
    });
  };

  const filterCount =
    Number(minPrice !== null || maxPrice !== null) +
    Number(inStockOnly) +
    selectedAttributeIds.length;

  const priceLabel =
    minPrice === null && maxPrice === null
      ? null
      : minPrice === null
        ? msg('Up to {0}', formatVND(maxPrice ?? 0))
        : maxPrice === null
          ? msg('From {0}', formatVND(minPrice))
          : `${formatVND(minPrice)} – ${formatVND(maxPrice)}`;

  const pageTitle = catalogTitle({
    categorySlug,
    categoryName: categoryDetail?.name,
    categoryMissing,
    keyword: searchKeyword,
  });

  const totalCount = productPage?.totalElements ?? 0;

  const categoryPath = findCategoryPath(categories, categorySlug);
  // A top category lists its children; anything deeper lists its siblings.
  const group =
    categoryPath.length > 1 ? categoryPath.at(-2) : categoryPath.at(0);
  const tiles: CategoryStripTile[] =
    categories.length === 0
      ? []
      : [
          {
            to: group ? categoryUrl(group.slug) : '/products',
            label: msg('All'),
            current: group ? group.slug === categorySlug : !categorySlug,
          },
          ...(group?.children ?? listHomeCategories(categories)).map(
            (category) => ({
              to: categoryUrl(category.slug),
              label: categoryLabel(category.name),
              imageUrl: category.imageUrl,
              current: category.slug === categorySlug,
            }),
          ),
        ];
  const crumbs =
    categoryPath.length > 0
      ? categoryPath
      : categoryDetail
        ? [categoryDetail]
        : [];

  // Sorting and filters have nothing to act on, but the other categories stay in reach.
  if (categoryMissing) {
    return (
      <main className="shop-wrap shop-page">
        <CategoryStrip
          title={pageTitle}
          tiles={tiles}
          isLoading={categoriesLoading}
        />
        <p className="max-w-160 pt-8 text-pretty">
          {msg(
            'This category does not exist or is no longer shown. Choose another one or see all products.',
          )}
        </p>
        <Link to="/products" className="shop-btn mt-6">
          {msg('All products')}
        </Link>
      </main>
    );
  }

  return (
    <main className="pb-14 sm:pb-18 desk:pb-22">
      <div className="shop-wrap">
        <nav
          aria-label={msg('Breadcrumb')}
          className="shop-sub flex flex-wrap items-center gap-x-2.5 pt-1 sm:pt-3"
        >
          <Link to="/" className={CRUMB}>
            {msg('Home')}
          </Link>
          <span aria-hidden="true">/</span>
          <Link to="/products" className={CRUMB}>
            {msg('Product')}
          </Link>
          {crumbs.map((category, index) => (
            <React.Fragment key={category.slug}>
              <span aria-hidden="true">/</span>
              {index === crumbs.length - 1 ? (
                <span aria-current="page" className="text-ink">
                  {categoryLabel(category.name)}
                </span>
              ) : (
                <Link to={categoryUrl(category.slug)} className={CRUMB}>
                  {categoryLabel(category.name)}
                </Link>
              )}
            </React.Fragment>
          ))}
        </nav>
        <CategoryStrip
          title={pageTitle}
          tiles={tiles}
          isLoading={categoriesLoading}
        />
      </div>

      <section aria-label={msg('Product results')} className="mt-7 desk:mt-9">
        <div className="sticky top-14 z-10 border-b border-line bg-white desk:top-18">
          <div className="shop-wrap flex min-h-14 items-center justify-between gap-3">
            <p role="status">
              {isLoading ? (
                msg('Loading products…')
              ) : isError ? null : (
                <>
                  <span className="max-sm:hidden">{msg('Results:')} </span>
                  {msg('{0} items', totalCount)}
                </>
              )}
            </p>
            <div className="flex flex-none gap-3.5 sm:gap-5">
              <SelectMenu
                id="catalog-sort"
                label={msg('Sort by')}
                options={SORT_OPTIONS}
                value={sort}
                onChange={handleSortChange}
                compact
                className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 whitespace-nowrap underline-offset-4 hover:underline sm:gap-2"
              >
                <ArrowDownWideNarrow
                  className="size-[22px]"
                  strokeWidth={1.6}
                  aria-hidden
                />
                <span>
                  {msg('Sort by')}
                  <span className="max-sm:sr-only">
                    : {SORT_OPTIONS.find((opt) => opt.value === sort)?.label}
                  </span>
                </span>
              </SelectMenu>
              <button
                type="button"
                aria-haspopup="dialog"
                onClick={() => setFiltersOpen(true)}
                className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 whitespace-nowrap underline-offset-4 hover:underline sm:gap-2"
              >
                <SlidersHorizontal
                  className="size-[22px]"
                  strokeWidth={1.6}
                  aria-hidden
                />
                {msg('Filters')}
                {filterCount > 0 && ` (${filterCount})`}
              </button>
            </div>
          </div>
        </div>

        <div className="shop-wrap">
          {(filterCount > 0 || searchKeyword) && (
            <div className="flex flex-wrap items-center gap-2 pt-4 max-sm:pb-4">
              {searchKeyword && (
                <FilterChip
                  label={`${msg('Keyword:')} ${searchKeyword}`}
                  onRemove={handleClearSearchKeyword}
                />
              )}
              {priceLabel && (
                <FilterChip
                  label={priceLabel}
                  onRemove={() => handleApplyPriceRange(null, null)}
                />
              )}
              {selectedAttributeIds.map((attrId) => (
                <FilterChip
                  key={attrId}
                  label={
                    attributeMap.get(attrId)?.label ?? msg('Selected filter')
                  }
                  colorHex={attributeMap.get(attrId)?.colorHex}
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
                className="shop-link px-2"
              >
                {msg('Clear all filters')}
              </button>
            </div>
          )}

          {isLoading ? (
            <ProductGridSkeleton count={8} className="sm:pt-4" />
          ) : isError ? (
            <div role="alert" className="pt-10">
              <h2 className="text-[22px] leading-[30px]">
                {localizeApiError(error, msg('Could not load products'))}
              </h2>
              <button
                type="button"
                onClick={() => refetch()}
                className="shop-btn mt-6"
              >
                {msg('Retry')}
              </button>
            </div>
          ) : displayedProducts.length === 0 ? (
            <div className="pt-10">
              <h2 className="text-[22px] leading-[30px]">
                {msg('No matching products')}
              </h2>
              <p className="pt-2 text-ink-soft">
                {msg('Remove filters or try another keyword.')}
              </p>
              <button
                type="button"
                onClick={handleResetFilters}
                className="shop-btn mt-6"
              >
                {msg('All products')}
              </button>
            </div>
          ) : (
            <>
              <div
                aria-busy={isPlaceholderData}
                className={`shop-grid transition-opacity duration-200 sm:pt-4 ${
                  isPlaceholderData ? 'opacity-40' : ''
                }`}
              >
                {displayedProducts.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>

              {productPage && productPage.totalPages > 1 && (
                <nav
                  aria-label={msg('Pagination')}
                  className="flex items-center justify-between gap-2 pt-12 sm:justify-center sm:gap-6 sm:pt-16"
                >
                  <button
                    type="button"
                    disabled={productPage.first}
                    onClick={() => handlePageChange(productPage.page - 1)}
                    className="shop-btn shop-btn-outline max-sm:px-6"
                  >
                    {msg('Previous')}
                  </button>
                  <span className="text-center">
                    {msg('Page')} {productPage.page + 1} /{' '}
                    {productPage.totalPages} ({productPage.totalElements}{' '}
                    {msg('items)')}
                  </span>
                  <button
                    type="button"
                    disabled={productPage.last}
                    onClick={() => handlePageChange(productPage.page + 1)}
                    className="shop-btn shop-btn-outline max-sm:px-6"
                  >
                    {msg('Next')}
                  </button>
                </nav>
              )}
            </>
          )}
        </div>
      </section>

      {filtersOpen && (
        <Dialog
          title={msg('Filters')}
          variant="drawer"
          onClose={() => setFiltersOpen(false)}
          footer={
            <div className="flex gap-3">
              <button
                type="button"
                onClick={handleResetFilters}
                className="shop-btn shop-btn-outline"
              >
                {msg('Reset')}
              </button>
              <button
                type="button"
                onClick={() => setFiltersOpen(false)}
                className="shop-btn flex-1"
              >
                {totalCount > 0
                  ? msg('Show {0} results', totalCount)
                  : msg('Show results')}
              </button>
            </div>
          }
        >
          <CatalogFilterSidebar
            categories={categories}
            activeCategorySlug={categorySlug}
            openCategorySlug={categoryPath[0]?.slug}
            filterOptions={filterOptions}
            selectedAttributeIds={selectedAttributeIds}
            minPrice={minPrice}
            maxPrice={maxPrice}
            priceLabel={priceLabel}
            inStockOnly={inStockOnly}
            onToggleAttribute={handleToggleAttribute}
            onApplyPriceRange={handleApplyPriceRange}
            onToggleInStock={handleToggleInStock}
            onNavigate={() => setFiltersOpen(false)}
          />
        </Dialog>
      )}
    </main>
  );
};

const CRUMB =
  'inline-flex min-h-11 min-w-11 items-center justify-center underline-offset-4 hover:text-ink hover:underline';
