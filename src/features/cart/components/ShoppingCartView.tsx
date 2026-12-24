import { attributeLabel } from '../../../shared/i18n/labels.ts';
import { msg } from '../../../shared/i18n/language.ts';
import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Minus,
  Plus,
  RefreshCw,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Trash2,
  Truck,
} from 'lucide-react';
import { formatVND } from '../../../shared/utils/formatters';
import {
  amountUntilFreeShipping,
  calculateShippingFee,
  useStoreSettings,
} from '../../systemSettings';
import { useCart } from '../hooks/useCart';
import type { CartItem } from '../types/cartType';
import { ProductImage } from '../../../shared/components/ProductImage';

/**
 * Shopping Cart view matching Stitch screen_3_shopping_cart ([UI-06]) for US-12 and US-13.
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
      <main className="mx-auto max-w-[1440px] px-4 py-10 sm:px-6 lg:px-10">
        <div className="animate-pulse space-y-6">
          <div className="h-8 w-56 rounded-xs bg-mist" />
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-8">
              <div className="h-32 rounded-xs bg-mist" />
              <div className="h-32 rounded-xs bg-mist" />
            </div>
            <div className="h-72 rounded-xs bg-mist lg:col-span-4" />
          </div>
        </div>
      </main>
    );
  }

  if (isError) {
    return (
      <main className="mx-auto flex min-h-[60vh] max-w-lg flex-col items-center justify-center px-4 text-center">
        <ShoppingBag className="h-10 w-10 text-danger" />
        <h1 className="mt-4 text-xl font-semibold text-ink">
          {msg('Could not load cart')}
        </h1>
        <p className="mt-2 text-sm text-ink-soft">
          {error instanceof Error
            ? error.message
            : msg('Server connection failed.')}
        </p>
        <button
          type="button"
          onClick={() => refetch()}
          className="mt-5 inline-flex cursor-pointer items-center gap-2 rounded-xs bg-wine px-5 py-2.5 text-sm font-medium text-white hover:bg-wine-deep"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          <span>{msg('Retry')}</span>
        </button>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-[1440px] px-4 py-8 sm:px-6 lg:px-10">
      {/* Header Title */}
      <div className="mb-8 flex flex-col gap-3 border-b border-line pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[13px] font-semibold text-ink-soft">
            {msg('ATELIER / SHOPPING BAG')}
          </p>
          <div className="mt-1 flex items-baseline gap-3">
            <h1 className="text-2xl font-medium text-ink sm:text-3xl">
              {msg('Your cart')}
            </h1>
            <span className="text-sm text-ink-soft">
              ({itemCount} {msg('items)')}
            </span>
          </div>
        </div>
        <p className="text-sm text-ink-soft">
          {msg('Stock is checked at checkout.')}
        </p>
      </div>

      {actionError && (
        <div className="mb-6 rounded-xs border border-danger/40 bg-mist-light px-4 py-3 text-sm text-danger">
          {actionError}
        </div>
      )}

      {items.length === 0 ? (
        <div className="flex min-h-[48vh] flex-col items-center justify-center rounded-xs border border-dashed border-line bg-white px-6 py-16 text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-xs bg-mist-light text-ink-soft">
            <ShoppingBag className="h-7 w-7" />
          </div>
          <h2 className="mt-4 text-lg font-semibold text-ink">
            {msg('Your cart is empty')}
          </h2>
          <p className="mt-2 max-w-md text-sm leading-relaxed text-ink-soft">
            {msg('Discover our latest designs.')}
          </p>
          <Link
            to="/products"
            className="mt-6 inline-flex h-11 items-center gap-2 rounded-xs bg-wine px-6 text-sm font-medium text-white transition hover:bg-wine-deep"
          >
            <Sparkles className="h-4 w-4" />
            <span>{msg('Explore products')}</span>
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Left: Cart Items List */}
          <div className="space-y-4 lg:col-span-8">
            {hasInvalidLines && (
              <div className="flex items-start gap-3 rounded-xs border border-warn/40 bg-mist-light p-4 text-sm text-warn">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                <div>
                  <p className="font-semibold">
                    {msg(
                      'Some items are unavailable or have insufficient stock',
                    )}
                  </p>
                  <p className="mt-0.5 text-warn">
                    {msg('These items will be excluded from checkout.')}
                  </p>
                </div>
              </div>
            )}

            <div className="divide-y divide-line rounded-xs border border-line bg-white">
              {items.map((item) => {
                const isRowBusy =
                  pendingItemId === item.id || isUpdating || isRemoving;
                const isUnavailable =
                  !item.variant.purchasable || item.variant.availableStock <= 0;
                const exceedsStock =
                  item.variant.purchasable &&
                  item.quantity > item.variant.availableStock;
                const optionsLabel = item.variant.attributes
                  .map(
                    (a) =>
                      `${attributeLabel(a.attributeName)}: ${attributeLabel(a.value)}`,
                  )
                  .join(' / ');

                return (
                  <div
                    key={item.id}
                    className={`flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5 ${
                      isUnavailable ? 'bg-mist-light opacity-80' : ''
                    }`}
                  >
                    <div className="flex items-start gap-4">
                      <Link
                        to={`/products/${item.variant.productSlug}`}
                        className="h-24 w-20 shrink-0 overflow-hidden bg-mist"
                      >
                        <ProductImage
                          src={item.variant.imageUrl}
                          alt={item.variant.productName}
                          className="h-full w-full object-cover"
                        />
                      </Link>

                      <div className="space-y-1">
                        <p className="text-[13px] font-semibold text-ink-soft">
                          SKU: {item.variant.sku}
                        </p>
                        <Link
                          to={`/products/${item.variant.productSlug}`}
                          className="block text-sm font-semibold text-ink hover:underline"
                        >
                          {item.variant.productName}
                        </Link>
                        {optionsLabel && (
                          <p className="text-sm text-ink-soft">
                            {optionsLabel}
                          </p>
                        )}
                        <p className="text-sm font-medium text-ink">
                          {msg('Unit price:')} {formatVND(item.variant.price)}
                        </p>
                        {isUnavailable ? (
                          <p className="text-[13px] font-semibold text-danger">
                            {msg('Out of stock or discontinued')}
                          </p>
                        ) : exceedsStock ? (
                          <p className="text-[13px] font-semibold text-warn">
                            {msg('Only')} {item.variant.availableStock}{' '}
                            {msg('available')}
                          </p>
                        ) : null}
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-4 sm:justify-end sm:gap-6">
                      {/* Quantity Controls */}
                      <div className="inline-flex h-9 items-center rounded-xs border border-line bg-white">
                        <button
                          type="button"
                          disabled={isRowBusy || item.quantity <= 1}
                          onClick={() =>
                            handleQuantityChange(item, item.quantity - 1)
                          }
                          aria-label={msg('Decrease quantity')}
                          className="flex h-full w-8 cursor-pointer items-center justify-center text-ink hover:bg-mist-light disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="min-w-[32px] text-center text-sm font-semibold text-ink">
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
                          className="flex h-full w-8 cursor-pointer items-center justify-center text-ink hover:bg-mist-light disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      {/* Line Total */}
                      <div className="min-w-[100px] text-right">
                        <p className="text-sm font-semibold text-ink">
                          {formatVND(item.lineTotal)}
                        </p>
                      </div>

                      {/* Delete Item */}
                      <button
                        type="button"
                        disabled={isRowBusy}
                        onClick={() => handleRemoveItem(item.id)}
                        title={msg('Remove item')}
                        aria-label={msg('Remove {0}', item.variant.productName)}
                        className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-xs text-ink-soft transition hover:bg-mist-light hover:text-danger disabled:opacity-40"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="flex items-center justify-between pt-2">
              <Link
                to="/products"
                className="inline-flex items-center gap-2 text-sm font-medium text-ink hover:text-ink"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>{msg('Continue shopping')}</span>
              </Link>
            </div>
          </div>

          {/* Right: Order Summary */}
          <aside className="lg:col-span-4">
            <div className="sticky top-24 space-y-5 rounded-xs border border-line bg-white p-6">
              <div className="flex items-center justify-between border-b border-line pb-4">
                <h2 className="text-lg font-medium text-ink">
                  {msg('Order summary')}
                </h2>
                <span className="rounded-xs border border-line bg-mist-light px-2 py-0.5 text-[13px] font-semibold text-ink-soft">
                  VND
                </span>
              </div>

              <div className="space-y-2.5 border-t border-line pt-4 text-sm">
                <div className="flex justify-between text-ink-soft">
                  <span>
                    {msg('Subtotal (')}
                    {itemCount} {msg('items)')}
                  </span>
                  <span className="font-medium text-ink">
                    {formatVND(subtotal)}
                  </span>
                </div>
                <div className="flex justify-between text-ink-soft">
                  <span>{msg('Estimated shipping')}</span>
                  <span
                    className={`font-medium ${shippingFee ? 'text-ink' : 'text-ok'}`}
                  >
                    {shippingFee === null
                      ? '—'
                      : shippingFee > 0
                        ? formatVND(shippingFee)
                        : msg('Free')}
                  </span>
                </div>
                {freeShippingGap !== null && (
                  <p className="text-[13px] text-ink-soft">
                    {msg('Spend another')} {formatVND(freeShippingGap)}{' '}
                    {msg('for free shipping.')}
                  </p>
                )}
              </div>

              <div className="flex items-baseline justify-between border-t border-line pt-4">
                <span className="text-sm font-semibold text-ink">
                  {msg('Estimated total')}
                </span>
                <span className="text-xl font-bold text-ink">
                  {formatVND(subtotal + (shippingFee ?? 0))}
                </span>
              </div>

              <button
                type="button"
                disabled={!hasValidPurchasableItems || hasInvalidLines}
                onClick={() => navigate('/checkout')}
                className="flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-xs bg-wine text-sm font-medium text-white transition hover:bg-wine-deep disabled:cursor-not-allowed disabled:bg-mist disabled:text-ink-soft"
              >
                <span>{msg('Checkout')}</span>
                <ArrowRight className="h-4 w-4" />
              </button>

              <div className="space-y-2 rounded-xs border border-line bg-mist-light p-3.5 text-[13px] text-ink-soft">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 shrink-0 text-ink" />
                  <span>
                    {msg('Stock reserved when you place your order.')}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <Truck className="h-4 w-4 shrink-0 text-ink" />
                  <span>
                    {msg('Returns within')}{' '}
                    {storeSettings?.returnWindowDays ?? 14} {msg('days')}
                  </span>
                </div>
              </div>
            </div>
          </aside>
        </div>
      )}
    </main>
  );
};
