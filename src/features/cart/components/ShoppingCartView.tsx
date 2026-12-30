import { attributeLabel } from '../../../shared/i18n/labels.ts';
import { msg } from '../../../shared/i18n/language.ts';
import { localizeApiError } from '../../../shared/api/localizeApiError.ts';
import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Minus, Plus, X } from 'lucide-react';
import { formatVND } from '../../../shared/utils/formatters';
import {
  amountUntilFreeShipping,
  calculateShippingFee,
  useStoreSettings,
} from '../../systemSettings';
import { MAX_CART_LINE_QUANTITY } from '../utils/cartErrors.ts';
import { useCart } from '../hooks/useCart';
import type { CartItem } from '../types/cartType';
import { ProductImage } from '../../../shared/components/ProductImage';

const CART_GRID =
  'desk:grid desk:grid-cols-[minmax(0,1fr)_400px] desk:items-start desk:gap-14';
const CART_ROW =
  'grid grid-cols-[96px_minmax(0,1fr)] gap-4 border-b border-line py-5 sm:grid-cols-[150px_minmax(0,1fr)] sm:gap-6 sm:py-6';
const QUANTITY_BUTTON =
  'inline-flex size-11 cursor-pointer items-center justify-center rounded-full hover:bg-line disabled:cursor-default disabled:bg-transparent disabled:text-field';

/**
 * Shopping cart (US-12, US-13). Checkout stays locked while any line is short of stock.
 */
