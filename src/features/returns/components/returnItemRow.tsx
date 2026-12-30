import { attributeLabel, variantLabel } from '../../../shared/i18n/labels.ts';
import { msg } from '../../../shared/i18n/language.ts';
import React, { useRef } from 'react';
import { Minus, Plus } from 'lucide-react';
import { ProductImage } from '../../../shared/components/ProductImage';
import { SelectMenu } from '../../../shared/components/SelectMenu';
import { formatVND } from '../../../shared/utils/formatters';
import type {
  OrderItemSummary,
  OrderPricing,
} from '../../order/types/orderType';
import { RETURN_CONDITION_OPTIONS } from '../types/returnType';
import { ExchangeVariantPicker } from './exchangeVariantPicker';

export interface ItemDraftState {
  selected: boolean;
  quantity: number;
  itemCondition: string;
  exchangeVariantId: string;
  exchangeVariantLabel: string;
  exchangeUnitPrice: number | null;
}

interface ReturnItemRowProps {
  item: OrderItemSummary;
  pricing: OrderPricing;
  alreadyReturned?: number;
  remainingQty?: number;
  draft: ItemDraftState;
  isExchange: boolean;
  exchangeError?: string;
  pickerOpen: boolean;
  onTogglePicker: () => void;
  onClosePicker: () => void;
  onChange: (patch: Partial<ItemDraftState>) => void;
}

/** One purchased item: whether to return it, how many, and what to exchange it for. */
export const ReturnItemRow: React.FC<ReturnItemRowProps> = ({
  item,
  pricing,
  alreadyReturned = 0,
  remainingQty = item.quantity,
  draft,
  isExchange,
  exchangeError,
  pickerOpen,
  onTogglePicker,
  onClosePicker,
  onChange,
}) => {
  const fullyReturned = remainingQty <= 0;
  const pickButton = useRef<HTMLButtonElement>(null);
  const closePicker = () => {
    onClosePicker();
    pickButton.current?.focus();
  };

  return (
    <div
      className={`border-b border-line pb-4 last:border-b-0 last:pb-0 ${fullyReturned ? 'opacity-60' : ''}`}
    >
      <label
        className={`flex items-center gap-3 sm:gap-4 ${fullyReturned ? 'cursor-not-allowed' : 'cursor-pointer'}`}
      >
        <input
          type="checkbox"
          checked={!fullyReturned && draft.selected}
          disabled={fullyReturned}
          onChange={(e) => onChange({ selected: e.target.checked })}
          className="size-5 flex-none accent-ink disabled:cursor-not-allowed"
        />
        <ProductImage
          src={item.imageUrl}
          alt={item.productName}
          className="h-32 w-24 flex-none bg-ground object-cover"
        />
        <span className="grid min-w-0 gap-1 wrap-anywhere">
          <span className="font-medium">{item.productName}</span>
          <span className="shop-sub">
            SKU: {item.sku}
            {item.attributesSummary
              ? ` • ${variantLabel(item.attributesSummary)}`
              : ''}
          </span>
          <span className="shop-sub">
            <span className="shop-price text-[17px] text-ink">
              {formatVND(item.unitPrice)}
            </span>{' '}
            {msg('× Purchased:')} {item.quantity}
          </span>
          {alreadyReturned > 0 && (
            <span className="mt-0.5 inline-flex w-fit items-center rounded border border-amber-300 bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-800">
              {fullyReturned
                ? msg(
                    'Already requested for return ({0}/{1})',
                    alreadyReturned,
                    item.quantity,
                  )
                : msg(
                    'Requested return: {0} • Remaining: {1}',
                    alreadyReturned,
                    remainingQty,
                  )}
            </span>
          )}
        </span>
      </label>

      {!fullyReturned && draft.selected && (
        <div className="grid grid-cols-1 gap-4 pt-4 sm:pl-9">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-[132px_minmax(0,1fr)]">
            <div>
              <span className="shop-label">{msg('Quantity')}</span>
              <div className="flex h-13 w-33 items-center justify-between rounded-full bg-ground px-1">
                <button
                  type="button"
                  onClick={() =>
                    onChange({ quantity: Math.max(1, draft.quantity - 1) })
                  }
                  aria-label={msg('Decrease quantity')}
                  className="shop-icon-btn"
                >
                  <Minus className="size-4" strokeWidth={1.6} aria-hidden />
                </button>
                <span>{draft.quantity}</span>
                <button
                  type="button"
                  onClick={() =>
                    onChange({
                      quantity: Math.min(remainingQty, draft.quantity + 1),
                    })
                  }
                  aria-label={msg('Increase quantity')}
                  className="shop-icon-btn"
                >
                  <Plus className="size-4" strokeWidth={1.6} aria-hidden />
                </button>
              </div>
            </div>

            <div>
              <label
                id={`cond-${item.id}-label`}
                htmlFor={`cond-${item.id}`}
                className="shop-label"
              >
                {msg('Condition')}
              </label>
              <SelectMenu
                id={`cond-${item.id}`}
                labelledBy={`cond-${item.id}-label`}
                options={RETURN_CONDITION_OPTIONS}
                value={draft.itemCondition}
                onChange={(itemCondition) => onChange({ itemCondition })}
              />
            </div>
          </div>

          {isExchange && (
            <div>
              <span className="shop-label">{msg('Replacement variant *')}</span>
              {draft.exchangeVariantLabel && (
                <p className="pb-2 wrap-anywhere">
                  {msg('Selected:')} {draft.exchangeVariantLabel}
                </p>
              )}
              <button
                ref={pickButton}
                id={`exch-${item.id}`}
                type="button"
                onClick={onTogglePicker}
                aria-expanded={pickerOpen}
                aria-describedby={
                  exchangeError ? `exch-${item.id}-error` : undefined
                }
                className={`shop-btn shop-btn-outline shop-btn-sm ${exchangeError ? 'border-alert' : ''}`}
              >
                {pickerOpen
                  ? msg('Hide quick selection')
                  : draft.exchangeVariantId
                    ? msg('Change variant')
                    : msg('Choose from catalog')}
              </button>
              {exchangeError && (
                <p id={`exch-${item.id}-error`} className="shop-error">
                  {exchangeError}
                </p>
              )}

              {pickerOpen && (
                <div className="pt-3">
                  <ExchangeVariantPicker
                    orderItem={item}
                    pricing={pricing}
                    selectedVariantId={draft.exchangeVariantId}
                    onSelectVariant={(variant, productName) => {
                      const attrs = variant.attributes
                        .map((a) => attributeLabel(a.value))
                        .join(' / ');
                      onChange({
                        exchangeVariantId: variant.id,
                        exchangeVariantLabel: `${productName} — ${variant.sku}${attrs ? ` (${attrs})` : ''} (${formatVND(variant.price)})`,
                        exchangeUnitPrice: variant.price,
                      });
                      closePicker();
                    }}
                    onClose={closePicker}
                  />
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
