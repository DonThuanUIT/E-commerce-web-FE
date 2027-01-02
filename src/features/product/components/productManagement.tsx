import { useMemo, useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Plus, RotateCcw, Search } from 'lucide-react';
import { localizeApiError } from '../../../shared/api/localizeApiError.ts';
import { msg } from '../../../shared/i18n/language.ts';
import { Can } from '../../staffAuth/components/can';
import { useAdminProducts, useCategoryTree } from '../hooks/useProductAdmin';
import { productAdminPaths } from '../productAdminPaths';
import type { CategoryTreeResponse } from '../types/category';
import type {
  ProductAdminQueryParams,
  ProductAdminSummary,
} from '../types/productAdmin';
import { ProductEditDialog } from './productEditDialog';
import { ProductTable } from './productTable';

const PAGE_SIZE = 20;

const STATUS_TABS: ReadonlyArray<{
  value: '' | '1' | '2' | '3' | '4';
  label: string;
}> = [
  { value: '', label: msg('All') },
  { value: '1', label: msg('Active') },
  { value: '2', label: msg('Draft') },
  { value: '3', label: msg('Archived') },
  { value: '4', label: msg('Out of stock') },
];

const SORT_OPTIONS: ReadonlyArray<{ value: string; label: string }> = [
  { value: 'createdAt,desc', label: msg('Newest first') },
  { value: 'createdAt,asc', label: msg('Oldest first') },
  { value: 'basePrice,asc', label: msg('Price: low to high') },
  { value: 'basePrice,desc', label: msg('Price: high to low') },
  { value: 'name,asc', label: msg('Name A–Z') },
];

function flattenCategories(
  nodes: CategoryTreeResponse[],
  depth = 0,
): Array<{ id: string; label: string }> {
  const result: Array<{ id: string; label: string }> = [];
  for (const node of nodes) {
    const prefix = depth > 0 ? `${'— '.repeat(depth)}` : '';
    result.push({ id: node.id, label: `${prefix}${node.name}` });
    if (node.children?.length) {
      result.push(...flattenCategories(node.children, depth + 1));
    }
  }
  return result;
}

function toIsoBoundary(dateStr: string, endOfDay: boolean): string | undefined {
  if (!dateStr) return undefined;
  const suffix = endOfDay ? 'T23:59:59.999' : 'T00:00:00.000';
  const dt = new Date(`${dateStr}${suffix}`);
  if (Number.isNaN(dt.getTime())) return undefined;
  return dt.toISOString();
}

/**
 * Staff product management page with status tabs, category/date/sort filters,
 * clean thumbnail rows, and a unified detail/edit dialog on row click.
 */