export const ShoppingCartView: React.FC = () => {
  const navigate = useNavigate();
  const {
    items,
    itemCount,
    subtotal,
    isLoading,
    isError,
    error,
    refetch,
    updateQuantity,
    removeItem,
    isUpdating,
    isRemoving,
  } = useCart();
  const storeSettings = useStoreSettings().data;
  const shippingFee = storeSettings
    ? calculateShippingFee(subtotal, storeSettings)
    : null;
  const freeShippingGap = storeSettings
    ? amountUntilFreeShipping(subtotal, storeSettings)
    : null;

  const [pendingItemId, setPendingItemId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const hasValidPurchasableItems = items.some(
    (item) =>
      item.variant.purchasable &&
      item.variant.availableStock > 0 &&
      item.quantity <= item.variant.availableStock,
  );

  const hasInvalidLines = items.some(
    (item) =>
      !item.variant.purchasable || item.quantity > item.variant.availableStock,
  );

  const handleQuantityChange = async (item: CartItem, nextQty: number) => {
    const maxAllowed = Math.min(
      MAX_CART_LINE_QUANTITY,
      Math.max(1, item.variant.availableStock),
    );
    // When a merged cart line exceeds available stock, pressing "-" brings it down to the available limit.
    const targetQty =
      nextQty < item.quantity && nextQty > maxAllowed ? maxAllowed : nextQty;
    if (
      targetQty < 1 ||
      targetQty > maxAllowed ||
      targetQty === item.quantity
    ) {
      return;
    }

    setActionError(null);
    setPendingItemId(item.id);
    try {
      await updateQuantity(item.id, targetQty);
    } catch (err) {
      setActionError(localizeApiError(err, msg('Could not update quantity.')));
    } finally {
      setPendingItemId(null);
    }
  };

  const handleRemoveItem = async (itemId: string) => {
    setActionError(null);
    setPendingItemId(itemId);
    try {
      await removeItem(itemId);
    } catch (err) {
      setActionError(localizeApiError(err, msg('Could not remove item.')));
    } finally {
      setPendingItemId(null);
    }
  };

  if (isLoading) {
    return (
      <main className="shop-wrap shop-page" aria-busy="true">
        <h1 className="shop-h1 shop-title">{msg('Shopping cart')}</h1>
        <div className={CART_GRID}>
          <div>
            {[0, 1].map((row) => (
              <div key={row} className={CART_ROW}>
                <div className="shop-skeleton aspect-3/4" />
                <div>
                  <div className="shop-skeleton h-[22px] w-3/5" />
                  <div className="shop-skeleton mt-3 h-4 w-2/5" />
                  <div className="shop-skeleton mt-2 h-4 w-1/3" />
                  <div className="shop-skeleton mt-6 h-13 w-[132px] rounded-full" />
                </div>
              </div>
            ))}
          </div>
          <div className="shop-skeleton mt-6 h-[380px]" />
        </div>
      </main>
    );
  }

  if (isError) {
    return (
      <main className="shop-wrap shop-page">
        <h1 className="shop-h1 shop-title">{msg('Could not load cart')}</h1>
        <div role="alert" className="max-w-[560px] pt-8">
          <p>{localizeApiError(error, msg('Server connection failed.'))}</p>
          <button
            type="button"
            onClick={() => refetch()}
            className="shop-btn mt-6 w-full sm:w-auto sm:min-w-[280px]"
          >
            {msg('Retry')}
          </button>
        </div>
      </main>
    );
  }

  const actionErrorNotice = actionError && (
    <p role="alert" className="shop-note shop-note-alert mt-5 text-sm">
      {actionError}
    </p>
  );
  // Free shipping by order value applies only when both the fee and the threshold are set.
  const freeShippingFrom =
    storeSettings &&
    storeSettings.defaultShippingFee > 0 &&
    storeSettings.freeShippingThreshold > 0
      ? storeSettings.freeShippingThreshold
      : null;

  if (items.length === 0) {
    return (
      <main className="shop-wrap shop-page">
        <h1 className="shop-h1 shop-title">{msg('Shopping cart')}</h1>
        {actionErrorNotice}
        <div className="max-w-[560px] pt-8">
          <h2 className="text-[22px] leading-[30px]">
            {msg('Your cart is empty')}
          </h2>
          <p className="pt-2 pb-6">
            {msg('Choose your first item.')}{' '}
            {freeShippingFrom !== null &&
              msg('Orders from {0} ship free.', formatVND(freeShippingFrom))}
          </p>
          <Link
            to="/products"
            className="shop-btn w-full sm:w-auto sm:min-w-[280px]"
          >
            {msg('Explore products')}
          </Link>
        </div>
      </main>
    );
  }

  const checkoutLocked = !hasValidPurchasableItems || hasInvalidLines;
  const estimatedTotal = formatVND(subtotal + (shippingFee ?? 0));

  return (
    <main className="shop-wrap shop-page">
      <div className="shop-title flex flex-wrap items-baseline gap-x-4 gap-y-1">
        <h1 className="shop-h1">{msg('Shopping cart')}</h1>
        <p className="shop-sub">{msg('{0} items', itemCount)}</p>
      </div>

      {actionErrorNotice}

      <div className="sticky top-14 z-10 -mx-4 flex items-center justify-between gap-3 border-b border-line bg-white px-4 py-2.5 desk:hidden">
        <p>
          <span className="shop-sub block">{msg('Estimated total')}</span>
          <span className="shop-price text-[22px] leading-[26px]">
            {estimatedTotal}
          </span>
        </p>
        <button
          type="button"
          disabled={checkoutLocked}
          onClick={() => navigate('/checkout')}
          aria-describedby={hasInvalidLines ? 'cart-locked' : undefined}
          className="shop-btn px-5"
        >
          {msg('Checkout')}
        </button>
      </div>

      <div className={CART_GRID}>
        <div>
          <ul>
            {items.map((item) => {
              const isRowBusy =
                pendingItemId === item.id || isUpdating || isRemoving;
              const isUnavailable =
                !item.variant.purchasable || item.variant.availableStock <= 0;
              const exceedsStock =
                item.variant.purchasable &&
                item.quantity > item.variant.availableStock;

              return (
                <li key={item.id} className={CART_ROW}>
                  <Link
                    to={`/products/${item.variant.productSlug}`}
                    className="block aspect-3/4 bg-ground"
                  >
                    <ProductImage
                      src={item.variant.imageUrl}
                      alt={item.variant.productName}
                      className="h-full w-full object-cover"
                    />
                  </Link>

                  <div className="flex min-w-0 flex-col">
                    <div className="flex items-start justify-between gap-3">
                      <Link
                        to={`/products/${item.variant.productSlug}`}
                        className="-mt-[11px] flex min-h-11 min-w-0 items-center text-base leading-[22px] wrap-anywhere underline-offset-3 hover:underline"
                      >
                        {item.variant.productName}
                      </Link>
                      <button
                        type="button"
                        disabled={isRowBusy}
                        onClick={() => handleRemoveItem(item.id)}
                        title={msg('Remove item')}
                        aria-label={msg('Remove {0}', item.variant.productName)}
                        className="shop-icon-btn -mt-[11px] -mr-2.5"
                      >
                        <X className="size-5" strokeWidth={1.6} aria-hidden />
                      </button>
                    </div>

                    <div className="shop-sub wrap-anywhere">
                      {item.variant.attributes.map((attribute) => (
                        <p key={attribute.attributeName}>
                          {attributeLabel(attribute.attributeName)}:{' '}
                          {attributeLabel(attribute.value)}
                        </p>
                      ))}
                      <p>SKU: {item.variant.sku}</p>
                    </div>
                    <p className="shop-price mt-2 text-lg leading-6">
                      <span className="sr-only">{msg('Unit price:')} </span>
                      {formatVND(item.variant.price)}
                    </p>
                    {isUnavailable ? (
                      <p className="mt-2 text-sm leading-5 font-medium text-alert">
                        {msg('Out of stock or discontinued')}
                      </p>
                    ) : exceedsStock ? (
                      <p className="mt-2 text-sm leading-5 font-medium text-alert">
                        {msg('Only')} {item.variant.availableStock}{' '}
                        {msg('available')}
                      </p>
                    ) : null}

                    <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-3">
                      <div
                        role="group"
                        aria-label={`${msg('Quantity')}: ${item.variant.productName}`}
                        className="flex h-13 w-[132px] items-center justify-between rounded-full bg-ground px-1 sm:w-[148px]"
                      >
                        <button
                          type="button"
                          disabled={
                            isRowBusy || isUnavailable || item.quantity <= 1
                          }
                          onClick={() =>
                            handleQuantityChange(item, item.quantity - 1)
                          }
                          aria-label={msg('Decrease quantity')}
                          className={QUANTITY_BUTTON}
                        >
                          <Minus
                            className="size-5"
                            strokeWidth={1.6}
                            aria-hidden
                          />
                        </button>
                        <output className="text-base font-medium">
                          {item.quantity}
                        </output>
                        <button
                          type="button"
                          disabled={
                            isRowBusy ||
                            isUnavailable ||
                            item.quantity >=
                              Math.min(
                                MAX_CART_LINE_QUANTITY,
                                item.variant.availableStock,
                              )
                          }
                          onClick={() =>
                            handleQuantityChange(item, item.quantity + 1)
                          }
                          aria-label={msg('Increase quantity')}
                          className={QUANTITY_BUTTON}
                        >
                          <Plus
                            className="size-5"
                            strokeWidth={1.6}
                            aria-hidden
                          />
                        </button>
                      </div>
                      <p className="shop-price leading-7 sm:text-[22px]">
                        {formatVND(item.lineTotal)}
                      </p>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
          <p className="shop-sub pt-4">
            {msg('Stock is checked at checkout.')}
          </p>
        </div>

        <aside
          aria-labelledby="cart-summary"
          className="mt-6 bg-ground px-5 py-6 desk:sticky desk:top-24 desk:p-7"
        >
          <h2 id="cart-summary" className="pb-4 text-[22px] leading-[30px]">
            {msg('Cart summary')}
          </h2>

          {freeShippingFrom !== null && (
            <div className="pb-2">
              <p aria-live="polite" className="pb-2.5">
                {freeShippingGap !== null ? (
                  <>
                    {msg('Spend another')} {formatVND(freeShippingGap)}{' '}
                    {msg('for free shipping.')}
                  </>
                ) : (
                  msg('Your order ships free.')
                )}
              </p>
              <div aria-hidden className="h-1 bg-line">
                <div
                  className="h-1 bg-ink"
                  style={{
                    width: `${Math.min(100, (subtotal / freeShippingFrom) * 100)}%`,
                  }}
                />
              </div>
            </div>
          )}

          <dl className="shop-totals" aria-live="polite">
            <div>
              <dt>{msg('Subtotal')}</dt>
              <dd>{formatVND(subtotal)}</dd>
            </div>
            <div>
              <dt>{msg('Estimated shipping')}</dt>
              <dd>
                {shippingFee === null
                  ? '—'
                  : shippingFee > 0
                    ? formatVND(shippingFee)
                    : msg('Free')}
              </dd>
            </div>
            <div className="shop-total-end">
              <dt>{msg('Estimated total')}</dt>
              <dd>{estimatedTotal}</dd>
            </div>
          </dl>

          {hasInvalidLines && (
            <div
              id="cart-locked"
              className="shop-note shop-note-alert mt-3 text-sm leading-5"
            >
              <p className="font-semibold">
                {msg('Some items are unavailable or have insufficient stock')}
              </p>
              <p className="text-ink">
                {msg('Lower the quantity or remove these items to check out.')}
              </p>
            </div>
          )}

          <div className="grid gap-3 pt-5">
            <button
              type="button"
              disabled={checkoutLocked}
              onClick={() => navigate('/checkout')}
              aria-describedby={hasInvalidLines ? 'cart-locked' : undefined}
              className="shop-btn w-full disabled:border-line disabled:bg-white"
            >
              {msg('Checkout')}
            </button>
            <Link
              to="/products"
              className="shop-btn shop-btn-outline w-full bg-ground hover:bg-white"
            >
              {msg('Continue shopping')}
            </Link>
          </div>

          <ul className="shop-sub mt-5 border-t border-line pt-3 *:py-1">
            <li>{msg('Enter your coupon at checkout.')}</li>
            <li>{msg('Stock reserved when you place your order.')}</li>
            <li>
              {msg('Returns within')} {storeSettings?.returnWindowDays ?? 14}{' '}
              {msg('days')}
            </li>
          </ul>
        </aside>
      </div>
    </main>
  );
};
