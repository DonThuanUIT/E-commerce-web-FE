import { attributeLabel } from '../../../shared/i18n/labels.ts';
import { msg } from '../../../shared/i18n/language.ts';
import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Minus, Plus, RefreshCw, ShieldCheck, Truck } from 'lucide-react';
import { formatVND } from '../../../shared/utils/formatters';
import {
  amountUntilFreeShipping,
  calculateShippingFee,
  useStoreSettings,
} from '../../systemSettings';
import { useCart } from '../hooks/useCart';
import type { CartItem } from '../types/cartType';
import { ProductImage } from '../../../shared/components/ProductImage';
import { StatusMark } from '../../../shared/components/statusMark';
import { Tape } from '../../../shared/components/tape';

/** Amounts drawn on the free-shipping tape. */
interface FreeShippingTapeProps {
  /** Cart total in VND before shipping. */
  subtotal: number;
  /** Subtotal in VND from which shipping is free; must be positive. */
  threshold: number;
}

/**
 * Shows how far the cart is from free shipping.
 *
 * @param {FreeShippingTapeProps} props - Cart subtotal and store threshold.
 * @returns {React.JSX.Element} Threshold text above a measuring tape.
 */
function FreeShippingTape({ subtotal, threshold }: FreeShippingTapeProps) {
  // Near the left end the amount moves to the right of the mark and takes the place of 0.
  const hasRoomOnLeft = subtotal / threshold >= 0.35;

  return (
    <>
      <p className="pb-2 text-right text-sm">
        {msg('Free shipping from')} <b>{formatVND(threshold)}</b>
      </p>
      <Tape
        label={msg(
          'Subtotal {0} of the {1} needed for free shipping',
          formatVND(subtotal),
          formatVND(threshold),
        )}
        max={threshold}
        ticks={12}
        fill={subtotal}
        marks={[subtotal]}
        labels={[
          ...(hasRoomOnLeft ? [{ at: 0, text: 0 }] : []),
          {
            at: subtotal,
            text: formatVND(subtotal),
            side: hasRoomOnLeft ? 'left' : 'right',
            strong: true,
          },
        ]}
      />
    </>
  );
}

