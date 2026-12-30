import { statusLabel } from '../../../shared/i18n/labels.ts';
import { msg } from '../../../shared/i18n/language.ts';
import { localizeApiError } from '../../../shared/api/localizeApiError.ts';
import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { OrderDetail } from '../../order/types/orderType';
import { canRequestOrderReturn } from '../../order/utils/orderValidation';
import {
  useCreateReturnRequest,
  useOrderEarlierReturns,
} from '../hooks/useReturns';
import type { ReturnRequestType } from '../types/returnType';
import {
  computeEstimatedRefundAmount,
  computeExchangeFinancialEstimate,
  isReturnEvidenceUrl,
  RETURN_IMAGE_BYTES_LIMIT,
  RETURN_IMAGE_LIMIT,
  RETURN_IMAGE_TYPES,
  validateReturnForm,
  type ReturnFormValidationErrors,
} from '../utils/returnValidation';
import { ReturnBankSection } from './returnBankSection';
import { ReturnEvidenceSection } from './returnEvidenceSection';
import { ReturnItemRow, type ItemDraftState } from './returnItemRow';
import { ReturnSummary } from './returnSummary';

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

interface CreateReturnFormBodyProps {
  order: OrderDetail;
  /** Draws a line above the first section, to part it from the order picker. */
  topLine: boolean;
}