export function ProductManagement() {
  const [searchParams, setSearchParams] = useSearchParams();
  const keyword = searchParams.get('keyword') ?? '';
  const categoryId = searchParams.get('categoryId') ?? '';
  const statusRaw = searchParams.get('status') ?? '';
  const createdFromDate = searchParams.get('from') ?? '';
  const createdToDate = searchParams.get('to') ?? '';
  const sort = searchParams.get('sort') ?? 'createdAt,desc';
  const requestedPage = Number(searchParams.get('page') ?? 0);
  const page =
    Number.isSafeInteger(requestedPage) && requestedPage > 0
      ? requestedPage
      : 0;

  const statusNum =
    statusRaw === '1' ||
    statusRaw === '2' ||
    statusRaw === '3' ||
    statusRaw === '4'
      ? (Number(statusRaw) as 1 | 2 | 3 | 4)
      : undefined;

  const queryParams: ProductAdminQueryParams = {
    keyword: keyword || undefined,
    categoryId: categoryId || undefined,
    status: statusNum,
    createdFrom: toIsoBoundary(createdFromDate, false),
    createdTo: toIsoBoundary(createdToDate, true),
    sort: sort || undefined,
    page,
    size: PAGE_SIZE,
  };

  const products = useAdminProducts(queryParams);
  const categoryQuery = useCategoryTree(true);
  const categories = useMemo(
    () => flattenCategories(categoryQuery.data ?? []),
    [categoryQuery.data],
  );

  const [selectedProduct, setSelectedProduct] =
    useState<ProductAdminSummary | null>(null);
  const [notice, setNotice] = useState('');
  const data = products.data;

  const hasActiveFilters = Boolean(
    keyword ||
    categoryId ||
    statusRaw ||
    createdFromDate ||
    createdToDate ||
    sort !== 'createdAt,desc',
  );

  function updateParams(patch: Record<string, string | undefined>) {
    setNotice('');
    const next = new URLSearchParams(searchParams);
    for (const [k, v] of Object.entries(patch)) {
      if (v) {
        next.set(k, v);
      } else {
        next.delete(k);
      }
    }
    if (!('page' in patch)) {
      next.delete('page');
    }
    setSearchParams(next);
  }

  function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = new FormData(event.currentTarget).get('keyword');
    const next = typeof value === 'string' ? value.trim() : '';
    updateParams({ keyword: next || undefined });
  }

  function clearFilters() {
    setNotice('');
    setSearchParams({});
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6 p-4 sm:p-8">
      <div className="flex flex-col justify-between gap-space-md pb-space-md lg:flex-row lg:items-end">
        <div className="min-w-0">
          <p className="mb-1 font-label-sm uppercase tracking-widest text-secondary">
            {msg('ATELIER // CATALOG MANAGEMENT')}
          </p>
          <h1 className="font-headline-lg uppercase tracking-tight text-on-surface">
            {msg('Catalog & Products')}
          </h1>
          <p className="mt-1 max-w-2xl font-body-sm text-secondary">
            {msg('Click any product row to inspect details, edit or manage.')}
          </p>
        </div>

        <Can perform="product:write">
          <Link
            to={productAdminPaths.create}
            className="inline-flex min-h-11 shrink-0 cursor-pointer items-center justify-center gap-2 self-start rounded-lg bg-primary px-space-lg py-3 font-label-md uppercase tracking-wider text-on-primary shadow-sm transition-colors hover:bg-neutral-800 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"
          >
            <Plus aria-hidden="true" className="h-4 w-4" />
            {msg('Create product')}
          </Link>
        </Can>
      </div>

      {notice && (
        <p
          role="status"
          className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 font-body text-sm text-emerald-800"
        >
          {notice}
        </p>
      )}

      {/* Filter & Search Toolbar */}
      <div className="space-y-3 rounded-xl border border-[#e5e7eb] bg-white p-4 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div
            role="tablist"
            aria-label={msg('Filter by product status')}
            className="flex flex-wrap gap-1.5"
          >
            {STATUS_TABS.map((tab) => {
              const active = statusRaw === tab.value;
              return (
                <button
                  key={tab.value || 'all'}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() =>
                    updateParams({ status: tab.value || undefined })
                  }
                  className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                    active
                      ? 'bg-primary text-on-primary'
                      : 'bg-surface-container-low text-secondary hover:bg-surface-container hover:text-on-surface'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-outline-variant px-3 py-1.5 text-xs font-medium text-secondary hover:bg-surface-container hover:text-on-surface"
            >
              <RotateCcw aria-hidden="true" className="h-3.5 w-3.5" />
              {msg('Reset filters')}
            </button>
          )}
        </div>

        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_auto_auto_minmax(0,0.85fr)]">
          <form onSubmit={handleSearch} className="flex gap-1.5">
            <input
              key={keyword}
              type="search"
              name="keyword"
              defaultValue={keyword}
              aria-label={msg('Search products')}
              placeholder={msg('Name, slug or SKU')}
              className="h-10 min-w-0 flex-1 rounded-lg border border-outline-variant bg-white px-3 text-sm text-on-surface focus:border-primary focus:outline-none"
            />
            <button
              type="submit"
              aria-label={msg('Search')}
              className="inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-outline-variant bg-white text-on-surface hover:bg-surface-container"
            >
              <Search aria-hidden="true" className="h-4 w-4" />
            </button>
          </form>

          <select
            aria-label={msg('Filter by category')}
            value={categoryId}
            onChange={(e) =>
              updateParams({ categoryId: e.target.value || undefined })
            }
            className="h-10 rounded-lg border border-outline-variant bg-white px-3 text-sm text-on-surface focus:border-primary focus:outline-none"
          >
            <option value="">{msg('All categories')}</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.label}
              </option>
            ))}
          </select>

          <div className="flex items-center gap-1.5">
            <label
              htmlFor="admin-product-from"
              className="text-xs whitespace-nowrap text-secondary"
            >
              {msg('From')}
            </label>
            <input
              id="admin-product-from"
              type="date"
              value={createdFromDate}
              onChange={(e) =>
                updateParams({ from: e.target.value || undefined })
              }
              className="h-10 rounded-lg border border-outline-variant bg-white px-2.5 text-sm text-on-surface focus:border-primary focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-1.5">
            <label
              htmlFor="admin-product-to"
              className="text-xs whitespace-nowrap text-secondary"
            >
              {msg('To')}
            </label>
            <input
              id="admin-product-to"
              type="date"
              value={createdToDate}
              onChange={(e) =>
                updateParams({ to: e.target.value || undefined })
              }
              className="h-10 rounded-lg border border-outline-variant bg-white px-2.5 text-sm text-on-surface focus:border-primary focus:outline-none"
            />
          </div>

          <select
            aria-label={msg('Sort products')}
            value={sort}
            onChange={(e) => updateParams({ sort: e.target.value })}
            className="h-10 rounded-lg border border-outline-variant bg-white px-3 text-sm text-on-surface focus:border-primary focus:outline-none"
          >
            {SORT_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Product List Card */}
      <section
        aria-label={msg('Product list')}
        className="overflow-hidden rounded-xl border border-[#e5e7eb] bg-white shadow-sm"
      >
        <div className="flex items-center justify-between border-b border-[#e5e7eb] px-4 py-3.5 sm:px-6">
          <h2 className="font-label-md uppercase tracking-wider text-on-surface">
            {data
              ? msg('Products ({0})', data.totalElements)
              : msg('Product list')}
          </h2>
          {products.isFetching && !products.isPending && (
            <span className="text-xs text-secondary">{msg('Updating…')}</span>
          )}
        </div>

        {products.isPending ? (
          <div className="p-8 text-center text-sm text-secondary">
            {msg('Loading products…')}
          </div>
        ) : products.isError ? (
          <div role="alert" className="space-y-3 p-8 text-center text-sm">
            <p className="text-error">
              {localizeApiError(products.error, msg('Failed to load products'))}
            </p>
            <button
              type="button"
              onClick={() => void products.refetch()}
              className="cursor-pointer rounded-lg border border-outline-variant px-4 py-2 text-xs font-medium hover:bg-surface-container"
            >
              {msg('Retry')}
            </button>
          </div>
        ) : !data || data.items.length === 0 ? (
          <div className="p-10 text-center text-sm text-secondary">
            {msg('No products match these filters.')}
          </div>
        ) : (
          <>
            <ProductTable
              products={data.items}
              onSelect={(product) => {
                setNotice('');
                setSelectedProduct(product);
              }}
            />

            {data.totalPages > 1 && (
              <div className="flex items-center justify-between border-t border-[#e5e7eb] px-4 py-3 text-xs text-secondary sm:px-6">
                <span>
                  {msg('Page {0} of {1}', data.page + 1, data.totalPages)}
                </span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={data.first}
                    onClick={() =>
                      updateParams({
                        page: page - 1 > 0 ? String(page - 1) : undefined,
                      })
                    }
                    className="cursor-pointer rounded-md border border-outline-variant px-3 py-1.5 font-medium text-on-surface hover:bg-surface-container disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    {msg('Previous')}
                  </button>
                  <button
                    type="button"
                    disabled={data.last}
                    onClick={() => updateParams({ page: String(page + 1) })}
                    className="cursor-pointer rounded-md border border-outline-variant px-3 py-1.5 font-medium text-on-surface hover:bg-surface-container disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    {msg('Next')}
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </section>

      {selectedProduct && (
        <ProductEditDialog
          product={selectedProduct}
          onClose={() => setSelectedProduct(null)}
          onSaved={(updated) => {
            setSelectedProduct(null);
            setNotice(msg('Updated {0}.', updated.name));
          }}
          onDeleted={(name) => {
            setSelectedProduct(null);
            setNotice(msg('Deleted {0}.', name));
          }}
        />
      )}
    </div>
  );
}
