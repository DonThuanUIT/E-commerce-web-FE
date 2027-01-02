import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import {
  Archive,
  CheckCircle2,
  ExternalLink,
  Image as ImageIcon,
  Loader2,
  Plus,
  Star,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { localizeApiError } from '../../../shared/api/localizeApiError.ts';
import { msg } from '../../../shared/i18n/language.ts';
import {
  formatVndInput,
  stripVndInput,
} from '../../../shared/utils/formatters';
import { useSizeCharts } from '../../sizeChart';
import { Can } from '../../staffAuth/components/can';
import {
  useAdminProductAttributes,
  useAdminProductDetail,
  useCategoryTree,
  useCreateAttributeValue,
  useDeleteAdminProduct,
  usePublishProduct,
  useUpdateAdminProduct,
  useUpdateProductStatus,
} from '../hooks/useProductAdmin';
import { productAdminKeys } from '../hooks/productKeys.ts';
import { useProductImageUpload } from '../hooks/useProductImageUpload';
import {
  COLOR_ATTRIBUTE_ID,
  mergeProductAttributeOptions,
  productAttributeOptions,
  SIZE_ATTRIBUTE_ID,
} from '../services/productAttributeSource';
import type { CategoryTreeResponse } from '../types/category';
import type {
  ImageInput,
  ProductAdminDetail,
  ProductAdminSummary,
  VariantInput,
} from '../types/productAdmin';
import { ProductFormField, productInputClassName } from './productFormField';
import { ProductStatusBadge } from './productStatusBadge';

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

function buildSuggestedSku(
  slug: string,
  sizeLabel: string,
  colorLabel: string,
): string {
  const base = slug
    .replace(/[^a-zA-Z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .toUpperCase()
    .slice(0, 18);
  const parts = [base || 'SKU'];
  if (sizeLabel) {
    parts.push(
      sizeLabel
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-zA-Z0-9]+/g, '')
        .toUpperCase()
        .slice(0, 6),
    );
  }
  if (colorLabel) {
    parts.push(
      colorLabel
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-zA-Z0-9]+/g, '')
        .toUpperCase()
        .slice(0, 8),
    );
  }
  return parts.filter(Boolean).join('-');
}

interface ProductEditDialogProps {
  product: ProductAdminSummary;
  onClose: () => void;
  onSaved: (updated: ProductAdminDetail) => void;
  onDeleted: (name: string) => void;
}

