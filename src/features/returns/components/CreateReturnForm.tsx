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

const FALLBACK_IMAGE =
  'https://images.unsplash.com/photo-1581655353564-df123a1eb820?auto=format&fit=crop&w=400&q=80';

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
    <div className="mt-3 rounded-md border border-[#d4d4d8] bg-[#fafafa] p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-semibold text-black">
          {msg('Choose another variant of the same product')}
        </p>
        <button
          type="button"
          onClick={onClose}
          className="text-xs font-medium text-[#71717a] underline hover:text-black"
        >
          {msg('Collapse')}
        </button>
      </div>

      <div className="relative mt-2.5">
        <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#71717a]" />
        <input
          type="text"
          value={searchKeyword}
          onChange={(e) => {
            setSearchKeyword(e.target.value);
            setSelectedSlug(null);
          }}
          placeholder={msg('Search catalog...')}
          className="h-9 w-full rounded border border-[#eaeaea] bg-white pr-3 pl-8 text-xs text-black focus:border-black focus:outline-none"
        />
      </div>

      {loadingProducts ? (
        <p className="mt-3 text-xs text-[#71717a]">
          {msg('Loading products...')}
        </p>
      ) : matchingProducts.length === 0 ? (
        <p className="mt-3 text-xs text-[#71717a]">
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
                  onClick={() => setSelectedSlug(prod.slug)}
                  className={`rounded border px-2.5 py-1 text-[11px] font-medium transition ${
                    active
                      ? 'border-black bg-black text-white'
                      : 'border-[#eaeaea] bg-white text-[#52525b] hover:border-black hover:text-black'
                  }`}
                >
                  {prod.name}
                </button>
              );
            })}
          </div>

          {loadingDetail && (
            <p className="text-xs text-[#71717a]">
              {msg('Loading variants...')}
            </p>
          )}

          {productDetail && (
            <div className="grid gap-2 sm:grid-cols-2">
              {availableVariants.length === 0 ? (
                <p className="col-span-full text-xs text-[#71717a]">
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
                      onClick={() =>
                        onSelectVariant(variant, productDetail.name)
                      }
                      className={`flex items-center justify-between gap-2 rounded border p-2.5 text-left text-xs transition ${
                        isChosen
                          ? 'border-black bg-white ring-1 ring-black'
                          : 'border-[#eaeaea] bg-white hover:border-black'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-black">
                          {variant.sku}
                        </p>
                        <p className="truncate text-[11px] text-[#52525b]">
                          {attrText || msg('Standard variant')}{' '}
                          {msg('• Stock:')} {variant.availableStock}
                        </p>
                        <p className="mt-0.5 text-[11px] text-[#71717a]">
                          {formatVND(variant.price)}
                          {diff > 0
                            ? msg(' (+{0} surcharge)', formatVND(diff))
                            : diff < 0
                              ? msg(' (Refund {0})', formatVND(Math.abs(diff)))
                              : msg(' (Even exchange)')}
                        </p>
                      </div>
                      {isChosen && (
                        <Check className="h-4 w-4 shrink-0 text-black" />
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
    <form onSubmit={handleSubmit} className="grid gap-8 lg:grid-cols-12">
      <div className="space-y-6 lg:col-span-8">
        {!isOrderEligible && (
          <div className="flex items-start gap-2.5 rounded-md border border-amber-300 bg-amber-50 p-4 text-xs text-amber-900">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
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
          <div className="rounded-md border border-rose-200 bg-rose-50 p-4 text-xs text-rose-800">
            {submitError}
          </div>
        )}

        {/* Section 1: Return Type */}
        <section className="rounded-md border border-[#eaeaea] bg-white p-5">
          <h2 className="text-xs font-semibold tracking-[0.08em] text-[#71717a] uppercase">
            {msg('1. Choose an option')}
          </h2>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => setType('REFUND')}
              className={`rounded-md border p-4 text-left transition ${
                type === 'REFUND'
                  ? 'border-black bg-black text-white'
                  : 'border-[#eaeaea] bg-white text-black hover:border-black'
              }`}
            >
              <p className="text-sm font-medium">{msg('Return & refund')}</p>
              <p
                className={`mt-1 text-xs ${
                  type === 'REFUND' ? 'text-white/75' : 'text-[#71717a]'
                }`}
              >
                {msg('Return items for a refund.')}
              </p>
            </button>

            <button
              type="button"
              onClick={() => {
                setType('EXCHANGE');
                if (reasonCategory === 'DEFECTIVE') {
                  setReasonCategory('WRONG_SIZE');
                }
              }}
              className={`rounded-md border p-4 text-left transition ${
                type === 'EXCHANGE'
                  ? 'border-black bg-black text-white'
                  : 'border-[#eaeaea] bg-white text-black hover:border-black'
              }`}
            >
              <p className="text-sm font-medium">
                {msg('Exchange size or variant')}
              </p>
              <p
                className={`mt-1 text-xs ${
                  type === 'EXCHANGE' ? 'text-white/75' : 'text-[#71717a]'
                }`}
              >
                {msg('Exchange for another size or color.')}
              </p>
            </button>
          </div>
        </section>

        {/* Section 2: Items Selection */}
        <section className="rounded-md border border-[#eaeaea] bg-white p-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-xs font-semibold tracking-[0.08em] text-[#71717a] uppercase">
              {msg('2. Select items')}
            </h2>
            <span className="text-xs text-[#71717a]">
              {selectedItems.length}/{order.items.length}{' '}
              {msg('items selected')}
            </span>
          </div>

          {validationErrors.items && (
            <p className="mt-2 text-xs text-rose-700">
              {validationErrors.items}
            </p>
          )}

          <div className="mt-4 divide-y divide-[#eaeaea] rounded-md border border-[#eaeaea]">
            {order.items.map((item) => {
              const draft = itemDrafts[item.id];
              const exchangeErr =
                validationErrors.exchangeVariantErrors?.[item.id];

              return (
                <div key={item.id} className="p-4">
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
                    <label className="flex flex-1 cursor-pointer items-start gap-3">
                      <input
                        type="checkbox"
                        checked={draft.selected}
                        onChange={(e) =>
                          updateItemDraft(item.id, {
                            selected: e.target.checked,
                          })
                        }
                        className="mt-1 h-4 w-4 accent-black"
                      />
                      <img
                        src={item.imageUrl || FALLBACK_IMAGE}
                        alt={item.productName}
                        className="h-16 w-14 shrink-0 rounded bg-[#fafafa] object-cover"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium text-black">
                          {item.productName}
                        </p>
                        <p className="mt-0.5 text-xs text-[#71717a]">
                          SKU: {item.sku}
                          {item.attributesSummary
                            ? ` • ${variantLabel(item.attributesSummary)}`
                            : ''}
                        </p>
                        <p className="mt-1 text-xs font-medium text-black">
                          {formatVND(item.unitPrice)} {msg('× Purchased:')}{' '}
                          {item.quantity}
                        </p>
                      </div>
                    </label>

                    {draft.selected && (
                      <div className="flex flex-wrap items-center gap-3 pl-7 sm:pl-0">
                        <div>
                          <label className="mb-1 block text-[11px] text-[#71717a]">
                            {msg('Quantity')}
                          </label>
                          <div className="inline-flex h-8 items-center rounded border border-[#eaeaea]">
                            <button
                              type="button"
                              onClick={() =>
                                updateItemDraft(item.id, {
                                  quantity: Math.max(1, draft.quantity - 1),
                                })
                              }
                              aria-label={msg('Decrease quantity')}
                              className="flex h-full w-8 items-center justify-center text-black hover:bg-[#fafafa]"
                            >
                              <Minus className="h-3 w-3" />
                            </button>
                            <span className="w-8 text-center text-xs font-medium text-black">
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
                              className="flex h-full w-8 items-center justify-center text-black hover:bg-[#fafafa]"
                            >
                              <Plus className="h-3 w-3" />
                            </button>
                          </div>
                        </div>

                        <div>
                          <label
                            htmlFor={`cond-${item.id}`}
                            className="mb-1 block text-[11px] text-[#71717a]"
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
                            className="h-8 rounded border border-[#eaeaea] bg-white px-2.5 text-xs text-black focus:border-black focus:outline-none"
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
                    <div className="mt-3 border-t border-[#eaeaea] pt-3 pl-7">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <label
                          htmlFor={`exch-${item.id}`}
                          className="text-xs font-medium text-black"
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
                          className="text-xs font-medium text-black underline underline-offset-4 hover:text-[#52525b]"
                        >
                          {activeExchangeItemId === item.id
                            ? msg('Hide quick selection')
                            : msg('Choose from catalog')}
                        </button>
                      </div>

                      {draft.exchangeVariantLabel && (
                        <p className="mt-1.5 text-xs text-emerald-700">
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
                        className="mt-2 h-9 w-full rounded border border-[#eaeaea] bg-white px-3 text-xs text-black focus:border-black focus:outline-none"
                      />

                      {exchangeErr && (
                        <p className="mt-1 text-xs text-rose-700">
                          {exchangeErr}
                        </p>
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
                              exchangeVariantLabel: `${productName} — ${variant.sku}${attrs ? ` (${attrs})` : ''} (${formatVND(variant.price)})`,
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
        <section className="rounded-md border border-[#eaeaea] bg-white p-5 space-y-4">
          <h2 className="text-xs font-semibold tracking-[0.08em] text-[#71717a] uppercase">
            {msg('3. Reason & evidence')}
          </h2>

          <div>
            <label
              htmlFor="return-reason"
              className="mb-1.5 block text-xs font-medium text-black"
            >
              {msg('Reason *')}
            </label>
            <select
              id="return-reason"
              value={reasonCategory}
              onChange={(e) => setReasonCategory(e.target.value)}
              className="h-10 w-full rounded-md border border-[#eaeaea] bg-white px-3 text-xs text-black focus:border-black focus:outline-none"
            >
              {RETURN_REASON_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
            {validationErrors.reasonCategory && (
              <p className="mt-1 text-xs text-rose-700">
                {validationErrors.reasonCategory}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="return-note"
              className="mb-1.5 block text-xs font-medium text-black"
            >
              {msg('Condition details (optional)')}
            </label>
            <textarea
              id="return-note"
              rows={3}
              value={customerNote}
              onChange={(e) => setCustomerNote(e.target.value)}
              placeholder={msg('e.g. Loose stitching on sleeve')}
              className="w-full rounded-md border border-[#eaeaea] p-3 text-xs text-black focus:border-black focus:outline-none"
            />
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <span className="text-xs font-medium text-black">
                {msg('Evidence photos *')}
              </span>
              <button
                type="button"
                onClick={handleAddImageField}
                disabled={
                  readingImages ||
                  imageFiles.length + imageUrls.length >= RETURN_IMAGE_LIMIT
                }
                className="inline-flex items-center gap-1 text-xs font-medium text-black underline underline-offset-4 hover:text-[#52525b]"
              >
                {msg('Add image link')}
              </button>
            </div>

            <label className="flex flex-wrap items-center gap-2 rounded-md border border-dashed border-[#eaeaea] p-3 text-xs font-medium text-black">
              <ImagePlus className="h-4 w-4" aria-hidden="true" />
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
                className="min-w-0 max-w-full text-xs"
              />
            </label>
            <p className="my-2 text-xs text-[#71717a]">
              {msg('JPEG, PNG or WebP · Up to 6 photos, 2 MB total.')}
            </p>
            {readingImages && (
              <p role="status" className="text-xs">
                {msg('Reading images…')}
              </p>
            )}
            {imageFileError && (
              <p role="alert" className="mb-2 text-xs text-rose-700">
                {imageFileError}
              </p>
            )}
            {imageFiles.length > 0 && (
              <ul className="mb-3 flex flex-wrap gap-3">
                {imageFiles.map((file, index) => (
                  <li key={index} className="grid w-28 gap-1 text-xs">
                    <img
                      src={file.url}
                      alt={file.name}
                      className="h-20 w-full rounded border border-[#eaeaea] object-cover"
                    />
                    <span className="truncate" title={file.name}>
                      {file.name}
                    </span>
                    <button
                      type="button"
                      aria-label={msg('Remove photo {0}', file.name)}
                      disabled={readingImages || createMutation.isPending}
                      className="w-fit text-rose-700 underline"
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
                    className="h-10 flex-1 rounded-md border border-[#eaeaea] px-3 text-xs text-black focus:border-black focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => handleRemoveImageField(idx)}
                    aria-label={msg('Remove image')}
                    className="flex h-10 w-10 items-center justify-center rounded-md border border-[#eaeaea] text-[#71717a] hover:border-rose-300 hover:text-rose-700"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>

            {validationErrors.imageUrls && (
              <p className="mt-1.5 text-xs text-rose-700">
                {validationErrors.imageUrls}
              </p>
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
                      className="h-16 w-16 rounded border border-[#eaeaea] object-cover"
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
            <label className="flex cursor-pointer items-center gap-2 rounded-md border border-[#eaeaea] bg-[#fafafa] p-3.5 text-xs text-[#333333]">
              <input
                type="checkbox"
                checked={manualRefundDiffRequired}
                onChange={(e) => setManualRefundDiffRequired(e.target.checked)}
                className="h-4 w-4 accent-black"
              />
              {msg(
                'Manually entered replacement costs less. Enter bank details for the difference.',
              )}
            </label>
          )}

        {needsBankInfo && (
          <section className="rounded-md border border-[#eaeaea] bg-white p-5 space-y-4">
            <div>
              <h2 className="text-xs font-semibold tracking-[0.08em] text-[#71717a] uppercase">
                {msg('4. Refund bank details')}
              </h2>
              <p className="mt-1 text-xs text-[#71717a]">
                {msg('ATELIER will send refunds by bank transfer.')}
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="bank-name"
                  className="mb-1.5 block text-xs font-medium text-black"
                >
                  {msg('Bank *')}
                </label>
                <input
                  id="bank-name"
                  type="text"
                  value={bankName}
                  onChange={(e) => setBankName(e.target.value)}
                  placeholder="Vietcombank / Techcombank / ACB..."
                  className="h-10 w-full rounded-md border border-[#eaeaea] px-3 text-xs text-black focus:border-black focus:outline-none"
                />
                {validationErrors.bankName && (
                  <p className="mt-1 text-xs text-rose-700">
                    {validationErrors.bankName}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="bank-account"
                  className="mb-1.5 block text-xs font-medium text-black"
                >
                  {msg('Account number *')}
                </label>
                <input
                  id="bank-account"
                  type="text"
                  value={bankAccountNumber}
                  onChange={(e) => setBankAccountNumber(e.target.value)}
                  placeholder={msg('Enter your exact account number')}
                  className="h-10 w-full rounded-md border border-[#eaeaea] px-3 text-xs text-black focus:border-black focus:outline-none"
                />
                {validationErrors.bankAccountNumber && (
                  <p className="mt-1 text-xs text-rose-700">
                    {validationErrors.bankAccountNumber}
                  </p>
                )}
              </div>
            </div>

            <div>
              <label
                htmlFor="bank-holder"
                className="mb-1.5 block text-xs font-medium text-black"
              >
                {msg('Account holder *')}
              </label>
              <input
                id="bank-holder"
                type="text"
                value={bankAccountHolder}
                onChange={(e) => setBankAccountHolder(e.target.value)}
                placeholder="NGUYEN VAN A"
                className="h-10 w-full rounded-md border border-[#eaeaea] px-3 text-xs text-black uppercase focus:border-black focus:outline-none"
              />
              {validationErrors.bankAccountHolder && (
                <p className="mt-1 text-xs text-rose-700">
                  {validationErrors.bankAccountHolder}
                </p>
              )}
            </div>
          </section>
        )}
      </div>

      {/* Right Summary Column */}
      <aside className="lg:col-span-4">
        <div className="sticky top-24 space-y-4 rounded-md border border-[#eaeaea] bg-[#fafafa] p-5">
          <p className="text-[11px] font-semibold tracking-[0.08em] text-[#71717a] uppercase">
            {msg('REQUEST SUMMARY')}
          </p>

          <div className="space-y-2 border-b border-[#eaeaea] pb-4 text-xs">
            <div className="flex justify-between">
              <span className="text-[#71717a]">{msg('Order number')}</span>
              <span className="font-semibold text-black">
                {order.orderCode}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#71717a]">{msg('Order date')}</span>
              <span className="text-black">
                {formatDateTime(order.placedAt)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#71717a]">{msg('Method')}</span>
              <span className="font-medium text-black">
                {type === 'EXCHANGE' ? msg('Exchange') : msg('Refund')}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#71717a]">{msg('Selected products')}</span>
              <span className="font-medium text-black">
                {selectedItems.reduce((sum, i) => sum + i.draft.quantity, 0)}{' '}
                {msg('items')}
              </span>
            </div>
          </div>

          {type === 'REFUND' ? (
            <div className="flex items-center justify-between text-sm">
              <span className="font-medium text-black">
                {msg('Estimated refund')}
              </span>
              <span className="font-semibold text-emerald-700">
                {formatVND(estimatedRefundAmount)}
              </span>
            </div>
          ) : exchangeEstimate && exchangeEstimate.knownPricesForAllItems ? (
            <div className="space-y-1.5 text-sm">
              {exchangeEstimate.refundAmount > 0 && (
                <div className="flex items-center justify-between">
                  <span className="font-medium text-black">
                    {msg('Refund difference')}
                  </span>
                  <span className="font-semibold text-emerald-700">
                    {formatVND(exchangeEstimate.refundAmount)}
                  </span>
                </div>
              )}
              {exchangeEstimate.surchargeAmount > 0 && (
                <div className="flex items-center justify-between">
                  <span className="font-medium text-black">
                    {msg('Surcharge on delivery')}
                  </span>
                  <span className="font-semibold text-black">
                    {formatVND(exchangeEstimate.surchargeAmount)}
                  </span>
                </div>
              )}
              {exchangeEstimate.refundAmount === 0 &&
                exchangeEstimate.surchargeAmount === 0 && (
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-black">
                      {msg('Difference')}
                    </span>
                    <span className="font-semibold text-black">
                      {msg('Even exchange')}
                    </span>
                  </div>
                )}
            </div>
          ) : (
            <p className="text-xs text-[#71717a]">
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
            className="flex h-11 w-full items-center justify-center gap-2 rounded-md bg-black px-5 text-xs font-medium tracking-[0.08em] text-white uppercase transition hover:bg-[#222222] disabled:cursor-not-allowed disabled:bg-[#d4d4d8] disabled:text-[#71717a]"
          >
            {createMutation.isPending && (
              <Loader2 className="h-4 w-4 animate-spin" />
            )}
            {createMutation.isPending
              ? msg('Submitting...')
              : msg('Submit return')}
          </button>

          <p className="text-[11px] leading-relaxed text-[#71717a]">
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
      <div className="border-b border-[#eaeaea] pb-5">
        <Link
          to={
            routeOrderId
              ? `/account/orders/${routeOrderId}`
              : '/account/returns'
          }
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#71717a] hover:text-black"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          {msg('Back')}
        </Link>

        <h1 className="mt-3 text-2xl font-medium tracking-tight text-black">
          {msg('Request return or refund')}
        </h1>
        <p className="mt-1 text-xs text-[#71717a]">
          {msg('Provide product details, photos and a reason.')}
        </p>
      </div>

      {/* Order Picker (only when opened via /account/returns/new) */}
      {!routeOrderId && (
        <div className="rounded-md border border-[#eaeaea] bg-white p-5">
          <label
            htmlFor="return-order-select"
            className="mb-1.5 block text-xs font-semibold tracking-[0.06em] text-[#71717a] uppercase"
          >
            {msg('Select an eligible order')}
          </label>

          {loadingOrders ? (
            <div className="h-10 animate-pulse rounded bg-[#fafafa]" />
          ) : eligibleOrders.length === 0 ? (
            <div className="rounded border border-[#eaeaea] bg-[#fafafa] p-4 text-xs text-[#52525b]">
              {msg('You have no orders marked')}{' '}
              <span className="font-semibold text-black">
                {msg('Delivered')}
              </span>{' '}
              {msg('within the return period.')}{' '}
              <Link
                to="/account/orders"
                className="font-medium text-black underline underline-offset-4"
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
              className="h-10 w-full rounded-md border border-[#eaeaea] bg-white px-3 text-xs text-black focus:border-black focus:outline-none"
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
        <div className="h-64 animate-pulse rounded-md border border-[#eaeaea] bg-[#fafafa]" />
      )}

      {activeOrderId && orderDetailError && (
        <div className="rounded-md border border-rose-200 bg-rose-50 p-5 text-xs text-rose-800">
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
