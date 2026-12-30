import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { Loader2, X } from 'lucide-react';
import { localizeApiError } from '../../../shared/api/localizeApiError.ts';
import { msg } from '../../../shared/i18n/language.ts';
import {
  formatVndInput,
  stripVndInput,
} from '../../../shared/utils/formatters';
import { useSizeCharts } from '../../sizeChart';
import {
  useAdminProductDetail,
  useCategoryTree,
  useUpdateAdminProduct,
} from '../hooks/useProductAdmin';
import type { CategoryTreeResponse } from '../types/category';
import type {
  ProductAdminDetail,
  ProductAdminSummary,
} from '../types/productAdmin';
import { ProductFormField, productInputClassName } from './productFormField';

const SIZE_CHART_LOOKUP = { page: 0, size: 200 };
const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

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

interface ProductEditDialogProps {
  product: ProductAdminSummary;
  onClose: () => void;
  onSaved: (updated: ProductAdminDetail) => void;
}

export function ProductEditDialog({
  product,
  onClose,
  onSaved,
}: ProductEditDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const detailQuery = useAdminProductDetail(product.id);
  const categoriesQuery = useCategoryTree(true);
  const chartsQuery = useSizeCharts(SIZE_CHART_LOOKUP);

  useEffect(() => {
    const node = dialogRef.current;
    node?.showModal();
    return () => node?.close();
  }, []);

  const categories = useMemo(
    () => flattenCategories(categoriesQuery.data ?? []),
    [categoriesQuery.data],
  );
  const sizeCharts = chartsQuery.data?.items ?? [];

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="product-edit-dialog-title"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      className="fixed inset-0 m-auto max-h-[92dvh] w-[min(95vw,760px)] overflow-y-auto rounded-xl border border-[#e5e7eb] bg-surface-container-lowest p-5 text-on-surface shadow-xl backdrop:bg-black/50 sm:p-7"
    >
      <div className="flex items-start justify-between gap-3 border-b border-[#e5e7eb] pb-4">
        <div className="min-w-0">
          <h2 id="product-edit-dialog-title" className="font-headline-sm">
            {msg('Edit product')}
          </h2>
          <p className="mt-1 font-body text-xs break-all text-secondary">
            {product.slug}
          </p>
        </div>
        <button
          type="button"
          aria-label={msg('Close')}
          onClick={onClose}
          className="cursor-pointer rounded-lg p-2 text-secondary hover:bg-surface-container"
        >
          <X aria-hidden="true" className="h-4 w-4" />
        </button>
      </div>

      {detailQuery.isPending && (
        <div
          role="status"
          className="flex items-center justify-center gap-2 py-12 text-sm text-secondary"
        >
          <Loader2 className="h-4 w-4 animate-spin" />
          <span>{msg('Loading product details…')}</span>
        </div>
      )}

      {detailQuery.isError && (
        <div
          role="alert"
          className="space-y-3 py-8 text-center text-sm text-error"
        >
          <p>
            {localizeApiError(
              detailQuery.error,
              msg('Failed to load product details'),
            )}
          </p>
          <button
            type="button"
            onClick={() => void detailQuery.refetch()}
            className="cursor-pointer underline"
          >
            {msg('Retry')}
          </button>
        </div>
      )}

      {detailQuery.data && (
        <ProductEditForm
          key={detailQuery.data.id}
          detail={detailQuery.data}
          categories={categories}
          sizeCharts={sizeCharts}
          onClose={onClose}
          onSaved={onSaved}
        />
      )}
    </dialog>
  );
}

interface ProductEditFormProps {
  detail: ProductAdminDetail;
  categories: Array<{ id: string; label: string }>;
  sizeCharts: Array<{ id: string; name: string }>;
  onClose: () => void;
  onSaved: (updated: ProductAdminDetail) => void;
}