export const CreateReturnFormBody: React.FC<CreateReturnFormBodyProps> = ({
  order,
  topLine,
}) => {
  const navigate = useNavigate();
  const createMutation = useCreateReturnRequest();
  const { returnedQtyByItemId, claimedAmount } = useOrderEarlierReturns(order);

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

  const [validationErrors, setValidationErrors] =
    useState<ReturnFormValidationErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);

  const isOrderEligible = canRequestOrderReturn(order.status.code);

  const remainingByItemId = useMemo(() => {
    const map: Record<string, number> = {};
    for (const item of order.items) {
      const returned = returnedQtyByItemId[item.id] ?? 0;
      map[item.id] = Math.max(0, item.quantity - returned);
    }
    return map;
  }, [order.items, returnedQtyByItemId]);

  const eligibleItemCount = useMemo(
    () =>
      order.items.filter((item) => (remainingByItemId[item.id] ?? 0) > 0)
        .length,
    [order.items, remainingByItemId],
  );

  const allItemsReturned = order.items.length > 0 && eligibleItemCount === 0;

  const selectedItems = useMemo(() => {
    return order.items
      .filter(
        (item) =>
          (remainingByItemId[item.id] ?? 0) > 0 &&
          itemDrafts[item.id]?.selected,
      )
      .map((item) => {
        const draft = itemDrafts[item.id];
        const remaining = remainingByItemId[item.id] ?? item.quantity;
        return {
          orderItem: item,
          draft: {
            ...draft,
            quantity: Math.min(draft.quantity, remaining),
          },
        };
      });
  }, [order.items, itemDrafts, remainingByItemId]);

  const isReturningAllRemainingItems = useMemo(() => {
    if (order.items.length === 0) return false;
    return order.items.every((item) => {
      const remaining = remainingByItemId[item.id] ?? 0;
      if (remaining <= 0) return true;
      const draft = itemDrafts[item.id];
      return Boolean(draft?.selected && draft.quantity >= remaining);
    });
  }, [order.items, remainingByItemId, itemDrafts]);

  const estimatedRefundAmount = useMemo(() => {
    return computeEstimatedRefundAmount(
      selectedItems.map(({ orderItem, draft }) => ({
        unitPrice: orderItem.unitPrice,
        quantity: draft.quantity,
      })),
      order.pricing,
      { isReturningAllRemainingItems, claimedByEarlierReturns: claimedAmount },
    );
  }, [
    selectedItems,
    order.pricing,
    isReturningAllRemainingItems,
    claimedAmount,
  ]);

  const exchangeEstimate = useMemo(() => {
    if (type !== 'EXCHANGE') return null;
    return computeExchangeFinancialEstimate(
      selectedItems.map(({ orderItem, draft }) => ({
        quantity: draft.quantity,
        originalUnitPrice: orderItem.unitPrice,
        exchangeUnitPrice: draft.exchangeUnitPrice,
      })),
      order.pricing,
      claimedAmount,
    );
  }, [type, selectedItems, order.pricing, claimedAmount]);

  const needsBankInfo =
    type === 'REFUND' ||
    Boolean(exchangeEstimate && exchangeEstimate.refundAmount > 0);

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

  const handleTypeChange = (nextType: ReturnRequestType) => {
    setType(nextType);
    if (nextType === 'EXCHANGE' && reasonCategory === 'DEFECTIVE') {
      setReasonCategory('WRONG_SIZE');
    }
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
        maxQuantity: remainingByItemId[orderItem.id] ?? orderItem.quantity,
        itemCondition: draft.itemCondition,
        exchangeVariantId: type === 'EXCHANGE' ? draft.exchangeVariantId : null,
        originalUnitPrice: orderItem.unitPrice,
        exchangeUnitPrice: draft.exchangeUnitPrice,
      })),
      imageUrls: [...imageFiles.map((file) => file.url), ...imageUrls],
      bankName,
      bankAccountNumber,
      bankAccountHolder,
      requiresBankForRefundDiff: needsBankInfo,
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
        localizeApiError(err, msg('Could not submit return request.')),
      );
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="grid grid-cols-1 items-start gap-10 min-[1101px]:grid-cols-[minmax(0,1fr)_300px]"
    >
      <div className="grid min-w-0 grid-cols-1 gap-6">
        {!isOrderEligible && (
          <div role="alert" className="shop-note shop-note-alert">
            <p className="font-semibold">
              {msg('Order status: “')}
              {statusLabel(order.status)}&quot;
            </p>
            <p>
              {msg(
                'Only delivered orders within the return period are eligible. Completed orders are excluded.',
              )}
            </p>
          </div>
        )}

        {/* Section 1: Return Type */}
        <section
          className={`grid gap-4 ${topLine ? 'border-t border-line pt-8' : ''}`}
        >
          <h2 id="return-type-title" className="text-[22px] leading-[30px]">
            {msg('1. Choose an option')}
          </h2>
          <div
            role="radiogroup"
            aria-labelledby="return-type-title"
            className="grid gap-2"
          >
            {(
              [
                [
                  'REFUND',
                  msg('Return & refund'),
                  msg('Return items for a refund.'),
                ],
                [
                  'EXCHANGE',
                  msg('Exchange size or variant'),
                  msg('Exchange for another size or color.'),
                ],
              ] as const
            ).map(([value, label, description]) => (
              <label key={value} className="shop-option items-center">
                <input
                  type="radio"
                  name="return-type"
                  checked={type === value}
                  onChange={() => handleTypeChange(value)}
                />
                <span>
                  <span className="block">{label}</span>
                  <span className="shop-sub block">{description}</span>
                </span>
              </label>
            ))}
          </div>
        </section>

        {/* Section 2: Items Selection */}
        <section className="grid gap-4 border-t border-line pt-8">
          <div>
            <h2 className="text-[22px] leading-[30px]">
              {msg('2. Select items')}
            </h2>
            <p className="shop-sub pt-1">
              {selectedItems.length}/{eligibleItemCount} {msg('items selected')}
            </p>
            {allItemsReturned && (
              <p role="status" className="shop-note mt-2">
                {msg(
                  'All items in this order have already been requested for return.',
                )}
              </p>
            )}
            {validationErrors.items && (
              <p role="alert" className="shop-error">
                {validationErrors.items}
              </p>
            )}
          </div>

          {order.items.map((item) => {
            const alreadyReturned = returnedQtyByItemId[item.id] ?? 0;
            const remainingQty = remainingByItemId[item.id] ?? item.quantity;
            return (
              <ReturnItemRow
                key={item.id}
                item={item}
                pricing={order.pricing}
                alreadyReturned={alreadyReturned}
                remainingQty={remainingQty}
                draft={itemDrafts[item.id]}
                isExchange={type === 'EXCHANGE'}
                exchangeError={
                  validationErrors.exchangeVariantErrors?.[item.id]
                }
                pickerOpen={activeExchangeItemId === item.id}
                onTogglePicker={() =>
                  setActiveExchangeItemId((prev) =>
                    prev === item.id ? null : item.id,
                  )
                }
                onClosePicker={() => setActiveExchangeItemId(null)}
                onChange={(patch) => updateItemDraft(item.id, patch)}
              />
            );
          })}
        </section>

        <ReturnEvidenceSection
          errors={validationErrors}
          reasonCategory={reasonCategory}
          onReason={setReasonCategory}
          customerNote={customerNote}
          onNote={setCustomerNote}
          imageUrls={imageUrls}
          imageFiles={imageFiles}
          readingImages={readingImages}
          submitting={createMutation.isPending}
          imageFileError={imageFileError}
          onAddImageLink={handleAddImageField}
          onImageLink={handleImageChange}
          onRemoveImageLink={handleRemoveImageField}
          onImageFiles={handleImageFiles}
          onRemoveImageFile={(index) => {
            setImageFiles((previous) => previous.filter((_, i) => i !== index));
            setImageFileError('');
          }}
        />

        {needsBankInfo && (
          <ReturnBankSection
            errors={validationErrors}
            bankName={bankName}
            bankAccountNumber={bankAccountNumber}
            bankAccountHolder={bankAccountHolder}
            onBankName={setBankName}
            onBankAccountNumber={setBankAccountNumber}
            onBankAccountHolder={setBankAccountHolder}
          />
        )}
      </div>

      <ReturnSummary
        order={order}
        type={type}
        quantity={selectedItems.reduce((sum, i) => sum + i.draft.quantity, 0)}
        estimatedRefundAmount={estimatedRefundAmount}
        exchangeEstimate={exchangeEstimate}
        submitError={submitError}
        submitting={createMutation.isPending}
        disabled={
          readingImages ||
          createMutation.isPending ||
          !isOrderEligible ||
          allItemsReturned
        }
      />
    </form>
  );
};