export function ProductEditDialog({
  product,
  onClose,
  onSaved,
  onDeleted,
}: ProductEditDialogProps) {
  const [isDeletingOrDeleted, setIsDeletingOrDeleted] = useState(false);
  const detailQuery = useAdminProductDetail(product.id, !isDeletingOrDeleted);
  const categoriesQuery = useCategoryTree(true);
  const chartsQuery = useSizeCharts(SIZE_CHART_LOOKUP);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        onClose();
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [onClose]);

  const categories = useMemo(
    () => flattenCategories(categoriesQuery.data ?? []),
    [categoriesQuery.data],
  );
  const sizeCharts = chartsQuery.data?.items ?? [];
  const headerDetail = detailQuery.data;
  const headerThumb =
    headerDetail?.images.find((img) => img.isPrimary)?.imageUrl ??
    headerDetail?.images[0]?.imageUrl ??
    product.primaryImageUrl;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="product-edit-dialog-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-3 backdrop-blur-xs sm:p-5"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div className="flex max-h-[92dvh] w-full max-w-4xl flex-col overflow-hidden rounded-xl border border-[#e5e7eb] bg-white text-on-surface shadow-2xl">
        {/* Sticky Modal Header */}
        <div className="flex items-start justify-between gap-4 border-b border-[#e5e7eb] bg-white px-5 py-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-3.5">
            <div className="h-14 w-11 shrink-0 overflow-hidden rounded-md border border-[#e5e7eb] bg-surface-container-low">
              {headerThumb ? (
                <img
                  src={headerThumb}
                  alt={headerDetail?.name ?? product.name}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center text-secondary">
                  <ImageIcon aria-hidden="true" className="h-4 w-4" />
                </div>
              )}
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2
                  id="product-edit-dialog-title"
                  className="truncate font-headline-sm text-on-surface"
                >
                  {headerDetail?.name ?? product.name}
                </h2>
                <ProductStatusBadge
                  status={headerDetail?.status ?? product.status}
                />
              </div>
              <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-secondary">
                <span className="break-all font-mono">
                  {headerDetail?.slug ?? product.slug}
                </span>
                <a
                  href={`/products/${encodeURIComponent(headerDetail?.slug ?? product.slug)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-medium text-on-surface underline-offset-2 hover:underline"
                >
                  {msg('View in store')}
                  <ExternalLink aria-hidden="true" className="h-3 w-3" />
                </a>
              </div>
            </div>
          </div>

          <button
            type="button"
            aria-label={msg('Close')}
            onClick={onClose}
            className="shrink-0 cursor-pointer rounded-lg p-2 text-secondary hover:bg-surface-container hover:text-on-surface"
          >
            <X aria-hidden="true" className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable Content */}
        {detailQuery.isPending && (
          <div
            role="status"
            className="flex items-center justify-center gap-2 py-16 text-sm text-secondary"
          >
            <Loader2 className="h-4 w-4 animate-spin" />
            <span>{msg('Loading product details…')}</span>
          </div>
        )}

        {detailQuery.isError && (
          <div
            role="alert"
            className="space-y-3 py-12 text-center text-sm text-error"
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
            onDeleted={onDeleted}
            onDeletingChange={setIsDeletingOrDeleted}
          />
        )}
      </div>
    </div>
  );
}

interface EditableImage {
  key: string;
  imageUrl: string;
  isPrimary: boolean;
}

interface PendingNewVariant {
  tempId: string;
  sku: string;
  price: string;
  sizeId: string;
  sizeLabel: string;
  colorId: string;
  colorLabel: string;
  colorHex?: string | null;
}

interface ProductEditFormProps {
  detail: ProductAdminDetail;
  categories: Array<{ id: string; label: string }>;
  sizeCharts: Array<{ id: string; name: string }>;
  onClose: () => void;
  onSaved: (updated: ProductAdminDetail) => void;
  onDeleted: (name: string) => void;
  onDeletingChange: (deleting: boolean) => void;
}

function ProductEditForm({
  detail,
  categories,
  sizeCharts,
  onClose,
  onSaved,
  onDeleted,
  onDeletingChange,
}: ProductEditFormProps) {
  const queryClient = useQueryClient();
  const updateMutation = useUpdateAdminProduct();
  const statusMutation = useUpdateProductStatus();
  const publishMutation = usePublishProduct();
  const deleteMutation = useDeleteAdminProduct();
  const attributesQuery = useAdminProductAttributes();
  const createValueMutation = useCreateAttributeValue();

  const fileInputRef = useRef<HTMLInputElement>(null);

  const [name, setName] = useState(detail.name);
  const [slug, setSlug] = useState(detail.slug);
  const [categoryId, setCategoryId] = useState(detail.categoryId);
  const [sizeChartId, setSizeChartId] = useState(detail.sizeChartId ?? '');
  const [basePrice, setBasePrice] = useState(String(detail.basePrice));
  const [material, setMaterial] = useState(detail.material ?? '');
  const [description, setDescription] = useState(detail.description ?? '');

  // Images state
  const [images, setImages] = useState<EditableImage[]>(() =>
    [...detail.images]
      .sort((a, b) => a.displayOrder - b.displayOrder)
      .map((img, idx) => ({
        key: img.id || `img-${idx}`,
        imageUrl: img.imageUrl,
        isPrimary: img.isPrimary,
      })),
  );
  const [imageUrlInput, setImageUrlInput] = useState('');

  const imageUpload = useProductImageUpload((uploadedUrl) => {
    setImages((prev) => [
      ...prev,
      {
        key: `uploaded-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        imageUrl: uploadedUrl,
        isPrimary: prev.length === 0,
      },
    ]);
  });

  // Existing variants state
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

  // Add new variants state
  const [showAddVariant, setShowAddVariant] = useState(false);
  const [selectedSizeId, setSelectedSizeId] = useState('');
  const [selectedColorId, setSelectedColorId] = useState('');
  const [newSku, setNewSku] = useState('');
  const [newVariantPrice, setNewVariantPrice] = useState(
    String(detail.basePrice),
  );
  const [newVariants, setNewVariants] = useState<PendingNewVariant[]>([]);
  const [newVariantError, setNewVariantError] = useState('');

  // Inline create new color / size state
  const [addingAttrId, setAddingAttrId] = useState<string | null>(null);
  const [newAttrValueName, setNewAttrValueName] = useState('');
  const [newColorHex, setNewColorHex] = useState('#B91C1C');
  const [attrCreateError, setAttrCreateError] = useState('');

  // Lifecycle state
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [validationError, setValidationError] = useState('');

  const attributes = useMemo(
    () =>
      mergeProductAttributeOptions(
        productAttributeOptions,
        attributesQuery.data ?? [],
      ),
    [attributesQuery.data],
  );
  const sizeAttr = attributes.find((a) => a.id === SIZE_ATTRIBUTE_ID);
  const colorAttr = attributes.find((a) => a.id === COLOR_ATTRIBUTE_ID);

  const isBusy =
    updateMutation.isPending ||
    statusMutation.isPending ||
    publishMutation.isPending ||
    deleteMutation.isPending;

  const activeError =
    validationError ||
    (updateMutation.error
      ? localizeApiError(updateMutation.error, msg('Failed to update product'))
      : '') ||
    (statusMutation.error
      ? localizeApiError(
          statusMutation.error,
          msg('Failed to update product status'),
        )
      : '') ||
    (publishMutation.error
      ? localizeApiError(
          publishMutation.error,
          msg('Failed to publish product'),
        )
      : '') ||
    (deleteMutation.error
      ? localizeApiError(deleteMutation.error, msg('Failed to delete product'))
      : '');

  function handleAddImageUrl() {
    const trimmed = imageUrlInput.trim();
    if (!trimmed) return;
    setImages((prev) => [
      ...prev,
      {
        key: `url-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        imageUrl: trimmed,
        isPrimary: prev.length === 0,
      },
    ]);
    setImageUrlInput('');
  }

  function handleSetPrimaryImage(key: string) {
    setImages((prev) =>
      prev.map((img) => ({ ...img, isPrimary: img.key === key })),
    );
  }

  function handleRemoveImage(key: string) {
    setImages((prev) => {
      const next = prev.filter((img) => img.key !== key);
      if (next.length > 0 && !next.some((img) => img.isPrimary)) {
        next[0] = { ...next[0], isPrimary: true };
      }
      return next;
    });
  }

  async function handleCreateAttributeValue(attributeId: string) {
    const trimmed = newAttrValueName.trim();
    if (!trimmed) {
      setAttrCreateError(msg('Enter a value name before adding.'));
      return;
    }
    setAttrCreateError('');
    try {
      const isColor = attributeId === COLOR_ATTRIBUTE_ID;
      const created = await createValueMutation.mutateAsync({
        attributeId,
        value: trimmed,
        colorHex: isColor ? newColorHex : null,
      });
      if (isColor) {
        setSelectedColorId(created.id);
      } else {
        setSelectedSizeId(created.id);
      }
      setNewAttrValueName('');
      setAddingAttrId(null);
    } catch (error) {
      setAttrCreateError(
        localizeApiError(error, msg('Failed to create attribute value')),
      );
    }
  }

  function handleQueueNewVariant() {
    setNewVariantError('');
    const sizeOption = sizeAttr?.values.find((v) => v.id === selectedSizeId);
    const colorOption = colorAttr?.values.find((v) => v.id === selectedColorId);
    const resolvedSku = (
      newSku.trim() ||
      buildSuggestedSku(slug, sizeOption?.label ?? '', colorOption?.label ?? '')
    ).trim();

    if (!resolvedSku) {
      setNewVariantError(msg('Enter a SKU for the new variant.'));
      return;
    }
    const existingSkus = new Set([
      ...variants.map((v) => v.sku.toLowerCase()),
      ...newVariants.map((v) => v.sku.toLowerCase()),
    ]);
    if (existingSkus.has(resolvedSku.toLowerCase())) {
      setNewVariantError(msg('This SKU already exists on this product.'));
      return;
    }
    const parsedPrice = Number(newVariantPrice || basePrice || '0');
    if (!Number.isSafeInteger(parsedPrice) || parsedPrice < 0) {
      setNewVariantError(msg('Enter a valid non-negative price.'));
      return;
    }

    setNewVariants((prev) => [
      ...prev,
      {
        tempId: `new-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        sku: resolvedSku,
        price: String(parsedPrice),
        sizeId: selectedSizeId,
        sizeLabel: sizeOption?.label ?? '',
        colorId: selectedColorId,
        colorLabel: colorOption?.label ?? '',
        colorHex: colorOption?.colorHex ?? null,
      },
    ]);
    setNewSku('');
  }

  function handleLifecycleToggle() {
    setValidationError('');
    if (detail.status === 2) {
      publishMutation.mutate(detail.id, { onSuccess: onSaved });
      return;
    }
    const nextStatus: 1 | 3 = detail.status === 1 ? 3 : 1;
    statusMutation.mutate(
      { id: detail.id, status: nextStatus },
      { onSuccess: onSaved },
    );
  }

  function handleConfirmDelete() {
    setValidationError('');
    onDeletingChange(true);
    deleteMutation.mutate(detail.id, {
      onSuccess: () => {
        onDeleted(detail.name);
        queueMicrotask(() => {
          queryClient.removeQueries({
            queryKey: productAdminKeys.detail(detail.id),
            type: 'inactive',
          });
        });
      },
      onError: () => onDeletingChange(false),
    });
  }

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
      variants.length + newVariants.length > 0 &&
      variants.every((item) => !item.active) &&
      newVariants.length === 0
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

    const imagePayload: ImageInput[] = images.map((img, index) => ({
      imageUrl: img.imageUrl,
      displayOrder: index,
      isPrimary: img.isPrimary,
    }));

    const newVariantPayload: VariantInput[] | undefined =
      newVariants.length > 0
        ? newVariants.map((nv) => {
            const refs = [];
            if (nv.sizeId) {
              refs.push({
                attributeId: SIZE_ATTRIBUTE_ID,
                attributeValueId: nv.sizeId,
              });
            }
            if (nv.colorId) {
              refs.push({
                attributeId: COLOR_ATTRIBUTE_ID,
                attributeValueId: nv.colorId,
              });
            }
            return {
              sku: nv.sku,
              price: Number(nv.price || '0'),
              compareAtPrice: null,
              imageUrl: null,
              attributes: refs,
            };
          })
        : undefined;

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
          images: imagePayload,
          variants: variantPayload,
          newVariants: newVariantPayload,
        },
      },
      { onSuccess: onSaved },
    );
  }

  return (
    <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
      <div className="flex-1 space-y-6 overflow-y-auto px-5 py-5 sm:px-6">
        {activeError && (
          <p
            role="alert"
            className="rounded-lg border border-error/40 bg-error-container/30 px-3 py-2 text-sm text-error"
          >
            {activeError}
          </p>
        )}

        {/* 1. Core Info */}
        <div className="space-y-4">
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
                disabled={isBusy}
                onChange={(event) => setName(event.target.value)}
                className={productInputClassName}
              />
            </ProductFormField>
            <ProductFormField
              id="edit-product-slug"
              label={msg('Slug')}
              required
            >
              <input
                id="edit-product-slug"
                value={slug}
                maxLength={255}
                disabled={isBusy}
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
                disabled={isBusy}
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
                disabled={isBusy}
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
                disabled={isBusy}
                onChange={(event) =>
                  setBasePrice(stripVndInput(event.target.value))
                }
                className={productInputClassName}
              />
            </ProductFormField>
            <ProductFormField
              id="edit-product-material"
              label={msg('Material')}
            >
              <input
                id="edit-product-material"
                value={material}
                maxLength={255}
                disabled={isBusy}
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
              disabled={isBusy}
              onChange={(event) => setDescription(event.target.value)}
              className={productInputClassName}
            />
          </ProductFormField>
        </div>

        {/* 2. Product Images Gallery */}
        <section className="space-y-3 border-t border-[#e5e7eb] pt-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-label-sm uppercase tracking-wider text-secondary">
              {msg('Product images')} ({images.length})
            </h3>
            <Can perform="product:write">
              <div className="flex items-center gap-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  multiple
                  className="hidden"
                  onChange={(event) => {
                    const files = Array.from(event.target.files ?? []);
                    if (files.length) void imageUpload.uploadFiles(files);
                    event.target.value = '';
                  }}
                />
                <button
                  type="button"
                  disabled={isBusy || Boolean(imageUpload.progress)}
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-outline-variant bg-white px-3 py-1.5 text-xs font-medium text-on-surface hover:bg-surface-container disabled:opacity-50"
                >
                  <Upload aria-hidden="true" className="h-3.5 w-3.5" />
                  {imageUpload.progress
                    ? msg(
                        'Uploading {0}/{1}…',
                        imageUpload.progress.current,
                        imageUpload.progress.total,
                      )
                    : msg('Upload images')}
                </button>
              </div>
            </Can>
          </div>

          {imageUpload.failures.length > 0 && (
            <div
              role="alert"
              className="rounded-lg border border-error/40 bg-error-container/30 px-3 py-2 text-xs text-error"
            >
              {imageUpload.failures.map((item) => (
                <p key={item}>{item}</p>
              ))}
            </div>
          )}

          {images.length > 0 ? (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {images.map((img) => (
                <div
                  key={img.key}
                  className={`group relative overflow-hidden rounded-lg border bg-surface-container-low ${
                    img.isPrimary
                      ? 'border-primary ring-1 ring-primary'
                      : 'border-[#e5e7eb]'
                  }`}
                >
                  <div className="aspect-[4/5] w-full overflow-hidden">
                    <img
                      src={img.imageUrl}
                      alt={name}
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="flex items-center justify-between gap-1 bg-white px-2 py-1.5">
                    <button
                      type="button"
                      disabled={isBusy || img.isPrimary}
                      onClick={() => handleSetPrimaryImage(img.key)}
                      className={`inline-flex cursor-pointer items-center gap-1 text-[11px] font-medium ${
                        img.isPrimary
                          ? 'text-primary'
                          : 'text-secondary hover:text-on-surface'
                      }`}
                    >
                      <Star
                        aria-hidden="true"
                        className={`h-3 w-3 ${img.isPrimary ? 'fill-current' : ''}`}
                      />
                      {img.isPrimary ? msg('Primary') : msg('Set primary')}
                    </button>
                    <button
                      type="button"
                      disabled={isBusy}
                      aria-label={msg('Remove image')}
                      onClick={() => handleRemoveImage(img.key)}
                      className="cursor-pointer rounded p-1 text-secondary hover:bg-error-container/40 hover:text-error"
                    >
                      <Trash2 aria-hidden="true" className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="rounded-lg border border-dashed border-outline-variant py-6 text-center text-xs text-secondary">
              {msg(
                'No product images yet. Upload or paste an image URL below.',
              )}
            </p>
          )}

          <Can perform="product:write">
            <div className="flex gap-2">
              <input
                type="url"
                value={imageUrlInput}
                disabled={isBusy}
                onChange={(event) => setImageUrlInput(event.target.value)}
                placeholder={msg('Paste image URL (https://...)')}
                className="h-9 min-w-0 flex-1 rounded-lg border border-outline-variant bg-white px-3 text-xs text-on-surface focus:border-primary focus:outline-none"
              />
              <button
                type="button"
                disabled={isBusy || !imageUrlInput.trim()}
                onClick={handleAddImageUrl}
                className="cursor-pointer rounded-lg border border-outline-variant px-3 py-1.5 text-xs font-medium text-on-surface hover:bg-surface-container disabled:opacity-50"
              >
                {msg('Add URL')}
              </button>
            </div>
          </Can>
        </section>

        {/* 3. Existing Variants + Add New Variants */}
        <section className="space-y-3 border-t border-[#e5e7eb] pt-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-label-sm uppercase tracking-wider text-secondary">
              {msg('Variants')} ({variants.length + newVariants.length})
            </h3>
            <Can perform="product:write">
              <button
                type="button"
                onClick={() => {
                  setShowAddVariant((prev) => !prev);
                  setNewVariantError('');
                }}
                className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-outline-variant bg-white px-3 py-1.5 text-xs font-medium text-on-surface hover:bg-surface-container"
              >
                <Plus aria-hidden="true" className="h-3.5 w-3.5" />
                {msg('Add new variant')}
              </button>
            </Can>
          </div>

          {showAddVariant && (
            <div className="space-y-3 rounded-lg border border-outline-variant bg-surface-container-low p-4">
              {/* Size picker */}
              {sizeAttr && (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-secondary">
                      {sizeAttr.name}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setAddingAttrId(
                          addingAttrId === SIZE_ATTRIBUTE_ID
                            ? null
                            : SIZE_ATTRIBUTE_ID,
                        );
                        setNewAttrValueName('');
                        setAttrCreateError('');
                      }}
                      className="inline-flex cursor-pointer items-center gap-1 text-xs font-medium text-on-surface hover:underline"
                    >
                      <Plus aria-hidden="true" className="h-3 w-3" />
                      {msg('Add size')}
                    </button>
                  </div>
                  {addingAttrId === SIZE_ATTRIBUTE_ID && (
                    <div className="flex items-center gap-2 rounded-md border border-outline-variant bg-white p-2">
                      <input
                        type="text"
                        value={newAttrValueName}
                        onChange={(e) => setNewAttrValueName(e.target.value)}
                        placeholder={msg('Size name (e.g. XXL)')}
                        className="h-8 flex-1 rounded border border-outline-variant px-2 text-xs focus:border-primary focus:outline-none"
                      />
                      <button
                        type="button"
                        disabled={createValueMutation.isPending}
                        onClick={() =>
                          void handleCreateAttributeValue(SIZE_ATTRIBUTE_ID)
                        }
                        className="h-8 cursor-pointer rounded bg-primary px-3 text-xs text-on-primary disabled:opacity-50"
                      >
                        {msg('Add')}
                      </button>
                    </div>
                  )}
                  <div className="flex flex-wrap gap-1.5">
                    {sizeAttr.values.map((val) => {
                      const active = selectedSizeId === val.id;
                      return (
                        <button
                          key={val.id}
                          type="button"
                          onClick={() =>
                            setSelectedSizeId(active ? '' : val.id)
                          }
                          className={`cursor-pointer rounded-md border px-2.5 py-1 text-xs ${
                            active
                              ? 'border-primary bg-primary text-on-primary'
                              : 'border-outline-variant bg-white text-on-surface hover:bg-surface-container'
                          }`}
                        >
                          {val.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Color picker with swatches + inline create */}
              {colorAttr && (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-secondary">
                      {colorAttr.name}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setAddingAttrId(
                          addingAttrId === COLOR_ATTRIBUTE_ID
                            ? null
                            : COLOR_ATTRIBUTE_ID,
                        );
                        setNewAttrValueName('');
                        setAttrCreateError('');
                      }}
                      className="inline-flex cursor-pointer items-center gap-1 text-xs font-medium text-on-surface hover:underline"
                    >
                      <Plus aria-hidden="true" className="h-3 w-3" />
                      {msg('Add color')}
                    </button>
                  </div>
                  {addingAttrId === COLOR_ATTRIBUTE_ID && (
                    <div className="flex flex-wrap items-center gap-2 rounded-md border border-outline-variant bg-white p-2">
                      <input
                        type="color"
                        aria-label={msg('Pick swatch color')}
                        value={newColorHex}
                        onChange={(e) => setNewColorHex(e.target.value)}
                        className="h-8 w-9 cursor-pointer rounded border border-outline-variant bg-transparent p-0.5"
                      />
                      <input
                        type="text"
                        value={newAttrValueName}
                        onChange={(e) => setNewAttrValueName(e.target.value)}
                        placeholder={msg('Color name (e.g. Crimson red)')}
                        className="h-8 min-w-[140px] flex-1 rounded border border-outline-variant px-2 text-xs focus:border-primary focus:outline-none"
                      />
                      <button
                        type="button"
                        disabled={createValueMutation.isPending}
                        onClick={() =>
                          void handleCreateAttributeValue(COLOR_ATTRIBUTE_ID)
                        }
                        className="h-8 cursor-pointer rounded bg-primary px-3 text-xs text-on-primary disabled:opacity-50"
                      >
                        {msg('Add')}
                      </button>
                    </div>
                  )}
                  {attrCreateError && (
                    <p role="alert" className="text-xs text-error">
                      {attrCreateError}
                    </p>
                  )}
                  <div className="flex flex-wrap gap-1.5">
                    {colorAttr.values.map((val) => {
                      const active = selectedColorId === val.id;
                      return (
                        <button
                          key={val.id}
                          type="button"
                          onClick={() =>
                            setSelectedColorId(active ? '' : val.id)
                          }
                          className={`inline-flex cursor-pointer items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs ${
                            active
                              ? 'border-primary bg-primary text-on-primary'
                              : 'border-outline-variant bg-white text-on-surface hover:bg-surface-container'
                          }`}
                        >
                          {val.colorHex && (
                            <span
                              aria-hidden="true"
                              className="h-3 w-3 shrink-0 rounded-full border border-black/15"
                              style={{ backgroundColor: val.colorHex }}
                            />
                          )}
                          {val.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="grid gap-2 pt-1 sm:grid-cols-[1.2fr_1fr_auto]">
                <input
                  type="text"
                  value={newSku}
                  onChange={(e) => setNewSku(e.target.value)}
                  placeholder={msg('SKU (leave blank to auto-generate)')}
                  className="h-9 rounded-lg border border-outline-variant bg-white px-3 font-mono text-xs text-on-surface focus:border-primary focus:outline-none"
                />
                <input
                  type="text"
                  inputMode="numeric"
                  value={formatVndInput(newVariantPrice)}
                  onChange={(e) =>
                    setNewVariantPrice(stripVndInput(e.target.value))
                  }
                  placeholder={msg('Price (VND)')}
                  className="h-9 rounded-lg border border-outline-variant bg-white px-3 font-mono text-xs text-on-surface focus:border-primary focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handleQueueNewVariant}
                  className="h-9 cursor-pointer rounded-lg bg-primary px-4 text-xs font-medium text-on-primary hover:bg-primary/90"
                >
                  {msg('Add to list')}
                </button>
              </div>
              {newVariantError && (
                <p role="alert" className="text-xs text-error">
                  {newVariantError}
                </p>
              )}
            </div>
          )}

          {/* Queued new variants (unsaved) */}
          {newVariants.length > 0 && (
            <div className="space-y-2">
              {newVariants.map((nv) => (
                <div
                  key={nv.tempId}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-emerald-200 bg-emerald-50/60 px-3 py-2 text-xs"
                >
                  <div className="flex items-center gap-2">
                    <span className="rounded bg-emerald-700 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-white">
                      {msg('New')}
                    </span>
                    <span className="font-mono font-semibold text-on-surface">
                      {nv.sku}
                    </span>
                    <span className="inline-flex items-center gap-1 text-secondary">
                      {nv.colorHex && (
                        <span
                          aria-hidden="true"
                          className="h-3 w-3 rounded-full border border-black/15"
                          style={{ backgroundColor: nv.colorHex }}
                        />
                      )}
                      {[nv.colorLabel, nv.sizeLabel]
                        .filter(Boolean)
                        .join(' / ')}
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-on-surface">
                      {formatVndInput(nv.price)} ₫
                    </span>
                    <button
                      type="button"
                      aria-label={msg('Remove pending variant')}
                      onClick={() =>
                        setNewVariants((prev) =>
                          prev.filter((item) => item.tempId !== nv.tempId),
                        )
                      }
                      className="cursor-pointer text-secondary hover:text-error"
                    >
                      <X aria-hidden="true" className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Existing variants */}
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
                  disabled={isBusy}
                  onChange={(event) => {
                    const nextPrice = stripVndInput(event.target.value);
                    setVariants((current) =>
                      current.map((item, idx) =>
                        idx === index ? { ...item, price: nextPrice } : item,
                      ),
                    );
                  }}
                  className="rounded-lg border border-outline-variant bg-white px-3 py-1.5 font-mono text-xs text-on-surface"
                />
                <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-on-surface">
                  <input
                    type="checkbox"
                    checked={variant.active}
                    disabled={isBusy}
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
        </section>
      </div>

      {/* Sticky Footer: Lifecycle on left, Save/Cancel on right */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#e5e7eb] bg-surface-container-low/60 px-5 py-3.5 sm:px-6">
        <Can perform="product:write">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={isBusy}
              onClick={handleLifecycleToggle}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-outline-variant bg-white px-3 py-2 text-xs font-medium text-on-surface hover:bg-surface-container disabled:opacity-50"
            >
              {detail.status === 1 ? (
                <>
                  <Archive aria-hidden="true" className="h-3.5 w-3.5" />
                  {msg('Archive')}
                </>
              ) : (
                <>
                  <CheckCircle2 aria-hidden="true" className="h-3.5 w-3.5" />
                  {detail.status === 2 ? msg('Publish') : msg('Activate')}
                </>
              )}
            </button>

            {confirmDelete ? (
              <div
                role="alertdialog"
                aria-label={msg('Confirm product deletion')}
                className="inline-flex items-center gap-1.5 rounded-lg border border-error/40 bg-error-container/30 px-2.5 py-1.5 text-xs"
              >
                <span className="font-medium text-error">
                  {msg('Confirm delete?')}
                </span>
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={handleConfirmDelete}
                  className="cursor-pointer rounded bg-error px-2 py-0.5 font-medium text-white hover:bg-error/90 disabled:opacity-50"
                >
                  {msg('Delete')}
                </button>
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => setConfirmDelete(false)}
                  className="cursor-pointer rounded px-1.5 py-0.5 text-secondary hover:text-on-surface"
                >
                  {msg('Cancel')}
                </button>
              </div>
            ) : (
              <button
                type="button"
                disabled={isBusy}
                onClick={() => setConfirmDelete(true)}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-error/40 bg-white px-3 py-2 text-xs font-medium text-error hover:bg-error-container/30 disabled:opacity-50"
              >
                <Trash2 aria-hidden="true" className="h-3.5 w-3.5" />
                {msg('Delete product')}
              </button>
            )}
          </div>
        </Can>

        <div className="ml-auto flex items-center gap-2.5">
          <button
            type="button"
            disabled={isBusy}
            onClick={onClose}
            className="cursor-pointer rounded-lg border border-outline-variant bg-white px-4 py-2 text-xs font-medium uppercase text-secondary hover:bg-surface-container disabled:opacity-50"
          >
            {msg('Cancel')}
          </button>
          <Can perform="product:write">
            <button
              type="submit"
              disabled={isBusy}
              className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-primary px-5 py-2 text-xs font-medium uppercase text-on-primary hover:bg-primary/90 disabled:opacity-50"
            >
              {updateMutation.isPending && (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              )}
              <span>{msg('Save changes')}</span>
            </button>
          </Can>
        </div>
      </div>
    </form>
  );
}