function ProductEditForm({
  detail,
  categories,
  sizeCharts,
  onClose,
  onSaved,
}: ProductEditFormProps) {
  const updateMutation = useUpdateAdminProduct();
  const [name, setName] = useState(detail.name);
  const [slug, setSlug] = useState(detail.slug);
  const [categoryId, setCategoryId] = useState(detail.categoryId);
  const [sizeChartId, setSizeChartId] = useState(detail.sizeChartId ?? '');
  const [basePrice, setBasePrice] = useState(String(detail.basePrice));
  const [material, setMaterial] = useState(detail.material ?? '');
  const [description, setDescription] = useState(detail.description ?? '');
  const [variants, setVariants] = useState(() =>
    detail.variants.map((variant) => ({
      id: variant.id,
      sku: variant.sku,
      price: String(variant.price),
      compareAtPrice:
        variant.compareAtPrice != null ? String(variant.compareAtPrice) : '',
      active: variant.isActive,
      label: variant.attributes.map((attr) => attr.value).join(' / '),
    })),
  );
  const [validationError, setValidationError] = useState('');

  const serverError = updateMutation.error
    ? localizeApiError(updateMutation.error, msg('Failed to update product'))
    : '';
  const shownError = validationError || serverError;

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setValidationError('');

    const trimmedName = name.trim();
    const trimmedSlug = slug.trim();
    if (!trimmedName) {
      setValidationError(msg('Enter a product name.'));
      return;
    }
    if (!SLUG_PATTERN.test(trimmedSlug)) {
      setValidationError(
        msg('Slug may use only lowercase letters, numbers and hyphens.'),
      );
      return;
    }
    if (!categoryId) {
      setValidationError(msg('Select a category'));
      return;
    }
    const parsedBasePrice = Number(basePrice || '0');
    if (!Number.isSafeInteger(parsedBasePrice) || parsedBasePrice < 0) {
      setValidationError(msg('Enter a valid non-negative price.'));
      return;
    }
    if (
      detail.status === 1 &&
      variants.length > 0 &&
      variants.every((item) => !item.active)
    ) {
      setValidationError(
        msg('Active product must keep at least one active variant.'),
      );
      return;
    }

    const variantPayload = variants.map((item) => ({
      id: item.id,
      price: Number(item.price || '0'),
      compareAtPrice: item.compareAtPrice ? Number(item.compareAtPrice) : null,
      active: item.active,
    }));

    if (
      variantPayload.some(
        (item) =>
          !Number.isSafeInteger(item.price) ||
          item.price < 0 ||
          (item.compareAtPrice !== null &&
            (!Number.isSafeInteger(item.compareAtPrice) ||
              item.compareAtPrice < 0)),
      )
    ) {
      setValidationError(msg('Enter a valid non-negative price.'));
      return;
    }

    updateMutation.mutate(
      {
        id: detail.id,
        command: {
          name: trimmedName,
          slug: trimmedSlug,
          categoryId,
          sizeChartId: sizeChartId || null,
          basePrice: parsedBasePrice,
          material: material.trim() || null,
          description: description.trim() || null,
          variants: variantPayload,
        },
      },
      { onSuccess: onSaved },
    );
  }

  return (
    <form className="mt-5 space-y-5" onSubmit={handleSubmit}>
      {shownError && (
        <p
          role="alert"
          className="rounded-lg border border-error/40 bg-error-container/30 px-3 py-2 text-sm text-error"
        >
          {shownError}
        </p>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <ProductFormField
          id="edit-product-name"
          label={msg('Product name')}
          required
        >
          <input
            id="edit-product-name"
            value={name}
            maxLength={255}
            disabled={updateMutation.isPending}
            onChange={(event) => setName(event.target.value)}
            className={productInputClassName}
          />
        </ProductFormField>
        <ProductFormField id="edit-product-slug" label={msg('Slug')} required>
          <input
            id="edit-product-slug"
            value={slug}
            maxLength={255}
            disabled={updateMutation.isPending}
            onChange={(event) => setSlug(event.target.value)}
            className={productInputClassName}
          />
        </ProductFormField>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <ProductFormField
          id="edit-product-category"
          label={msg('Category')}
          required
        >
          <select
            id="edit-product-category"
            value={categoryId}
            disabled={updateMutation.isPending}
            onChange={(event) => setCategoryId(event.target.value)}
            className={productInputClassName}
          >
            <option value="">{msg('Select a category')}</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.label}
              </option>
            ))}
          </select>
        </ProductFormField>
        <ProductFormField
          id="edit-product-size-chart"
          label={msg('Size chart')}
        >
          <select
            id="edit-product-size-chart"
            value={sizeChartId}
            disabled={updateMutation.isPending}
            onChange={(event) => setSizeChartId(event.target.value)}
            className={productInputClassName}
          >
            <option value="">{msg('None')}</option>
            {sizeCharts.map((chart) => (
              <option key={chart.id} value={chart.id}>
                {chart.name}
              </option>
            ))}
          </select>
        </ProductFormField>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <ProductFormField
          id="edit-product-base-price"
          label={msg('Base price (VND)')}
          required
        >
          <input
            id="edit-product-base-price"
            type="text"
            inputMode="numeric"
            value={formatVndInput(basePrice)}
            disabled={updateMutation.isPending}
            onChange={(event) =>
              setBasePrice(stripVndInput(event.target.value))
            }
            className={productInputClassName}
          />
        </ProductFormField>
        <ProductFormField id="edit-product-material" label={msg('Material')}>
          <input
            id="edit-product-material"
            value={material}
            maxLength={255}
            disabled={updateMutation.isPending}
            onChange={(event) => setMaterial(event.target.value)}
            className={productInputClassName}
          />
        </ProductFormField>
      </div>

      <ProductFormField
        id="edit-product-description"
        label={msg('Description')}
      >
        <textarea
          id="edit-product-description"
          rows={3}
          value={description}
          disabled={updateMutation.isPending}
          onChange={(event) => setDescription(event.target.value)}
          className={productInputClassName}
        />
      </ProductFormField>

      {variants.length > 0 && (
        <div className="space-y-2 border-t border-[#e5e7eb] pt-4">
          <h3 className="font-label-sm uppercase tracking-wider text-secondary">
            {msg('Variants')} ({variants.length})
          </h3>
          <div className="space-y-2">
            {variants.map((variant, index) => (
              <div
                key={variant.id}
                className="grid items-center gap-3 rounded-lg border border-[#e5e7eb] bg-surface-container-low p-3 sm:grid-cols-[1.2fr_1fr_auto]"
              >
                <div className="min-w-0">
                  <p className="font-mono text-xs font-semibold text-on-surface">
                    {variant.sku}
                  </p>
                  {variant.label && (
                    <p className="text-xs text-secondary">{variant.label}</p>
                  )}
                </div>
                <input
                  type="text"
                  inputMode="numeric"
                  aria-label={msg('Price for {0}', variant.sku)}
                  value={formatVndInput(variant.price)}
                  disabled={updateMutation.isPending}
                  onChange={(event) => {
                    const nextPrice = stripVndInput(event.target.value);
                    setVariants((current) =>
                      current.map((item, idx) =>
                        idx === index ? { ...item, price: nextPrice } : item,
                      ),
                    );
                  }}
                  className="rounded-lg border border-outline-variant bg-surface-container-lowest px-3 py-1.5 font-mono text-xs text-on-surface"
                />
                <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-on-surface">
                  <input
                    type="checkbox"
                    checked={variant.active}
                    disabled={updateMutation.isPending}
                    onChange={(event) => {
                      const nextActive = event.target.checked;
                      setVariants((current) =>
                        current.map((item, idx) =>
                          idx === index
                            ? { ...item, active: nextActive }
                            : item,
                        ),
                      );
                    }}
                  />
                  <span>{msg('Active')}</span>
                </label>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="flex items-center justify-end gap-3 border-t border-[#e5e7eb] pt-4">
        <button
          type="button"
          disabled={updateMutation.isPending}
          onClick={onClose}
          className="cursor-pointer rounded-lg border border-outline-variant px-4 py-2 text-xs uppercase text-secondary hover:bg-surface-container disabled:opacity-50"
        >
          {msg('Cancel')}
        </button>
        <button
          type="submit"
          disabled={updateMutation.isPending}
          className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-primary px-5 py-2 text-xs uppercase text-on-primary disabled:opacity-50"
        >
          {updateMutation.isPending && (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          )}
          <span>{msg('Save changes')}</span>
        </button>
      </div>
    </form>
  );
}
