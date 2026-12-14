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

const ELIGIBLE_ORDER_STATUSES = new Set(['DELIVERED', 'COMPLETED']);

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
          Chọn biến thể mới cùng sản phẩm để đổi
        </p>
        <button
          type="button"
          onClick={onClose}
          className="text-xs font-medium text-[#71717a] underline hover:text-black"
        >
          Thu gọn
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
          placeholder="Tìm tên sản phẩm trong catalog..."
          className="h-9 w-full rounded border border-[#eaeaea] bg-white pr-3 pl-8 text-xs text-black focus:border-black focus:outline-none"
        />
      </div>

      {loadingProducts ? (
        <p className="mt-3 text-xs text-[#71717a]">
          Đang tải danh sách sản phẩm...
        </p>
      ) : matchingProducts.length === 0 ? (
        <p className="mt-3 text-xs text-[#71717a]">
          Không tìm thấy sản phẩm khớp từ khoá. Bạn vẫn có thể dán trực tiếp
          UUID biến thể ở ô bên dưới.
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
            <p className="text-xs text-[#71717a]">Đang tải các biến thể...</p>
          )}

          {productDetail && (
            <div className="grid gap-2 sm:grid-cols-2">
              {availableVariants.length === 0 ? (
                <p className="col-span-full text-xs text-[#71717a]">
                  Không còn biến thể nào khác đang còn tồn kho cho sản phẩm này.
                </p>
              ) : (
                availableVariants.map((variant) => {
                  const isChosen =
                    selectedVariantId.toLowerCase() ===
                    variant.id.toLowerCase();
                  const attrText = variant.attributes
                    .map((a) => `${a.attributeName}: ${a.value}`)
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
                          {attrText || 'Biến thể tiêu chuẩn'} • Tồn:{' '}
                          {variant.availableStock}
                        </p>
                        <p className="mt-0.5 text-[11px] text-[#71717a]">
                          {formatVND(variant.price)}
                          {diff > 0
                            ? ` (+${formatVND(diff)} phụ thu)`
                            : diff < 0
                              ? ` (Hoàn ${formatVND(Math.abs(diff))})`
                              : ' (Ngang giá)'}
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

  const isOrderEligible = ELIGIBLE_ORDER_STATUSES.has(
    order.status.code.toUpperCase(),
  );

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
      setImageFileError(`Chỉ được đính kèm tối đa ${RETURN_IMAGE_LIMIT} ảnh.`);
      return;
    }
    if (
      files.some(
        (file) => !RETURN_IMAGE_TYPES.includes(file.type) || file.size === 0,
      )
    ) {
      setImageFileError('Vui lòng chọn ảnh JPEG, PNG hoặc WebP.');
      return;
    }
    const bytes = [...imageFiles, ...files].reduce(
      (sum, file) => sum + file.size,
      0,
    );
    if (bytes > RETURN_IMAGE_BYTES_LIMIT) {
      setImageFileError(
        'Tổng dung lượng ảnh chọn từ thiết bị không được vượt quá 2 MB.',
      );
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
                    reject(new Error('Định dạng ảnh không được hỗ trợ.'));
                  }
                };
                reader.onerror = reader.onabort = () =>
                  reject(new Error('Không thể đọc ảnh.'));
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
      setImageFileError('Không thể đọc ảnh đã chọn. Vui lòng thử lại.');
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
          createdMessage: `Đã gửi yêu cầu đổi trả cho đơn hàng ${order.orderCode} thành công.`,
        },
      });
    } catch (err) {
      setSubmitError(
        err instanceof Error
          ? err.message
          : 'Không thể gửi yêu cầu đổi trả. Vui lòng kiểm tra lại thông tin.',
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
                Đơn hàng đang ở trạng thái &quot;{order.status.name}&quot;
              </p>
              <p className="mt-1">
                Hệ thống chỉ cho phép tạo yêu cầu đổi trả sau khi đơn hàng ở
                trạng thái Đã giao (DELIVERED) hoặc Hoàn tất (COMPLETED).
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
            1. Chọn hình thức xử lý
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
              <p className="text-sm font-medium">Trả hàng &amp; Hoàn tiền</p>
              <p
                className={`mt-1 text-xs ${
                  type === 'REFUND' ? 'text-white/75' : 'text-[#71717a]'
                }`}
              >
                Gửi trả sản phẩm và nhận tiền hoàn qua chuyển khoản ngân hàng.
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
              <p className="text-sm font-medium">Đổi Size / Đổi biến thể</p>
              <p
                className={`mt-1 text-xs ${
                  type === 'EXCHANGE' ? 'text-white/75' : 'text-[#71717a]'
                }`}
              >
                Đổi sang size hoặc màu khác của cùng sản phẩm.
              </p>
            </button>
          </div>
        </section>

        {/* Section 2: Items Selection */}
        <section className="rounded-md border border-[#eaeaea] bg-white p-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-xs font-semibold tracking-[0.08em] text-[#71717a] uppercase">
              2. Chọn sản phẩm cần đổi trả
            </h2>
            <span className="text-xs text-[#71717a]">
              {selectedItems.length}/{order.items.length} sản phẩm đã chọn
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
                            ? ` • ${item.attributesSummary}`
                            : ''}
                        </p>
                        <p className="mt-1 text-xs font-medium text-black">
                          {formatVND(item.unitPrice)} × Đã mua: {item.quantity}
                        </p>
                      </div>
                    </label>

                    {draft.selected && (
                      <div className="flex flex-wrap items-center gap-3 pl-7 sm:pl-0">
                        <div>
                          <label className="mb-1 block text-[11px] text-[#71717a]">
                            Số lượng
                          </label>
                          <div className="inline-flex h-8 items-center rounded border border-[#eaeaea]">
                            <button
                              type="button"
                              onClick={() =>
                                updateItemDraft(item.id, {
                                  quantity: Math.max(1, draft.quantity - 1),
                                })
                              }
                              aria-label="Giảm số lượng"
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
                              aria-label="Tăng số lượng"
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
                            Tình trạng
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
                          Biến thể mới muốn đổi *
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
                            ? 'Ẩn danh sách chọn nhanh'
                            : 'Chọn từ danh mục sản phẩm'}
                        </button>
                      </div>

                      {draft.exchangeVariantLabel && (
                        <p className="mt-1.5 text-xs text-emerald-700">
                          Đã chọn: {draft.exchangeVariantLabel}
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
                        placeholder="Nhập UUID biến thể hoặc bấm 'Chọn từ danh mục sản phẩm' ở trên"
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
                              .map((a) => a.value)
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
            3. Lý do &amp; Hình ảnh bằng chứng
          </h2>

          <div>
            <label
              htmlFor="return-reason"
              className="mb-1.5 block text-xs font-medium text-black"
            >
              Nhóm lý do đổi trả *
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
              Mô tả chi tiết tình trạng (không bắt buộc)
            </label>
            <textarea
              id="return-note"
              rows={3}
              value={customerNote}
              onChange={(e) => setCustomerNote(e.target.value)}
              placeholder="Ví dụ: Sản phẩm bị bung chỉ ở vai áo, hoặc muốn đổi sang size L..."
              className="w-full rounded-md border border-[#eaeaea] p-3 text-xs text-black focus:border-black focus:outline-none"
            />
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <span className="text-xs font-medium text-black">
                Ảnh bằng chứng *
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
                Thêm đường dẫn ảnh
              </button>
            </div>

            <label className="flex flex-wrap items-center gap-2 rounded-md border border-dashed border-[#eaeaea] p-3 text-xs font-medium text-black">
              <ImagePlus className="h-4 w-4" aria-hidden="true" />
              Chọn ảnh từ thư viện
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
              JPEG, PNG hoặc WebP · Tối đa 6 ảnh, tổng dung lượng tệp 2 MB.
            </p>
            {readingImages && (
              <p role="status" className="text-xs">
                Đang đọc ảnh…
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
                      aria-label={`Xóa ảnh ${file.name}`}
                      disabled={readingImages || createMutation.isPending}
                      className="w-fit text-rose-700 underline"
                      onClick={() => {
                        setImageFiles((previous) =>
                          previous.filter((_, i) => i !== index),
                        );
                        setImageFileError('');
                      }}
                    >
                      Xóa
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
                    aria-label={`Đường dẫn ảnh ${idx + 1}`}
                    value={url}
                    onChange={(e) => handleImageChange(idx, e.target.value)}
                    placeholder="https://images.unsplash.com/..."
                    className="h-10 flex-1 rounded-md border border-[#eaeaea] px-3 text-xs text-black focus:border-black focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => handleRemoveImageField(idx)}
                    aria-label="Xoá ảnh"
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
                      alt={`Preview ${idx + 1}`}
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
              Biến thể đổi nhập thủ công có giá thấp hơn sản phẩm gốc (cần nhập
              tài khoản nhận tiền hoàn chênh lệch)
            </label>
          )}

        {needsBankInfo && (
          <section className="rounded-md border border-[#eaeaea] bg-white p-5 space-y-4">
            <div>
              <h2 className="text-xs font-semibold tracking-[0.08em] text-[#71717a] uppercase">
                4. Thông tin tài khoản nhận tiền hoàn *
              </h2>
              <p className="mt-1 text-xs text-[#71717a]">
                ATELIER sẽ chuyển khoản hoàn tiền vào tài khoản dưới đây sau khi
                kho xác nhận hàng trả về.
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="bank-name"
                  className="mb-1.5 block text-xs font-medium text-black"
                >
                  Ngân hàng *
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
                  Số tài khoản *
                </label>
                <input
                  id="bank-account"
                  type="text"
                  value={bankAccountNumber}
                  onChange={(e) => setBankAccountNumber(e.target.value)}
                  placeholder="Nhập chính xác số tài khoản"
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
                Tên chủ tài khoản *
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
            TÓM TẮT YÊU CẦU
          </p>

          <div className="space-y-2 border-b border-[#eaeaea] pb-4 text-xs">
            <div className="flex justify-between">
              <span className="text-[#71717a]">Mã đơn hàng</span>
              <span className="font-semibold text-black">
                {order.orderCode}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#71717a]">Ngày đặt</span>
              <span className="text-black">
                {formatDateTime(order.placedAt)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#71717a]">Hình thức</span>
              <span className="font-medium text-black">
                {type === 'EXCHANGE' ? 'Đổi hàng' : 'Hoàn tiền'}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#71717a]">Sản phẩm đã chọn</span>
              <span className="font-medium text-black">
                {selectedItems.reduce((sum, i) => sum + i.draft.quantity, 0)}{' '}
                món
              </span>
            </div>
          </div>

          {type === 'REFUND' ? (
            <div className="flex items-center justify-between text-sm">
              <span className="font-medium text-black">Hoàn tiền dự kiến</span>
              <span className="font-semibold text-emerald-700">
                {formatVND(estimatedRefundAmount)}
              </span>
            </div>
          ) : exchangeEstimate && exchangeEstimate.knownPricesForAllItems ? (
            <div className="space-y-1.5 text-sm">
              {exchangeEstimate.refundAmount > 0 && (
                <div className="flex items-center justify-between">
                  <span className="font-medium text-black">
                    Hoàn chênh lệch
                  </span>
                  <span className="font-semibold text-emerald-700">
                    {formatVND(exchangeEstimate.refundAmount)}
                  </span>
                </div>
              )}
              {exchangeEstimate.surchargeAmount > 0 && (
                <div className="flex items-center justify-between">
                  <span className="font-medium text-black">Phụ thu (COD)</span>
                  <span className="font-semibold text-black">
                    {formatVND(exchangeEstimate.surchargeAmount)}
                  </span>
                </div>
              )}
              {exchangeEstimate.refundAmount === 0 &&
                exchangeEstimate.surchargeAmount === 0 && (
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-black">Chênh lệch</span>
                    <span className="font-semibold text-black">
                      Đổi ngang giá
                    </span>
                  </div>
                )}
            </div>
          ) : (
            <p className="text-xs text-[#71717a]">
              Chênh lệch giá (hoàn thêm hoặc thu COD) sẽ được tính tự động dựa
              trên giá biến thể mới khi gửi yêu cầu.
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
              ? 'Đang gửi yêu cầu...'
              : 'Gửi yêu cầu đổi trả'}
          </button>

          <p className="text-[11px] leading-relaxed text-[#71717a]">
            Điều kiện áp dụng: đơn hàng ở trạng thái Đã giao / Hoàn tất trong
            vòng 14 ngày gần nhất và sản phẩm chưa vượt quá số lượng đã mua.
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
    () =>
      myOrders.filter((o) =>
        ELIGIBLE_ORDER_STATUSES.has(o.status.code.toUpperCase()),
      ),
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
          Quay lại
        </Link>

        <h1 className="mt-3 text-2xl font-medium tracking-tight text-black">
          Tạo Yêu Cầu Đổi Trả &amp; Hoàn Tiền
        </h1>
        <p className="mt-1 text-xs text-[#71717a]">
          Điền thông tin sản phẩm, ảnh chụp thực tế và tài khoản nhận hoàn tiền
          (nếu có).
        </p>
      </div>

      {/* Order Picker (only when opened via /account/returns/new) */}
      {!routeOrderId && (
        <div className="rounded-md border border-[#eaeaea] bg-white p-5">
          <label
            htmlFor="return-order-select"
            className="mb-1.5 block text-xs font-semibold tracking-[0.06em] text-[#71717a] uppercase"
          >
            Chọn đơn hàng đủ điều kiện đổi trả
          </label>

          {loadingOrders ? (
            <div className="h-10 animate-pulse rounded bg-[#fafafa]" />
          ) : eligibleOrders.length === 0 ? (
            <div className="rounded border border-[#eaeaea] bg-[#fafafa] p-4 text-xs text-[#52525b]">
              Hiện tại bạn chưa có đơn hàng nào ở trạng thái{' '}
              <span className="font-semibold text-black">Đã giao</span> hoặc{' '}
              <span className="font-semibold text-black">Hoàn tất</span> để tạo
              yêu cầu đổi trả.{' '}
              <Link
                to="/account/orders"
                className="font-medium text-black underline underline-offset-4"
              >
                Kiểm tra lịch sử đơn hàng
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
                  {formatVND(ord.grandTotal)} ({ord.status.name})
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
            : 'Không thể tải chi tiết đơn hàng.'}
        </div>
      )}

      {orderDetail && (
        <CreateReturnFormBody key={orderDetail.id} order={orderDetail} />
      )}
    </div>
  );
};