/**
 * Shopping cart for guests and signed-in customers (US-12, US-13).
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

  const freeShippingThreshold =
    storeSettings &&
    storeSettings.defaultShippingFee > 0 &&
    storeSettings.freeShippingThreshold > 0
      ? storeSettings.freeShippingThreshold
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
    const maxAllowed = Math.min(99, Math.max(1, item.variant.availableStock));
    if (nextQty < 1 || nextQty > maxAllowed || nextQty === item.quantity) {
      return;
    }

    setActionError(null);
    setPendingItemId(item.id);
    try {
      await updateQuantity(item.id, nextQty);
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : msg('Could not update quantity.'),
      );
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
      setActionError(
        err instanceof Error ? err.message : msg('Could not remove item.'),
      );
    } finally {
      setPendingItemId(null);
    }
  };

  if (isLoading) {
    return (
      <main className="page-frame py-7 lg:py-14">
        <div className="animate-pulse">
          <div className="h-10 w-56 bg-mist lg:h-15" />
          <div className="mt-8 grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1fr)_400px] lg:gap-12 xl:grid-cols-[minmax(0,1fr)_440px] xl:gap-20">
            <div className="space-y-6">
              <div className="h-32 bg-mist lg:h-52" />
              <div className="h-32 bg-mist lg:h-52" />
            </div>
            <div className="h-96 bg-mist-light" />
          </div>
        </div>
      </main>
    );
  }

  if (isError) {
    return (
      <main className="page-frame py-14 lg:py-24">
        <h1 className="type-h2">{msg('Could not load cart')}</h1>
        <p className="max-w-xl pt-2 pb-6 text-ink-soft">
          {error instanceof Error
            ? error.message
            : msg('Server connection failed.')}
        </p>
        <button
          type="button"
          onClick={() => refetch()}
          className="btn btn-primary"
        >
          <RefreshCw aria-hidden="true" className="size-4" />
          <span>{msg('Retry')}</span>
        </button>
      </main>
    );
  }

  const estimatedTotal = subtotal + (shippingFee ?? 0);
  const freeShippingNote =
    freeShippingGap !== null ? (
      <>
        {msg('Spend another')} <b>{formatVND(freeShippingGap)}</b>{' '}
        {msg('for free shipping.')}
      </>
    ) : freeShippingThreshold !== null ? (
      <span className="font-semibold text-ok">
        {msg('This order ships free.')}
      </span>
    ) : null;

  return (
    <main className="page-frame pb-18 lg:pb-28">
      <div className="flex flex-wrap items-baseline gap-x-6 gap-y-1 pt-7 pb-5 lg:pt-14 lg:pb-8">
        <h1 className="type-h1">{msg('Cart')}</h1>
        {items.length > 0 && (
          <p aria-live="polite" className="text-ink-soft">
            {msg('{0} items', itemCount)}
          </p>
        )}
      </div>

      {actionError && (
        <p role="alert" className="notice mb-6 text-danger">
          {actionError}
        </p>
      )}

      {items.length === 0 ? (
        <div className="border-t border-ink pt-10">
          <h2 className="type-h2">{msg('Your cart is empty')}</h2>
          <p className="max-w-xl pt-2 pb-6 text-ink-soft">
            {msg('Choose your first item.')}{' '}
            {freeShippingThreshold !== null &&
              msg(
                'Orders from {0} ship free.',
                formatVND(freeShippingThreshold),
              )}
          </p>
          <Link to="/products" className="btn btn-primary">
            {msg('Explore products')}
          </Link>
        </div>
      ) : (
        <>
          {/* Small screens: total and checkout button above the lines */}
          <div className="-mx-5 grid gap-2.5 bg-mist-light px-5 pt-3.5 pb-4 lg:hidden">
            <div className="flex items-center justify-between gap-4">
              <span className="font-semibold">{msg('Estimated total')}</span>
              <b className="text-[22px] leading-[30px] whitespace-nowrap">
                {formatVND(estimatedTotal)}
              </b>
            </div>
            {freeShippingNote && <p className="text-sm">{freeShippingNote}</p>}
            <button
              type="button"
              disabled={!hasValidPurchasableItems || hasInvalidLines}
              onClick={() => navigate('/checkout')}
              className="btn btn-primary w-full"
            >
              {msg('Checkout')}
            </button>
          </div>

          <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-[minmax(0,1fr)_400px] lg:gap-12 xl:grid-cols-[minmax(0,1fr)_440px] xl:gap-20">
            <div className="min-w-0">
              {hasInvalidLines && (
                <div className="notice my-5 text-danger lg:mt-0">
                  <p className="font-semibold">
                    {msg(
                      'Some items are unavailable or have insufficient stock',
                    )}
                  </p>
                  <p>
                    {msg(
                      'Lower the quantity or remove these items to check out.',
                    )}
                  </p>
                </div>
              )}

              <ul className="border-t border-ink">
                {items.map((item) => {
                  const isRowBusy =
                    pendingItemId === item.id || isUpdating || isRemoving;
                  const isUnavailable =
                    !item.variant.purchasable ||
                    item.variant.availableStock <= 0;
                  const exceedsStock =
                    item.variant.purchasable &&
                    item.quantity > item.variant.availableStock;
                  const optionsLabel = item.variant.attributes
                    .map(
                      (a) =>
                        `${attributeLabel(a.attributeName)}: ${attributeLabel(a.value)}`,
                    )
                    .join(', ');

                  return (
                    <li
                      key={item.id}
                      className="grid grid-cols-[104px_minmax(0,1fr)] gap-x-4 gap-y-2 border-b border-line py-5 sm:grid-cols-[168px_minmax(0,1fr)_auto] sm:gap-x-7 sm:py-6"
                    >
                      <Link
                        to={`/products/${item.variant.productSlug}`}
                        className="row-span-2 self-start sm:row-span-1"
                      >
                        <ProductImage
                          src={item.variant.imageUrl}
                          alt={item.variant.productName}
                          className="block aspect-4/5 w-full bg-mist object-cover"
                        />
                      </Link>

                      <div className="flex min-w-0 flex-col items-start gap-1">
                        <h2 className="font-semibold sm:text-lg sm:leading-7">
                          <Link
                            to={`/products/${item.variant.productSlug}`}
                            className="-my-2.5 inline-block py-2.5 underline-offset-4 hover:underline"
                          >
                            {item.variant.productName}
                          </Link>
                        </h2>
                        {optionsLabel && (
                          <p className="text-ink-soft">{optionsLabel}</p>
                        )}
                        <p className="text-sm text-ink-soft">
                          {msg('Unit price:')} {formatVND(item.variant.price)}
                        </p>
                        <p className="type-num text-sm text-ink-soft">
                          SKU: {item.variant.sku}
                        </p>
                        {isUnavailable ? (
                          <StatusMark tone="danger" hollow>
                            <span className="whitespace-normal">
                              {msg('Out of stock or discontinued')}
                            </span>
                          </StatusMark>
                        ) : exceedsStock ? (
                          <StatusMark tone="warn">
                            {msg('Only')} {item.variant.availableStock}{' '}
                            {msg('available')}
                          </StatusMark>
                        ) : null}

                        <div className="mt-auto flex flex-wrap items-center gap-x-4 pt-2 sm:gap-x-5 sm:pt-4">
                          <div
                            role="group"
                            aria-label={msg(
                              'Quantity of {0}',
                              item.variant.productName,
                            )}
                            className="flex rounded-xs border border-field"
                          >
                            <button
                              type="button"
                              disabled={isRowBusy || item.quantity <= 1}
                              onClick={() =>
                                handleQuantityChange(item, item.quantity - 1)
                              }
                              aria-label={msg('Decrease quantity')}
                              className="btn-icon"
                            >
                              <Minus aria-hidden="true" className="size-4" />
                            </button>
                            <span
                              aria-live="polite"
                              className="flex min-w-11 items-center justify-center font-semibold"
                            >
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              disabled={
                                isRowBusy ||
                                isUnavailable ||
                                item.quantity >=
                                  Math.min(99, item.variant.availableStock)
                              }
                              onClick={() =>
                                handleQuantityChange(item, item.quantity + 1)
                              }
                              aria-label={msg('Increase quantity')}
                              className="btn-icon"
                            >
                              <Plus aria-hidden="true" className="size-4" />
                            </button>
                          </div>

                          <button
                            type="button"
                            disabled={isRowBusy}
                            onClick={() => handleRemoveItem(item.id)}
                            aria-label={msg(
                              'Remove {0}',
                              item.variant.productName,
                            )}
                            className="btn btn-text"
                          >
                            {msg('Remove')}
                          </button>
                        </div>
                      </div>

                      <p className="col-start-2 font-semibold whitespace-nowrap sm:col-start-3 sm:text-right sm:text-lg sm:leading-7">
                        {formatVND(item.lineTotal)}
                      </p>
                    </li>
                  );
                })}
              </ul>

              <p className="pt-4 text-sm text-ink-soft">
                {msg('Stock is checked at checkout.')}
              </p>
            </div>

            <aside
              aria-labelledby="cart-summary-title"
              className="-mx-5 bg-mist-light px-5 py-7 lg:sticky lg:top-28 lg:mx-0 lg:p-8"
            >
              <h2 id="cart-summary-title" className="type-h3">
                {msg('Summary')}
              </h2>

              {freeShippingThreshold !== null && (
                <div className="pt-6">
                  <FreeShippingTape
                    subtotal={subtotal}
                    threshold={freeShippingThreshold}
                  />
                  <p aria-live="polite" className="pt-3">
                    {freeShippingNote}
                  </p>
                </div>
              )}

              <dl className="mt-7 grid gap-2 border-t border-line pt-4">
                <div className="flex items-baseline justify-between gap-4">
                  <dt>{msg('Subtotal')}</dt>
                  <dd className="whitespace-nowrap">{formatVND(subtotal)}</dd>
                </div>
                <div className="flex items-baseline justify-between gap-4">
                  <dt>{msg('Estimated shipping')}</dt>
                  <dd className="whitespace-nowrap">
                    {shippingFee === null
                      ? '—'
                      : shippingFee > 0
                        ? formatVND(shippingFee)
                        : msg('Free')}
                  </dd>
                </div>
                <div className="mt-2 flex flex-wrap items-center justify-between gap-x-4 border-t border-ink pt-4">
                  <dt className="font-semibold">{msg('Estimated total')}</dt>
                  <dd className="type-h2 whitespace-nowrap">
                    {formatVND(estimatedTotal)}
                  </dd>
                </div>
              </dl>

              <div className="grid justify-items-center gap-2 pt-6">
                <button
                  type="button"
                  disabled={!hasValidPurchasableItems || hasInvalidLines}
                  onClick={() => navigate('/checkout')}
                  className="btn btn-primary w-full"
                >
                  {msg('Checkout')}
                </button>
                <Link to="/products" className="btn btn-text">
                  {msg('Continue shopping')}
                </Link>
              </div>

              <div className="grid gap-2 pt-3 text-sm text-ink-soft">
                <p>{msg('Coupons are entered at the payment step.')}</p>
                <p className="flex gap-2">
                  <ShieldCheck
                    aria-hidden="true"
                    className="mt-0.5 size-4 shrink-0"
                  />
                  {msg('Stock reserved when you place your order.')}
                </p>
                <p className="flex gap-2">
                  <Truck
                    aria-hidden="true"
                    className="mt-0.5 size-4 shrink-0"
                  />
                  {msg('Returns within')}{' '}
                  {storeSettings?.returnWindowDays ?? 14} {msg('days')}
                </p>
              </div>
            </aside>
          </div>
        </>
      )}
    </main>
  );
};
