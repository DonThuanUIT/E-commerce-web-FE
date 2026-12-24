import { variantLabel, attributeLabel } from '../../../shared/i18n/labels.ts';
import { statusLabel } from '../../../shared/i18n/labels.ts';
import { msg } from '../../../shared/i18n/language.ts';
import React, { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  ImagePlus,
  Loader2,
  Minus,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import {
  formatDateTime,
  formatVND,
  normalizeSearchText,
} from '../../../shared/utils/formatters';
import { catalogService } from '../../catalog/services/catalogService';
import type { ProductSummary } from '../../catalog/types/catalogType';
import { useMyOrders, useOrderDetail } from '../../order/hooks/useOrders';
import type {
  OrderDetail,
  OrderItemSummary,
} from '../../order/types/orderType';
import { canRequestOrderReturn } from '../../order/utils/orderValidation';
import { productService } from '../../product/services/productService';
import type { ProductVariantDetail } from '../../product/types/product';
import { useCreateReturnRequest } from '../hooks/useReturns';
import {
  RETURN_CONDITION_OPTIONS,
  RETURN_REASON_OPTIONS,
  type ReturnRequestType,
} from '../types/returnType';
import {
  computeExchangeFinancialEstimate,
  isReturnEvidenceUrl,
  RETURN_IMAGE_BYTES_LIMIT,
  RETURN_IMAGE_LIMIT,
  RETURN_IMAGE_TYPES,
  validateReturnForm,
  type ReturnFormValidationErrors,
} from '../utils/returnValidation';
import { ProductImage } from '../../../shared/components/ProductImage';

interface ItemDraftState {
  selected: boolean;
  quantity: number;
  itemCondition: string;
  exchangeVariantId: string;
  exchangeVariantLabel: string;
  exchangeUnitPrice: number | null;
}

function buildInitialDrafts(
  order: OrderDetail,
): Record<string, ItemDraftState> {
  const autoSelect = order.items.length === 1;
  const result: Record<string, ItemDraftState> = {};

  for (const item of order.items) {
    result[item.id] = {
      selected: autoSelect,
      quantity: 1,
      itemCondition: 'INTACT',
      exchangeVariantId: '',
      exchangeVariantLabel: '',
      exchangeUnitPrice: null,
    };
  }

  return result;
}

interface ExchangeVariantPickerProps {
  orderItem: OrderItemSummary;
  selectedVariantId: string;
  onSelectVariant: (variant: ProductVariantDetail, productName: string) => void;
  onClose: () => void;
}

const ExchangeVariantPicker: React.FC<ExchangeVariantPickerProps> = ({
  orderItem,
  selectedVariantId,
  onSelectVariant,
  onClose,
}) => {
  const [searchKeyword, setSearchKeyword] = useState(orderItem.productName);
  const [selectedSlug, setSelectedSlug] = useState<string | null>(null);

  const { data: productPage, isLoading: loadingProducts } = useQuery({
    queryKey: ['returns', 'exchange-catalog'],
    queryFn: ({ signal }) =>
      catalogService.getProducts({ page: 0, size: 50, inStock: true }, signal),
    staleTime: 1000 * 60 * 5,
  });

  const matchingProducts = useMemo(() => {
    const items = productPage?.items || [];
    const normalizedQuery = normalizeSearchText(searchKeyword.trim());
    if (!normalizedQuery) return items.slice(0, 8);

    const exactOrSub = items.filter((p) =>
      normalizeSearchText(p.name).includes(normalizedQuery),
    );
    if (exactOrSub.length > 0) return exactOrSub.slice(0, 8);

    const tokens = normalizedQuery.split(/\s+/).filter(Boolean);
    return items
      .filter((p) => {
        const name = normalizeSearchText(p.name);
        return tokens.some((token) => name.includes(token));
      })
      .slice(0, 8);
  }, [productPage, searchKeyword]);

  const activeSlug = selectedSlug || matchingProducts[0]?.slug || null;

  const { data: productDetail, isLoading: loadingDetail } = useQuery({
    queryKey: ['returns', 'exchange-product', activeSlug],
    queryFn: () => productService.getProductBySlug(activeSlug!),
    enabled: Boolean(activeSlug),
    staleTime: 1000 * 60,
  });

  const availableVariants = useMemo(() => {
    if (!productDetail) return [];
    return productDetail.variants.filter(
      (v) => v.isActive && v.availableStock > 0 && v.id !== orderItem.variantId,
    );
  }, [productDetail, orderItem.variantId]);

  return (
    <div className="mt-3 min-w-0 rounded-xs bg-mist-light p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-semibold text-ink">
          {msg('Choose another variant of the same product')}
        </p>
        <button
          type="button"
          onClick={onClose}
          className="btn-text cursor-pointer text-sm"
        >
          {msg('Collapse')}
        </button>
      </div>

      <div className="relative mt-2.5">
        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-soft" />
        <input
          type="text"
          value={searchKeyword}
          onChange={(e) => {
            setSearchKeyword(e.target.value);
            setSelectedSlug(null);
          }}
          placeholder={msg('Search catalog...')}
          className="field pl-10"
        />
      </div>

      {loadingProducts ? (
        <p className="mt-3 text-sm text-ink-soft">
          {msg('Loading products...')}
        </p>
      ) : matchingProducts.length === 0 ? (
        <p className="mt-3 text-sm text-ink-soft">
          {msg('No matching products.')}
        </p>
      ) : (
        <div className="mt-3 space-y-3">
          <div className="flex flex-wrap gap-1.5">
            {matchingProducts.map((prod: ProductSummary) => {
              const active = prod.slug === activeSlug;
              return (
                <button
                  key={prod.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setSelectedSlug(prod.slug)}
                  className={`min-h-11 cursor-pointer rounded-xs border bg-white px-3 text-sm ${
                    active
                      ? 'border-wine font-semibold text-wine ring-1 ring-wine'
                      : 'border-line hover:border-ink'
                  }`}
                >
                  {prod.name}
                </button>
              );
            })}
          </div>

          {loadingDetail && (
            <p className="text-sm text-ink-soft">
              {msg('Loading variants...')}
            </p>
          )}

          {productDetail && (
            <div className="grid gap-2 sm:grid-cols-2">
              {availableVariants.length === 0 ? (
                <p className="col-span-full text-sm text-ink-soft">
                  {msg('No alternative variants available.')}
                </p>
              ) : (
                availableVariants.map((variant) => {
                  const isChosen =
                    selectedVariantId.toLowerCase() ===
                    variant.id.toLowerCase();
                  const attrText = variant.attributes
                    .map(
                      (a) =>
                        `${attributeLabel(a.attributeName)}: ${attributeLabel(a.value)}`,
                    )
                    .join(' / ');
                  const diff = variant.price - orderItem.unitPrice;

                  return (
                    <button
                      key={variant.id}
                      type="button"
                      aria-pressed={isChosen}
                      onClick={() =>
                        onSelectVariant(variant, productDetail.name)
                      }
                      className={`flex cursor-pointer items-center justify-between gap-2 rounded-xs border bg-white p-3 text-left text-sm ${
                        isChosen
                          ? 'border-wine ring-1 ring-wine'
                          : 'border-line hover:border-ink'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-ink">
                          {variant.sku}
                        </p>
                        <p className="truncate text-[13px] text-ink-soft">
                          {attrText || msg('Standard variant')}{' '}
                          {msg('• Stock:')} {variant.availableStock}
                        </p>
                        <p className="mt-0.5 text-[13px] text-ink-soft">
                          {formatVND(variant.price)}
                          {diff > 0
                            ? msg(' (+{0} surcharge)', formatVND(diff))
                            : diff < 0
                              ? msg(' (Refund {0})', formatVND(Math.abs(diff)))
                              : msg(' (Even exchange)')}
                        </p>
                      </div>
                      {isChosen && (
                        <Check className="h-4 w-4 shrink-0 text-ink" />
                      )}
                    </button>
                  );
                })
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

interface CreateReturnFormBodyProps {
  order: OrderDetail;
}

const CreateReturnFormBody: React.FC<CreateReturnFormBodyProps> = ({
  order,
}) => {
  const navigate = useNavigate();
  const createMutation = useCreateReturnRequest();

  const [type, setType] = useState<ReturnRequestType>('REFUND');
  const [itemDrafts, setItemDrafts] = useState<Record<string, ItemDraftState>>(
    () => buildInitialDrafts(order),
  );
  const [activeExchangeItemId, setActiveExchangeItemId] = useState<
    string | null
  >(null);
  const [reasonCategory, setReasonCategory] = useState('DEFECTIVE');
  const [customerNote, setCustomerNote] = useState('');
  const [imageUrls, setImageUrls] = useState<string[]>([]);
  const [imageFiles, setImageFiles] = useState<
    { name: string; size: number; url: string }[]
  >([]);
  const [readingImages, setReadingImages] = useState(false);
  const [imageFileError, setImageFileError] = useState('');
  const [bankName, setBankName] = useState('');
  const [bankAccountNumber, setBankAccountNumber] = useState('');
  const [bankAccountHolder, setBankAccountHolder] = useState('');
  const [manualRefundDiffRequired, setManualRefundDiffRequired] =
    useState(false);

  const [validationErrors, setValidationErrors] =
    useState<ReturnFormValidationErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);

  const isOrderEligible = canRequestOrderReturn(order.status.code);

  const selectedItems = useMemo(() => {
    return order.items
      .filter((item) => itemDrafts[item.id]?.selected)
      .map((item) => {
        const draft = itemDrafts[item.id];
        return {
          orderItem: item,
          draft,
        };
      });
  }, [order.items, itemDrafts]);

  const estimatedRefundAmount = useMemo(() => {
    return selectedItems.reduce(
      (sum, entry) => sum + entry.orderItem.unitPrice * entry.draft.quantity,
      0,
    );
  }, [selectedItems]);

  const exchangeEstimate = useMemo(() => {
    if (type !== 'EXCHANGE') return null;
    return computeExchangeFinancialEstimate(
      selectedItems.map(({ orderItem, draft }) => ({
        quantity: draft.quantity,
        originalUnitPrice: orderItem.unitPrice,
        exchangeUnitPrice: draft.exchangeUnitPrice,
      })),
    );
  }, [type, selectedItems]);

  const needsBankInfo =
    type === 'REFUND' ||
    Boolean(exchangeEstimate && exchangeEstimate.refundAmount > 0) ||
    (type === 'EXCHANGE' && manualRefundDiffRequired);

  const updateItemDraft = (
    orderItemId: string,
    patch: Partial<ItemDraftState>,
  ) => {
    setItemDrafts((prev) => ({
      ...prev,
      [orderItemId]: {
        ...prev[orderItemId],
        ...patch,
      },
    }));
  };

  const handleImageChange = (index: number, value: string) => {
    setImageUrls((prev) =>
      prev.map((url, idx) => (idx === index ? value : url)),
    );
  };

  const handleAddImageField = () => {
    if (imageUrls.length + imageFiles.length < RETURN_IMAGE_LIMIT) {
      setImageUrls((prev) => [...prev, '']);
    }
  };

  const handleRemoveImageField = (index: number) => {
    setImageUrls((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleImageFiles = async (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const files = Array.from(event.target.files ?? []);
    event.target.value = '';
    if (!files.length) return;

    setImageFileError('');
    if (
      imageFiles.length + imageUrls.length + files.length >
      RETURN_IMAGE_LIMIT
    ) {
      setImageFileError(msg('Attach up to {0} photos.', RETURN_IMAGE_LIMIT));
      return;
    }
    if (
      files.some(
        (file) => !RETURN_IMAGE_TYPES.includes(file.type) || file.size === 0,
      )
    ) {
      setImageFileError(msg('Choose JPEG, PNG or WebP.'));
      return;
    }
    const bytes = [...imageFiles, ...files].reduce(
      (sum, file) => sum + file.size,
      0,
    );
    if (bytes > RETURN_IMAGE_BYTES_LIMIT) {
      setImageFileError(msg('Local images cannot exceed 2 MB in total.'));
      return;
    }

    setReadingImages(true);
    try {
      const selected = await Promise.all(
        files.map(
          (file) =>
            new Promise<{ name: string; size: number; url: string }>(
              (resolve, reject) => {
                const reader = new FileReader();
                reader.onload = () => {
                  if (
                    typeof reader.result === 'string' &&
                    isReturnEvidenceUrl(reader.result)
                  ) {
                    resolve({
                      name: file.name,
                      size: file.size,
                      url: reader.result,
                    });
                  } else {
                    reject(new Error(msg('Unsupported image type.')));
                  }
                };
                reader.onerror = reader.onabort = () =>
                  reject(new Error(msg('Cannot read image.')));
                reader.readAsDataURL(file);
              },
            ),
        ),
      );
      setImageFiles((previous) => [...previous, ...selected]);
      setValidationErrors((previous) => ({
        ...previous,
        imageUrls: undefined,
      }));
    } catch {
      setImageFileError(msg('Could not read selected image. Retry.'));
    } finally {
      setReadingImages(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (readingImages || createMutation.isPending) return;
    setSubmitError(null);

    const validation = validateReturnForm({
      orderId: order.id,
      type,
      reasonCategory,
      items: selectedItems.map(({ orderItem, draft }) => ({
        orderItemId: orderItem.id,
        originalVariantId: orderItem.variantId,
        quantity: draft.quantity,
        maxQuantity: orderItem.quantity,
        itemCondition: draft.itemCondition,
        exchangeVariantId: type === 'EXCHANGE' ? draft.exchangeVariantId : null,
        originalUnitPrice: orderItem.unitPrice,
        exchangeUnitPrice: draft.exchangeUnitPrice,
      })),
      imageUrls: [...imageFiles.map((file) => file.url), ...imageUrls],
      bankName,
      bankAccountNumber,
      bankAccountHolder,
      requiresBankForRefundDiff:
        type === 'EXCHANGE' && manualRefundDiffRequired,
    });

    if (!validation.valid) {
      setValidationErrors(validation.errors);
      return;
    }

    setValidationErrors({});

    try {
      const created = await createMutation.mutateAsync({
        orderId: order.id,
        type,
        reasonCategory,
        customerNote: customerNote.trim() || undefined,
        bankName: needsBankInfo ? bankName.trim() : undefined,
        bankAccountNumber: needsBankInfo ? bankAccountNumber.trim() : undefined,
        bankAccountHolder: needsBankInfo
          ? bankAccountHolder.trim().toUpperCase()
          : undefined,
        items: selectedItems.map(({ orderItem, draft }) => ({
          orderItemId: orderItem.id,
          quantity: draft.quantity,
          itemCondition: draft.itemCondition,
          exchangeVariantId:
            type === 'EXCHANGE' ? draft.exchangeVariantId.trim() : null,
        })),
        imageUrls: validation.cleanedImageUrls,
      });

      navigate('/account/returns', {
        state: {
          createdReturnId: created.id,
          createdMessage: msg(
            'Return request submitted for order {0}.',
            order.orderCode,
          ),
        },
      });
    } catch (err) {
      setSubmitError(
        err instanceof Error
          ? err.message
          : msg('Could not submit return request.'),
      );
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="grid gap-10 xl:grid-cols-[minmax(0,1fr)_320px]"
    >
      <div className="min-w-0 space-y-8">
        {!isOrderEligible && (
          <div className="notice flex items-start gap-2.5 text-warn">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-warn" />
            <div>
              <p className="font-semibold">
                {msg('Order status: “')}
                {statusLabel(order.status)}&quot;
              </p>
              <p className="mt-1">
                {msg(
                  'Only delivered orders within the return period are eligible. Completed orders are excluded.',
                )}
              </p>
            </div>
          </div>
        )}

        {submitError && (
          <div role="alert" className="notice text-danger">
            {submitError}
          </div>
        )}

        {/* Section 1: Return Type */}
        <section className="border-t border-line pt-6">
          <h2 className="type-h3">{msg('1. Choose an option')}</h2>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <button
              type="button"
              aria-pressed={type === 'REFUND'}
              onClick={() => setType('REFUND')}
              className={`cursor-pointer rounded-xs border p-4 text-left ${
                type === 'REFUND'
                  ? 'border-wine ring-1 ring-wine'
                  : 'border-field hover:border-ink'
              }`}
            >
              <p className="font-semibold">{msg('Return & refund')}</p>
              <p className="mt-1 text-sm text-ink-soft">
                {msg('Return items for a refund.')}
              </p>
            </button>

            <button
              type="button"
              aria-pressed={type === 'EXCHANGE'}
              onClick={() => {
                setType('EXCHANGE');
                if (reasonCategory === 'DEFECTIVE') {
                  setReasonCategory('WRONG_SIZE');
                }
              }}
              className={`cursor-pointer rounded-xs border p-4 text-left ${
                type === 'EXCHANGE'
                  ? 'border-wine ring-1 ring-wine'
                  : 'border-field hover:border-ink'
              }`}
            >
              <p className="font-semibold">{msg('Exchange size or variant')}</p>
              <p className="mt-1 text-sm text-ink-soft">
                {msg('Exchange for another size or color.')}
              </p>
            </button>
          </div>
        </section>

        {/* Section 2: Items Selection */}
        <section className="border-t border-line pt-6">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="type-h3">{msg('2. Select items')}</h2>
            <span className="text-sm text-ink-soft">
              {selectedItems.length}/{order.items.length}{' '}
              {msg('items selected')}
            </span>
          </div>

          {validationErrors.items && (
            <p className="field-error">{validationErrors.items}</p>
          )}

          <div className="mt-2 divide-y divide-line border-b border-line">
            {order.items.map((item) => {
              const draft = itemDrafts[item.id];
              const exchangeErr =
                validationErrors.exchangeVariantErrors?.[item.id];

              return (
                <div key={item.id} className="py-4">
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
                    <label className="flex min-w-0 flex-1 cursor-pointer items-start gap-3">
                      <input
                        type="checkbox"
                        checked={draft.selected}
                        onChange={(e) =>
                          updateItemDraft(item.id, {
                            selected: e.target.checked,
                          })
                        }
                        className="mt-1 size-5 shrink-0 accent-wine"
                      />
                      <ProductImage
                        src={item.imageUrl}
                        alt={item.productName}
                        className="aspect-4/5 w-16 shrink-0 bg-mist object-cover"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold break-words">
                          {item.productName}
                        </p>
                        <p className="mt-0.5 text-sm text-ink-soft">
                          SKU: <span className="type-num">{item.sku}</span>
                          {item.attributesSummary
                            ? `, ${variantLabel(item.attributesSummary)}`
                            : ''}
                        </p>
                        <p className="mt-1 text-sm font-medium text-ink">
                          {formatVND(item.unitPrice)} {msg('× Purchased:')}{' '}
                          {item.quantity}
                        </p>
                      </div>
                    </label>

                    {draft.selected && (
                      <div className="flex flex-wrap items-end gap-3 pl-8 sm:pl-0">
                        <div>
                          <label className="mb-1 block text-sm text-ink-soft">
                            {msg('Quantity')}
                          </label>
                          <div className="inline-flex h-11 items-center rounded-xs border border-field">
                            <button
                              type="button"
                              onClick={() =>
                                updateItemDraft(item.id, {
                                  quantity: Math.max(1, draft.quantity - 1),
                                })
                              }
                              aria-label={msg('Decrease quantity')}
                              className="flex h-full w-11 cursor-pointer items-center justify-center hover:bg-mist-light"
                            >
                              <Minus className="size-4" />
                            </button>
                            <span className="w-8 text-center text-sm font-medium text-ink">
                              {draft.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                updateItemDraft(item.id, {
                                  quantity: Math.min(
                                    item.quantity,
                                    draft.quantity + 1,
                                  ),
                                })
                              }
                              aria-label={msg('Increase quantity')}
                              className="flex h-full w-11 cursor-pointer items-center justify-center hover:bg-mist-light"
                            >
                              <Plus className="size-4" />
                            </button>
                          </div>
                        </div>

                        <div>
                          <label
                            htmlFor={`cond-${item.id}`}
                            className="mb-1 block text-sm text-ink-soft"
                          >
                            {msg('Condition')}
                          </label>
                          <select
                            id={`cond-${item.id}`}
                            value={draft.itemCondition}
                            onChange={(e) =>
                              updateItemDraft(item.id, {
                                itemCondition: e.target.value,
                              })
                            }
                            className="field min-h-11 w-auto py-2 text-sm"
                          >
                            {RETURN_CONDITION_OPTIONS.map((opt) => (
                              <option key={opt.value} value={opt.value}>
                                {opt.label}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Exchange Variant Sub-form */}
                  {draft.selected && type === 'EXCHANGE' && (
                    <div className="mt-3 min-w-0 pl-8">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <label
                          htmlFor={`exch-${item.id}`}
                          className="text-sm font-medium text-ink"
                        >
                          {msg('Replacement variant *')}
                        </label>
                        <button
                          type="button"
                          onClick={() =>
                            setActiveExchangeItemId((prev) =>
                              prev === item.id ? null : item.id,
                            )
                          }
                          className="btn-text cursor-pointer text-sm"
                        >
                          {activeExchangeItemId === item.id
                            ? msg('Hide quick selection')
                            : msg('Choose from catalog')}
                        </button>
                      </div>

                      {draft.exchangeVariantLabel && (
                        <p className="mt-1.5 text-sm text-ok">
                          {msg('Selected:')} {draft.exchangeVariantLabel}
                        </p>
                      )}

                      <input
                        id={`exch-${item.id}`}
                        type="text"
                        value={draft.exchangeVariantId}
                        onChange={(e) =>
                          updateItemDraft(item.id, {
                            exchangeVariantId: e.target.value,
                            exchangeVariantLabel: '',
                            exchangeUnitPrice: null,
                          })
                        }
                        placeholder={msg(
                          'Enter variant UUID or choose from catalog',
                        )}
                        aria-invalid={Boolean(exchangeErr)}
                        className="field mt-2"
                      />

                      {exchangeErr && (
                        <p className="field-error">{exchangeErr}</p>
                      )}

                      {activeExchangeItemId === item.id && (
                        <ExchangeVariantPicker
                          orderItem={item}
                          selectedVariantId={draft.exchangeVariantId}
                          onSelectVariant={(variant, productName) => {
                            const attrs = variant.attributes
                              .map((a) => attributeLabel(a.value))
                              .join(' / ');
                            updateItemDraft(item.id, {
                              exchangeVariantId: variant.id,
                              exchangeVariantLabel: `${productName}, ${variant.sku}${attrs ? ` (${attrs})` : ''} (${formatVND(variant.price)})`,
                              exchangeUnitPrice: variant.price,
                            });
                            setActiveExchangeItemId(null);
                          }}
                          onClose={() => setActiveExchangeItemId(null)}
                        />
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* Section 3: Reason & Proof Images */}
        <section className="space-y-4 border-t border-line pt-6">
          <h2 className="type-h3">{msg('3. Reason & evidence')}</h2>

          <div>
            <label htmlFor="return-reason" className="field-label">
              {msg('Reason *')}
            </label>
            <select
              id="return-reason"
              value={reasonCategory}
              onChange={(e) => setReasonCategory(e.target.value)}
              aria-invalid={Boolean(validationErrors.reasonCategory)}
              className="field"
            >
              {RETURN_REASON_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
            {validationErrors.reasonCategory && (
              <p className="field-error">{validationErrors.reasonCategory}</p>
            )}
          </div>

          <div>
            <label htmlFor="return-note" className="field-label">
              {msg('Condition details (optional)')}
            </label>
            <textarea
              id="return-note"
              rows={3}
              value={customerNote}
              onChange={(e) => setCustomerNote(e.target.value)}
              placeholder={msg('e.g. Loose stitching on sleeve')}
              className="field"
            />
          </div>

          <div>
            <div className="mb-1.5 flex flex-wrap items-center justify-between gap-x-4">
              <span className="text-sm font-semibold">
                {msg('Evidence photos *')}
              </span>
              <button
                type="button"
                onClick={handleAddImageField}
                disabled={
                  readingImages ||
                  imageFiles.length + imageUrls.length >= RETURN_IMAGE_LIMIT
                }
                className="btn-text cursor-pointer text-sm disabled:cursor-not-allowed"
              >
                {msg('Add image link')}
              </button>
            </div>

            <label className="flex flex-wrap items-center gap-3 rounded-xs border border-dashed border-field p-4 text-sm font-semibold">
              <ImagePlus className="size-5" aria-hidden="true" />
              {msg('Choose photos')}
              <input
                type="file"
                accept={RETURN_IMAGE_TYPES.join(',')}
                multiple
                disabled={
                  readingImages ||
                  createMutation.isPending ||
                  imageFiles.length + imageUrls.length >= RETURN_IMAGE_LIMIT
                }
                onChange={handleImageFiles}
                className="min-h-11 max-w-full min-w-0 text-sm font-normal file:mr-3 file:min-h-11 file:cursor-pointer file:rounded-xs file:border file:border-ink file:bg-white file:px-4 file:font-semibold file:text-ink"
              />
            </label>
            <p className="my-2 text-sm text-ink-soft">
              {msg('JPEG, PNG or WebP · Up to 6 photos, 2 MB total.')}
            </p>
            {readingImages && (
              <p role="status" className="text-sm">
                {msg('Reading images…')}
              </p>
            )}
            {imageFileError && (
              <p role="alert" className="field-error mb-2">
                {imageFileError}
              </p>
            )}
            {imageFiles.length > 0 && (
              <ul className="mb-3 flex flex-wrap gap-3">
                {imageFiles.map((file, index) => (
                  <li key={index} className="grid w-28 gap-1 text-sm">
                    <img
                      src={file.url}
                      alt={file.name}
                      className="aspect-4/5 w-full bg-mist object-cover"
                    />
                    <span className="truncate" title={file.name}>
                      {file.name}
                    </span>
                    <button
                      type="button"
                      aria-label={msg('Remove photo {0}', file.name)}
                      disabled={readingImages || createMutation.isPending}
                      className="btn-text w-fit cursor-pointer text-danger disabled:cursor-not-allowed"
                      onClick={() => {
                        setImageFiles((previous) =>
                          previous.filter((_, i) => i !== index),
                        );
                        setImageFileError('');
                      }}
                    >
                      {msg('Remove')}
                    </button>
                  </li>
                ))}
              </ul>
            )}
            <div className="space-y-2">
              {imageUrls.map((url, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <input
                    type="url"
                    aria-label={msg('Image URL {0}', idx + 1)}
                    value={url}
                    onChange={(e) => handleImageChange(idx, e.target.value)}
                    placeholder="https://images.unsplash.com/..."
                    className="field min-w-0 flex-1"
                  />
                  <button
                    type="button"
                    onClick={() => handleRemoveImageField(idx)}
                    aria-label={msg('Remove image')}
                    className="btn-icon hover:text-danger"
                  >
                    <Trash2 aria-hidden="true" className="size-5" />
                  </button>
                </div>
              ))}
            </div>

            {validationErrors.imageUrls && (
              <p className="field-error">{validationErrors.imageUrls}</p>
            )}

            {/* Previews */}
            {imageUrls.some((u) => /^https?:\/\/\S+$/i.test(u.trim())) && (
              <div className="mt-3 flex flex-wrap gap-2">
                {imageUrls
                  .map((u) => u.trim())
                  .filter((u) => /^https?:\/\/\S+$/i.test(u))
                  .map((url, idx) => (
                    <img
                      key={`${url}-${idx}`}
                      src={url}
                      alt={msg('Preview {0}', idx + 1)}
                      className="aspect-4/5 w-16 bg-mist object-cover"
                    />
                  ))}
              </div>
            )}
          </div>
        </section>

        {/* Section 4: Bank Info */}
        {type === 'EXCHANGE' &&
          exchangeEstimate &&
          !exchangeEstimate.knownPricesForAllItems && (
            <label className="flex min-h-11 cursor-pointer items-center gap-3 rounded-xs bg-mist-light p-4 text-sm">
              <input
                type="checkbox"
                checked={manualRefundDiffRequired}
                onChange={(e) => setManualRefundDiffRequired(e.target.checked)}
                className="size-5 shrink-0 accent-wine"
              />
              {msg(
                'Manually entered replacement costs less. Enter bank details for the difference.',
              )}
            </label>
          )}

        {needsBankInfo && (
          <section className="space-y-4 border-t border-line pt-6">
            <div>
              <h2 className="type-h3">{msg('4. Refund bank details')}</h2>
              <p className="mt-1 text-sm text-ink-soft">
                {msg('ATELIER will send refunds by bank transfer.')}
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="bank-name" className="field-label">
                  {msg('Bank *')}
                </label>
                <input
                  id="bank-name"
                  type="text"
                  value={bankName}
                  onChange={(e) => setBankName(e.target.value)}
                  placeholder="Vietcombank / Techcombank / ACB..."
                  aria-invalid={Boolean(validationErrors.bankName)}
                  className="field"
                />
                {validationErrors.bankName && (
                  <p className="field-error">{validationErrors.bankName}</p>
                )}
              </div>

              <div>
                <label htmlFor="bank-account" className="field-label">
                  {msg('Account number *')}
                </label>
                <input
                  id="bank-account"
                  type="text"
                  value={bankAccountNumber}
                  onChange={(e) => setBankAccountNumber(e.target.value)}
                  placeholder={msg('Enter your exact account number')}
                  aria-invalid={Boolean(validationErrors.bankAccountNumber)}
                  className="field"
                />
                {validationErrors.bankAccountNumber && (
                  <p className="field-error">
                    {validationErrors.bankAccountNumber}
                  </p>
                )}
              </div>
            </div>

            <div>
              <label htmlFor="bank-holder" className="field-label">
                {msg('Account holder *')}
              </label>
              <input
                id="bank-holder"
                type="text"
                value={bankAccountHolder}
                onChange={(e) => setBankAccountHolder(e.target.value)}
                placeholder="NGUYEN VAN A"
                aria-invalid={Boolean(validationErrors.bankAccountHolder)}
                className="field"
              />
              {validationErrors.bankAccountHolder && (
                <p className="field-error">
                  {validationErrors.bankAccountHolder}
                </p>
              )}
            </div>
          </section>
        )}
      </div>

      {/* Right Summary Column */}
      <aside className="min-w-0">
        <div className="space-y-4 bg-mist-light p-5 lg:p-6 xl:sticky xl:top-28">
          <p className="type-h3">{msg('Request summary')}</p>

          <div className="space-y-2 border-b border-line pb-4 text-sm">
            <div className="flex justify-between gap-4">
              <span className="text-ink-soft">{msg('Order number')}</span>
              <span className="type-num text-right font-semibold break-all">
                {order.orderCode}
              </span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-ink-soft">{msg('Order date')}</span>
              <span className="text-ink">{formatDateTime(order.placedAt)}</span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-ink-soft">{msg('Method')}</span>
              <span className="font-medium text-ink">
                {type === 'EXCHANGE' ? msg('Exchange') : msg('Refund')}
              </span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-ink-soft">{msg('Selected products')}</span>
              <span className="font-medium text-ink">
                {selectedItems.reduce((sum, i) => sum + i.draft.quantity, 0)}{' '}
                {msg('items')}
              </span>
            </div>
          </div>

          {type === 'REFUND' ? (
            <div className="flex items-center justify-between text-sm">
              <span className="font-medium text-ink">
                {msg('Estimated refund')}
              </span>
              <span className="type-num text-lg font-semibold text-ok">
                {formatVND(estimatedRefundAmount)}
              </span>
            </div>
          ) : exchangeEstimate && exchangeEstimate.knownPricesForAllItems ? (
            <div className="space-y-1.5 text-sm">
              {exchangeEstimate.refundAmount > 0 && (
                <div className="flex items-center justify-between">
                  <span className="font-medium text-ink">
                    {msg('Refund difference')}
                  </span>
                  <span className="type-num text-lg font-semibold text-ok">
                    {formatVND(exchangeEstimate.refundAmount)}
                  </span>
                </div>
              )}
              {exchangeEstimate.surchargeAmount > 0 && (
                <div className="flex items-center justify-between">
                  <span className="font-medium text-ink">
                    {msg('Surcharge on delivery')}
                  </span>
                  <span className="font-semibold text-ink">
                    {formatVND(exchangeEstimate.surchargeAmount)}
                  </span>
                </div>
              )}
              {exchangeEstimate.refundAmount === 0 &&
                exchangeEstimate.surchargeAmount === 0 && (
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-ink">
                      {msg('Difference')}
                    </span>
                    <span className="font-semibold text-ink">
                      {msg('Even exchange')}
                    </span>
                  </div>
                )}
            </div>
          ) : (
            <p className="text-sm text-ink-soft">
              {msg(
                'The refund or surcharge will be calculated from replacement prices at submission.',
              )}
            </p>
          )}

          <button
            type="submit"
            disabled={
              readingImages || createMutation.isPending || !isOrderEligible
            }
            className="btn btn-primary w-full"
          >
            {createMutation.isPending && (
              <Loader2 className="size-4 motion-safe:animate-spin" />
            )}
            {createMutation.isPending
              ? msg('Submitting…')
              : msg('Submit return')}
          </button>

          <p className="text-sm leading-5 text-ink-soft">
            {msg(
              'Only delivered orders within the return period qualify. Do not exceed purchased quantities.',
            )}
          </p>
        </div>
      </aside>
    </form>
  );
};

/**
 * Customer Return / Exchange Request Creation View (US-24).
 * Works both on `/account/orders/:orderId/return` and `/account/returns/new`.
 */
export const CreateReturnForm: React.FC = () => {
  const { orderId: routeOrderId } = useParams<{ orderId?: string }>();
  const { data: myOrders = [], isLoading: loadingOrders } = useMyOrders();

  const eligibleOrders = useMemo(
    () => myOrders.filter((o) => canRequestOrderReturn(o.status.code)),
    [myOrders],
  );

  const [selectedOrderId, setSelectedOrderId] = useState(routeOrderId || '');
  const activeOrderId =
    routeOrderId || selectedOrderId || eligibleOrders[0]?.id || '';

  const {
    data: orderDetail,
    isLoading: loadingOrderDetail,
    isError: orderDetailError,
    error: orderDetailErrorObj,
  } = useOrderDetail(activeOrderId || undefined);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <Link
          to={
            routeOrderId
              ? `/account/orders/${routeOrderId}`
              : '/account/returns'
          }
          className="btn-text inline-flex items-center gap-2 text-sm"
        >
          <ArrowLeft aria-hidden="true" className="size-4" />
          {msg('Back')}
        </Link>

        <h1 className="type-h1 mt-3">{msg('Request a return or refund')}</h1>
        <p className="mt-2 text-ink-soft">
          {msg('Provide product details, photos and a reason.')}
        </p>
      </div>

      {/* Order Picker (only when opened via /account/returns/new) */}
      {!routeOrderId && (
        <div>
          <label htmlFor="return-order-select" className="field-label">
            {msg('Select an eligible order')}
          </label>

          {loadingOrders ? (
            <div className="h-13 animate-pulse bg-mist-light" />
          ) : eligibleOrders.length === 0 ? (
            <div className="notice text-ink-soft">
              {msg('You have no orders marked')}{' '}
              <span className="font-semibold text-ink">{msg('Delivered')}</span>{' '}
              {msg('within the return period.')}{' '}
              <Link
                to="/account/orders"
                className="font-medium text-ink underline underline-offset-4"
              >
                {msg('Check order history')}
              </Link>
              .
            </div>
          ) : (
            <select
              id="return-order-select"
              value={activeOrderId}
              onChange={(e) => setSelectedOrderId(e.target.value)}
              className="field max-w-2xl"
            >
              {eligibleOrders.map((ord) => (
                <option key={ord.id} value={ord.id}>
                  {ord.orderCode} • {formatDateTime(ord.placedAt)} •{' '}
                  {formatVND(ord.grandTotal)} ({statusLabel(ord.status)})
                </option>
              ))}
            </select>
          )}
        </div>
      )}

      {/* Detail Loader */}
      {activeOrderId && loadingOrderDetail && (
        <div className="h-64 animate-pulse bg-mist-light" />
      )}

      {activeOrderId && orderDetailError && (
        <div className="notice text-danger">
          {orderDetailErrorObj instanceof Error
            ? orderDetailErrorObj.message
            : msg('Could not load order details.')}
        </div>
      )}

      {orderDetail && (
        <CreateReturnFormBody key={orderDetail.id} order={orderDetail} />
      )}
    </div>
  );
};
