import { localizeApiError } from '../../../shared/api/localizeApiError.ts';
import { msg } from '../../../shared/i18n/language.ts';
import { useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Plus, Search } from 'lucide-react';
import { Can } from '../../staffAuth/components/can';
import {
  useAdminProducts,
  useDeleteAdminProduct,
  useUpdateProductStatus,
} from '../hooks/useProductAdmin';
import { productAdminPaths } from '../productAdminPaths';
import type { ProductAdminSummary } from '../types/productAdmin';
import { ProductEditDialog } from './productEditDialog';
import { ProductSizeChartDialog } from './productSizeChartDialog';
import { ProductTable } from './productTable';

const PAGE_SIZE = 20;

/**
 * Lists products of every status for staff, who can search them and change the
 * size chart of each one. Search and page live in the URL; staff holding
 * product:write also get a link to the standalone creation page.
 * @returns {React.JSX.Element} Catalog heading, search, product table and dialog.
 */
export function ProductManagement() {
  const [searchParams, setSearchParams] = useSearchParams();
  const keyword = searchParams.get('keyword') ?? '';
  const requestedPage = Number(searchParams.get('page') ?? 0);
  const page =
    Number.isSafeInteger(requestedPage) && requestedPage > 0
      ? requestedPage
      : 0;
  const products = useAdminProducts({
    keyword: keyword || undefined,
    page,
    size: PAGE_SIZE,
  });
  const [editing, setEditing] = useState<ProductAdminSummary | null>(null);
  const [editingProduct, setEditingProduct] =
    useState<ProductAdminSummary | null>(null);
  const [deletingProduct, setDeletingProduct] =
    useState<ProductAdminSummary | null>(null);
  const [notice, setNotice] = useState('');
  const [actionError, setActionError] = useState('');
  const statusMutation = useUpdateProductStatus();
  const deleteMutation = useDeleteAdminProduct();
  const busy = statusMutation.isPending || deleteMutation.isPending;
  const data = products.data;

  /**
   * Applies a new search from the first page.
   * @param {FormEvent<HTMLFormElement>} event - Search form submission.
   * @returns {void} Updates the URL, which loads the matching page.
   */
  function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = new FormData(event.currentTarget).get('keyword');
    const next = typeof value === 'string' ? value.trim() : '';
    setNotice('');
    setSearchParams(next ? { keyword: next } : {});
  }

  /**
   * Moves to another page of the current search.
   * @param {number} next - Zero-based page index.
   * @returns {void} Updates the URL and keeps the search.
   */
  function goToPage(next: number) {
    setNotice('');
    setSearchParams({
      ...(keyword && { keyword }),
      ...(next > 0 && { page: String(next) }),
    });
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
            {msg('Manage product details, variants, imagery and publishing.')}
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
      {actionError && (
        <p
          role="alert"
          className="rounded-lg border border-error/40 bg-error-container/30 px-4 py-3 font-body text-sm text-error"
        >
          {actionError}
        </p>
      )}
      {deletingProduct && (
        <div
          role="alertdialog"
          aria-label={msg('Confirm product deletion')}
          className="flex flex-wrap items-center gap-3 rounded-lg border border-error/40 bg-white px-4 py-3 text-sm"
        >
          <p className="flex-1">
            {msg('Delete product')} <strong>{deletingProduct.name}</strong>?
          </p>
          <button
            type="button"
            disabled={deleteMutation.isPending}
            onClick={() => setDeletingProduct(null)}
            className="cursor-pointer px-3 py-1.5 underline disabled:opacity-50"
          >
            {msg('Cancel')}
          </button>
          <button
            type="button"
            disabled={deleteMutation.isPending}
            onClick={() => {
              setActionError('');
              deleteMutation.mutate(deletingProduct.id, {
                onSuccess: () => {
                  setNotice(msg('Deleted product {0}.', deletingProduct.name));
                  setDeletingProduct(null);
                },
                onError: (err) => {
                  setActionError(
                    localizeApiError(err, msg('Failed to delete product')),
                  );
                  setDeletingProduct(null);
                },
              });
            }}
            className="cursor-pointer rounded-lg bg-error px-3 py-1.5 text-xs text-on-error disabled:opacity-50"
          >
            {deleteMutation.isPending
              ? msg('Deleting…')
              : msg('Confirm delete')}
          </button>
        </div>
      )}

      <section
        aria-labelledby="product-list-heading"
        aria-busy={products.isFetching}
        className="overflow-hidden rounded-lg border border-[#e5e7eb] bg-surface-container-lowest shadow-sm"
      >
        <div className="flex flex-col justify-between gap-3 border-b border-[#e5e7eb] px-4 py-4 sm:flex-row sm:items-center sm:px-6">
          <h2
            id="product-list-heading"
            className="font-label-md uppercase tracking-wider text-on-surface"
          >
            {msg('Product catalog')}
            {data && ` (${data.totalElements})`}
          </h2>
          <form role="search" onSubmit={search} className="flex gap-2">
            <input
              key={keyword}
              type="search"
              name="keyword"
              defaultValue={keyword}
              maxLength={100}
              aria-label={msg('Search products')}
              placeholder={msg('Name, slug or SKU')}
              className="w-full min-w-0 rounded-lg border border-outline-variant bg-surface-container-lowest px-3 py-2 font-body text-sm text-on-surface focus:ring-1 focus:ring-primary focus:outline-none sm:w-64"
            />
            <button
              type="submit"
              aria-label={msg('Search')}
              className="cursor-pointer rounded-lg border border-outline-variant px-3 text-on-surface hover:bg-surface-container focus-visible:outline-2 focus-visible:outline-primary"
            >
              <Search aria-hidden="true" className="h-4 w-4" />
            </button>
          </form>
        </div>

        {products.isError && (
          <div
            role="alert"
            className="space-y-2 px-4 py-6 text-center font-body text-sm text-error"
          >
            <p>{msg('Products could not be loaded.')}</p>
            <button
              type="button"
              disabled={products.isFetching}
              onClick={() => void products.refetch()}
              className="cursor-pointer underline underline-offset-4 disabled:opacity-50"
            >
              {products.isFetching ? msg('Retrying…') : msg('Retry')}
            </button>
          </div>
        )}
        {products.isPending && (
          <p
            role="status"
            className="px-4 py-12 text-center font-body text-sm text-secondary"
          >
            {msg('Loading products…')}
          </p>
        )}
        {data && data.items.length > 0 && (
          <ProductTable
            products={data.items}
            busy={busy}
            onEdit={(product) => {
              setNotice('');
              setActionError('');
              setEditingProduct(product);
            }}
            onToggleStatus={(product) => {
              setNotice('');
              setActionError('');
              const nextStatus = product.status === 1 ? 3 : 1;
              statusMutation.mutate(
                { id: product.id, status: nextStatus },
                {
                  onSuccess: () => {
                    setNotice(
                      nextStatus === 1
                        ? msg('Published {0}.', product.name)
                        : msg('Archived {0}.', product.name),
                    );
                  },
                  onError: (err) => {
                    setActionError(
                      localizeApiError(
                        err,
                        msg('Failed to update product status'),
                      ),
                    );
                  },
                },
              );
            }}
            onEditSizeChart={(product) => {
              setNotice('');
              setActionError('');
              setEditing(product);
            }}
            onDelete={(product) => {
              setNotice('');
              setActionError('');
              setDeletingProduct(product);
            }}
          />
        )}
        {data && data.items.length === 0 && (
          <p className="px-4 py-12 text-center font-body text-sm text-secondary">
            {keyword
              ? msg('No products match “{0}”.', keyword)
              : msg('No products on this page.')}
          </p>
        )}
        {data && (data.totalPages > 1 || page > 0) && (
          <nav
            aria-label={msg('Product pages')}
            className="flex items-center justify-between border-t border-[#e5e7eb] px-4 py-3 font-body text-xs text-secondary sm:px-6"
          >
            <span>
              {msg('Page')} {data.page + 1} {msg('of')}{' '}
              {Math.max(data.totalPages, 1)}
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={data.first || products.isPlaceholderData}
                onClick={() => goToPage(data.page - 1)}
                className="cursor-pointer rounded-lg border border-outline-variant px-3 py-1.5 disabled:cursor-default disabled:opacity-40"
              >
                {msg('Previous')}
              </button>
              <button
                type="button"
                disabled={data.last || products.isPlaceholderData}
                onClick={() => goToPage(data.page + 1)}
                className="cursor-pointer rounded-lg border border-outline-variant px-3 py-1.5 disabled:cursor-default disabled:opacity-40"
              >
                {msg('Next')}
              </button>
            </div>
          </nav>
        )}
      </section>

      {editing && (
        <ProductSizeChartDialog
          product={editing}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setNotice(msg('Size chart updated for {0}.', editing.name));
            setEditing(null);
          }}
        />
      )}
      {editingProduct && (
        <ProductEditDialog
          product={editingProduct}
          onClose={() => setEditingProduct(null)}
          onSaved={(updated) => {
            setNotice(msg('Updated product {0}.', updated.name));
            setEditingProduct(null);
          }}
        />
      )}
    </div>
  );
}
