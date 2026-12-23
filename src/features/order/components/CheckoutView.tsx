import { attributeLabel } from '../../../shared/i18n/labels.ts';
import { msg } from '../../../shared/i18n/language.ts';
import { useSandboxEnabled } from '../services/sepay';
import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  CreditCard,
  Lock,
  MapPin,
  QrCode,
  ShieldCheck,
  ShoppingBag,
  Truck,
} from 'lucide-react';
import { ApiRequestError } from '../../../shared/api/apiRequestError';
import { formatVND } from '../../../shared/utils/formatters';
import { useAddresses } from '../../address/hooks/useAddresses';
import type { CustomerAddress } from '../../address/types/addressType';
import { customerTokenStorage } from '../../auth/utils/customerTokenStorage';
import { useCart } from '../../cart';
import {
  amountUntilFreeShipping,
  calculateShippingFee,
  useStoreSettings,
} from '../../systemSettings';
import { useCouponPreview, usePlaceOrder } from '../hooks/useOrders';
import type { CouponPricing } from '../types/orderType';
import {
  validatePlaceOrderPayload,
  type CheckoutFieldErrors,
} from '../utils/orderValidation';

const FALLBACK_IMAGE =
  'https://images.unsplash.com/photo-1581655353564-df123a1eb820?auto=format&fit=crop&w=400&q=80';

function formatFullAddress(addr: CustomerAddress): string {
  return [addr.addressLine, addr.ward, addr.district, addr.province]
    .filter((part) => Boolean(part && part.trim()))
    .join(', ');
}

interface CheckoutFormBodyProps {
  isAuthenticated: boolean;
  customerEmail?: string;
  customerFullName?: string;
  initialAddress?: CustomerAddress | null;
  savedAddresses?: CustomerAddress[];
  selectedAddressId?: string | null;
  onSelectAddress?: (addr: CustomerAddress) => void;
}

const CheckoutFormBody: React.FC<CheckoutFormBodyProps> = ({
  isAuthenticated,
  customerEmail,
  customerFullName,
  initialAddress,
  savedAddresses = [],
  selectedAddressId,
  onSelectAddress,
}) => {
  const navigate = useNavigate();
  const sandbox = useSandboxEnabled();
  const {
    cart,
    items,
    itemCount,
    subtotal,
    isLoading: isCartLoading,
  } = useCart();
  const placeOrderMutation = usePlaceOrder();
  const couponPreview = useCouponPreview();
  const storeSettings = useStoreSettings().data;
  const cartSnapshot = JSON.stringify([
    cart.id,
    isAuthenticated,
    items.map((item) => [
      item.variant.variantId,
      item.quantity,
      item.lineTotal,
      item.variant.purchasable,
    ]),
  ]);

  const [guestEmail, setGuestEmail] = useState('');
  const [recipientName, setRecipientName] = useState(
    initialAddress?.recipientName || customerFullName || '',
  );
  const [phone, setPhone] = useState(initialAddress?.phone || '');
  const [address, setAddress] = useState(
    initialAddress ? formatFullAddress(initialAddress) : '',
  );
  const [note, setNote] = useState('');
  const [fieldErrors, setFieldErrors] = useState<CheckoutFieldErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [couponCode, setCouponCode] = useState('');
  const [couponError, setCouponError] = useState<string | null>(null);
  const [appliedCoupon, setAppliedCoupon] = useState<{
    pricing: CouponPricing;
    cartSnapshot: string;
  } | null>(null);
  const [couponNeedsRefresh, setCouponNeedsRefresh] = useState(false);

  const couponStale = Boolean(
    appliedCoupon &&
    (appliedCoupon.cartSnapshot !== cartSnapshot || couponNeedsRefresh),
  );
  const couponPricing = couponStale ? undefined : appliedCoupon?.pricing;
  // A coupon preview carries the server's own fee; otherwise estimate it from the public policy.
  const shippingFee =
    couponPricing?.shippingFee ??
    (storeSettings ? calculateShippingFee(subtotal, storeSettings) : null);
  const grandTotal = couponPricing?.grandTotal ?? subtotal + (shippingFee ?? 0);
  const freeShippingGap = storeSettings
    ? amountUntilFreeShipping(
        couponPricing?.subtotal ?? subtotal,
        storeSettings,
      )
    : null;

  const applyCoupon = async () => {
    setCouponError(null);
    try {
      const pricing = await couponPreview.mutateAsync(couponCode);
      setAppliedCoupon({ pricing, cartSnapshot });
      setCouponCode(pricing.couponCode);
      setCouponNeedsRefresh(false);
    } catch (err) {
      setCouponError(
        err instanceof Error ? err.message : msg('Could not check coupon.'),
      );
    }
  };

  const removeCoupon = () => {
    setAppliedCoupon(null);
    setCouponCode('');
    setCouponError(null);
    setCouponNeedsRefresh(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (couponPreview.isPending || couponStale || placeOrderMutation.isPending)
      return;
    setSubmitError(null);

    const payload = {
      recipientName: recipientName.trim(),
      phone: phone.trim(),
      address: address.trim(),
      note: note.trim() || undefined,
      guestEmail: isAuthenticated ? undefined : guestEmail.trim(),
      couponCode: couponPricing?.couponCode,
      expectedGrandTotal: couponPricing?.grandTotal,
    };

    const validationErrors = validatePlaceOrderPayload(
      payload,
      isAuthenticated,
    );
    if (Object.keys(validationErrors).length > 0) {
      setFieldErrors(validationErrors);
      return;
    }
    setFieldErrors({});

    try {
      const placedOrder = await placeOrderMutation.mutateAsync(payload);
      navigate('/order-success', {
        replace: true,
        state: { placedOrder },
      });
    } catch (err) {
      if (err instanceof ApiRequestError && err.code.startsWith('COUPON_')) {
        setCouponNeedsRefresh(true);
        setCouponError(err.message);
      } else if (err instanceof Error) {
        setSubmitError(err.message);
      } else {
        setSubmitError(msg('Could not place order. Try again.'));
      }
    }
  };

  if (isCartLoading) {
    return (
      <div className="animate-pulse space-y-6">
        <div className="h-10 w-64 rounded bg-[#eeeeee]" />
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-7">
            <div className="h-44 rounded-md bg-[#eeeeee]" />
            <div className="h-64 rounded-md bg-[#eeeeee]" />
          </div>
          <div className="h-80 rounded-md bg-[#eeeeee] lg:col-span-5" />
        </div>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="flex min-h-[50vh] flex-col items-center justify-center rounded-md border border-dashed border-[#cfc4c5] bg-white px-6 py-16 text-center">
        <ShoppingBag className="h-10 w-10 text-[#71717a]" />
        <h2 className="mt-4 text-lg font-semibold text-black">
          {msg('No items to check out')}
        </h2>
        <p className="mt-1.5 max-w-md text-xs text-[#71717a]">
          {msg('Your cart is empty.')}
        </p>
        <Link
          to="/products"
          className="mt-6 inline-flex h-11 items-center gap-2 rounded-md bg-black px-6 text-xs font-medium tracking-wider text-white uppercase hover:bg-[#1f1f1f]"
        >
          <span>{msg('Explore store')}</span>
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="grid grid-cols-1 gap-8 lg:grid-cols-12"
    >
      {/* Left Column: Customer Contact, Address, Payment */}
      <div className="space-y-6 lg:col-span-7">
        {submitError && (
          <div className="rounded-md border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800">
            {submitError}
          </div>
        )}

        {/* Section 1: Contact Information */}
        <section className="rounded-md border border-[#eaeaea] bg-white p-6">
          <div className="mb-4 flex items-center justify-between border-b border-[#eaeaea] pb-3">
            <div className="flex items-center gap-2.5">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-black text-[11px] font-semibold text-white">
                1
              </span>
              <h2 className="text-xs font-semibold tracking-[0.08em] text-black uppercase">
                {msg('Contact details')}
              </h2>
            </div>
            {!isAuthenticated && (
              <Link
                to={`/auth/login?redirect=${encodeURIComponent('/checkout')}`}
                className="text-xs font-medium text-black underline underline-offset-2"
              >
                {msg('Already registered? Sign in')}
              </Link>
            )}
          </div>

          {isAuthenticated ? (
            <div className="grid grid-cols-1 gap-3 rounded-md border border-[#eaeaea] bg-[#fafafa] p-4 sm:grid-cols-2">
              <div>
                <p className="text-[10px] font-semibold tracking-wider text-[#71717a] uppercase">
                  {msg('Customer account')}
                </p>
                <p className="mt-1 text-xs font-semibold text-black">
                  {customerFullName || msg('ATELIER customer')}
                </p>
              </div>
              <div>
                <p className="text-[10px] font-semibold tracking-wider text-[#71717a] uppercase">
                  {msg('Order confirmation email')}
                </p>
                <p className="mt-1 text-xs font-medium text-[#333333]">
                  {customerEmail}
                </p>
              </div>
            </div>
          ) : (
            <div className="space-y-1.5">
              <label
                htmlFor="checkout-guest-email"
                className="block text-[11px] font-semibold tracking-wider text-[#71717a] uppercase"
              >
                {msg('Order notification email')}
              </label>
              <input
                id="checkout-guest-email"
                type="email"
                value={guestEmail}
                onChange={(e) => setGuestEmail(e.target.value)}
                placeholder={msg('customer@example.com')}
                className={`h-11 w-full rounded-md border px-3 text-sm text-[#333333] focus:outline-none ${
                  fieldErrors.guestEmail
                    ? 'border-[#ef4444]'
                    : 'border-[#eaeaea] focus:border-black'
                }`}
              />
              {fieldErrors.guestEmail && (
                <p className="text-xs text-[#ef4444]">
                  {fieldErrors.guestEmail}
                </p>
              )}
              <p className="text-[11px] text-[#71717a]">
                {msg('Checkout as a guest. We will email your order details.')}
              </p>
            </div>
          )}
        </section>

        {/* Section 2: Delivery Information */}
        <section className="rounded-md border border-[#eaeaea] bg-white p-6">
          <div className="mb-4 flex items-center justify-between border-b border-[#eaeaea] pb-3">
            <div className="flex items-center gap-2.5">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-black text-[11px] font-semibold text-white">
                2
              </span>
              <h2 className="text-xs font-semibold tracking-[0.08em] text-black uppercase">
                {msg('Shipping address')}
              </h2>
            </div>
            {isAuthenticated && (
              <Link
                to="/account/addresses"
                className="inline-flex items-center gap-1 text-xs font-medium text-[#71717a] hover:text-black"
              >
                <MapPin className="h-3.5 w-3.5" />
                <span>{msg('Manage address book')}</span>
              </Link>
            )}
          </div>

          {isAuthenticated && savedAddresses.length > 0 && onSelectAddress && (
            <div className="mb-5 space-y-2">
              <p className="text-[11px] font-semibold tracking-wider text-[#71717a] uppercase">
                {msg('Choose a saved address')}
              </p>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {savedAddresses.map((addr) => {
                  const selected = selectedAddressId === addr.id;
                  return (
                    <button
                      key={addr.id}
                      type="button"
                      onClick={() => onSelectAddress(addr)}
                      className={`cursor-pointer rounded-md border p-3 text-left transition ${
                        selected
                          ? 'border-black bg-[#fafafa] ring-1 ring-black'
                          : 'border-[#eaeaea] bg-white hover:border-black'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate text-xs font-semibold text-black">
                          {addr.recipientName}
                        </span>
                        {addr.isDefault && (
                          <span className="rounded bg-black px-1.5 py-0.5 text-[9px] font-semibold text-white uppercase">
                            {msg('Default')}
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-[11px] text-[#71717a]">
                        {addr.phone}
                      </p>
                      <p className="mt-0.5 line-clamp-2 text-[11px] text-[#333333]">
                        {formatFullAddress(addr)}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label
                  htmlFor="checkout-name"
                  className="block text-[11px] font-semibold tracking-wider text-[#71717a] uppercase"
                >
                  {msg('Recipient name *')}
                </label>
                <input
                  id="checkout-name"
                  type="text"
                  value={recipientName}
                  onChange={(e) => setRecipientName(e.target.value)}
                  placeholder="Nguyễn Văn A"
                  className={`h-11 w-full rounded-md border px-3 text-sm text-[#333333] focus:outline-none ${
                    fieldErrors.recipientName
                      ? 'border-[#ef4444]'
                      : 'border-[#eaeaea] focus:border-black'
                  }`}
                />
                {fieldErrors.recipientName && (
                  <p className="text-xs text-[#ef4444]">
                    {fieldErrors.recipientName}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="checkout-phone"
                  className="block text-[11px] font-semibold tracking-wider text-[#71717a] uppercase"
                >
                  {msg('Phone number *')}
                </label>
                <input
                  id="checkout-phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="0912345678"
                  className={`h-11 w-full rounded-md border px-3 text-sm text-[#333333] focus:outline-none ${
                    fieldErrors.phone
                      ? 'border-[#ef4444]'
                      : 'border-[#eaeaea] focus:border-black'
                  }`}
                />
                {fieldErrors.phone && (
                  <p className="text-xs text-[#ef4444]">{fieldErrors.phone}</p>
                )}
              </div>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="checkout-address"
                className="block text-[11px] font-semibold tracking-wider text-[#71717a] uppercase"
              >
                {msg('Full shipping address *')}
              </label>
              <input
                id="checkout-address"
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder={msg('House number, street, ward, district, city')}
                className={`h-11 w-full rounded-md border px-3 text-sm text-[#333333] focus:outline-none ${
                  fieldErrors.address
                    ? 'border-[#ef4444]'
                    : 'border-[#eaeaea] focus:border-black'
                }`}
              />
              {fieldErrors.address && (
                <p className="text-xs text-[#ef4444]">{fieldErrors.address}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="checkout-note"
                className="block text-[11px] font-semibold tracking-wider text-[#71717a] uppercase"
              >
                {msg('Delivery notes (optional)')}
              </label>
              <textarea
                id="checkout-note"
                rows={2}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder={msg('e.g. Deliver during business hours')}
                className={`w-full rounded-md border p-3 text-sm text-[#333333] focus:outline-none ${
                  fieldErrors.note
                    ? 'border-[#ef4444]'
                    : 'border-[#eaeaea] focus:border-black'
                }`}
              />
              {fieldErrors.note && (
                <p className="text-xs text-[#ef4444]">{fieldErrors.note}</p>
              )}
            </div>
          </div>
        </section>

        {/* Section 3: Shipping & Payment Method */}
        <section className="rounded-md border border-[#eaeaea] bg-white p-6">
          <div className="mb-4 flex items-center justify-between border-b border-[#eaeaea] pb-3">
            <div className="flex items-center gap-2.5">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-black text-[11px] font-semibold text-white">
                3
              </span>
              <h2 className="text-xs font-semibold tracking-[0.08em] text-black uppercase">
                {msg('Payment & delivery')}
              </h2>
            </div>
            <span className="inline-flex items-center gap-1 text-[11px] text-[#71717a]">
              <Lock className="h-3 w-3" />
              <span>{msg('Order security')}</span>
            </span>
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between rounded-md border border-black bg-[#fafafa] p-4">
              <div className="flex items-center gap-3">
                <CheckCircle2 className="h-4 w-4 text-black" />
                <div>
                  <p className="text-xs font-semibold text-black">
                    {msg('Place order and pay later')}
                  </p>
                  <p className="mt-0.5 text-[11px] text-[#71717a]">
                    {msg(
                      'Stock is reserved immediately. Pay on delivery or follow the transfer instructions.',
                    )}
                  </p>
                </div>
              </div>
              <CreditCard className="h-5 w-5 text-[#71717a]" />
            </div>

            {sandbox && (
              <div className="flex items-center justify-between rounded-md border border-[#eaeaea] bg-white p-4">
                <div className="flex items-center gap-3">
                  <QrCode className="h-4 w-4 text-[#71717a]" />
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="text-xs font-semibold text-[#333333]">
                        {msg('Test QR payment')}
                      </p>
                      <span className="rounded bg-[#f3f3f3] px-1.5 py-0.5 text-[9px] font-semibold text-[#71717a] uppercase">
                        {msg('SePay Sandbox')}
                      </span>
                    </div>
                    <p className="mt-0.5 text-[11px] text-[#71717a]">
                      {msg('Try SePay after placing your order.')}
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>
        </section>
      </div>

      {/* Right Column: Order Summary */}
      <aside className="lg:col-span-5">
        <div className="sticky top-24 space-y-5 rounded-md border border-[#eaeaea] bg-white p-6">
          <div className="flex items-center justify-between border-b border-[#eaeaea] pb-4">
            <h2 className="text-base font-semibold text-black">
              {msg('Your order (')}
              {itemCount} {msg('items)')}
            </h2>
            <Link
              to="/cart"
              className="text-xs font-medium text-[#71717a] underline underline-offset-2 hover:text-black"
            >
              {msg('Edit cart')}
            </Link>
          </div>

          <div className="max-h-80 space-y-3 overflow-y-auto pr-1">
            {items.map((item) => {
              const optionsLabel = item.variant.attributes
                .map((a) => attributeLabel(a.value))
                .join(' / ');

              return (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-3 border-b border-[#f3f3f3] pb-3 last:border-b-0 last:pb-0"
                >
                  <div className="flex items-center gap-3">
                    <img
                      src={item.variant.imageUrl || FALLBACK_IMAGE}
                      alt={item.variant.productName}
                      onError={(e) => {
                        if (e.currentTarget.src !== FALLBACK_IMAGE) {
                          e.currentTarget.src = FALLBACK_IMAGE;
                        }
                      }}
                      className="h-16 w-12 shrink-0 bg-[#f3f3f3] object-cover"
                    />
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-black">
                        {item.variant.productName}
                      </p>
                      <p className="text-[11px] text-[#71717a]">
                        {optionsLabel} {msg('• Qty:')} {item.quantity}
                      </p>
                    </div>
                  </div>
                  <span className="shrink-0 text-xs font-semibold text-black">
                    {formatVND(item.lineTotal)}
                  </span>
                </div>
              );
            })}
          </div>

          <div className="space-y-2 border-t border-[#eaeaea] pt-4 text-xs">
            <label
              htmlFor="checkout-coupon"
              className="font-semibold text-black"
            >
              {msg('Coupon')}
            </label>
            <div className="flex flex-wrap gap-2">
              <input
                id="checkout-coupon"
                value={couponCode}
                maxLength={50}
                disabled={
                  Boolean(couponPricing) ||
                  couponPreview.isPending ||
                  placeOrderMutation.isPending
                }
                onChange={(event) => {
                  setCouponCode(event.target.value);
                  setCouponError(null);
                }}
                onKeyDown={(event) => {
                  if (event.key !== 'Enter') return;
                  event.preventDefault();
                  if (
                    couponCode.trim() &&
                    !couponPricing &&
                    !couponPreview.isPending
                  )
                    void applyCoupon();
                }}
                className="h-10 min-w-0 flex-1 rounded-md border border-[#eaeaea] px-3 text-black disabled:bg-[#fafafa]"
              />
              {!couponPricing && (
                <button
                  type="button"
                  onClick={() => void applyCoupon()}
                  disabled={
                    !couponCode.trim() ||
                    couponPreview.isPending ||
                    placeOrderMutation.isPending
                  }
                  className="h-10 rounded-md border border-[#eaeaea] px-3 font-semibold text-black disabled:opacity-50"
                >
                  {couponPreview.isPending ? msg('Checking…') : msg('Apply')}
                </button>
              )}
              {appliedCoupon && (
                <button
                  type="button"
                  onClick={removeCoupon}
                  disabled={
                    couponPreview.isPending || placeOrderMutation.isPending
                  }
                  className="h-10 rounded-md border border-[#eaeaea] px-3 font-semibold text-black disabled:opacity-50"
                >
                  {msg('Remove coupon')}
                </button>
              )}
            </div>
            {couponError ? (
              <p role="alert" className="text-red-700">
                {couponError}
              </p>
            ) : couponStale ? (
              <p role="status" className="text-[#71717a]">
                {msg('Reapply or remove this coupon.')}
              </p>
            ) : couponPricing ? (
              <p role="status" className="text-emerald-700">
                {msg('Coupon applied')} {couponPricing.couponCode}.
              </p>
            ) : null}
          </div>

          <div className="space-y-2 border-t border-[#eaeaea] pt-4 text-xs">
            <div className="flex justify-between text-[#71717a]">
              <span>{msg('Subtotal')}</span>
              <span className="font-medium text-[#333333]">
                {formatVND(couponPricing?.subtotal ?? subtotal)}
              </span>
            </div>
            <div className="flex justify-between text-[#71717a]">
              <span>{msg('Standard shipping')}</span>
              <span
                className={`font-medium ${shippingFee ? 'text-[#333333]' : 'text-emerald-700'}`}
              >
                {shippingFee === null
                  ? '—'
                  : shippingFee > 0
                    ? formatVND(shippingFee)
                    : msg('Free')}
              </span>
            </div>
            {freeShippingGap !== null && (
              <p className="text-[11px] text-[#71717a]">
                {msg('Spend another')} {formatVND(freeShippingGap)}{' '}
                {msg('for free shipping.')}
              </p>
            )}
            {couponPricing && (
              <div className="flex justify-between text-emerald-700">
                <span>{msg('Discount')}</span>
                <span>-{formatVND(couponPricing.discountTotal)}</span>
              </div>
            )}
          </div>

          <div className="flex items-baseline justify-between border-t border-[#eaeaea] pt-4">
            <span className="text-xs font-semibold tracking-wider text-black uppercase">
              {msg('Total due')}
            </span>
            <span className="text-xl font-bold text-black">
              {formatVND(grandTotal)}
            </span>
          </div>

          <button
            type="submit"
            disabled={
              placeOrderMutation.isPending ||
              couponPreview.isPending ||
              couponStale
            }
            className="flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-md bg-black text-xs font-semibold tracking-wider text-white uppercase transition hover:bg-[#1f1f1f] disabled:cursor-not-allowed disabled:opacity-60"
          >
            <span>
              {placeOrderMutation.isPending
                ? msg('PLACING ORDER...')
                : msg('PLACE ORDER')}
            </span>
            <ArrowRight className="h-4 w-4" />
          </button>

          <div className="grid grid-cols-2 gap-3 rounded-md border border-[#eaeaea] bg-[#fafafa] p-3 text-[11px] text-[#71717a]">
            <div className="flex items-center gap-1.5">
              <ShieldCheck className="h-4 w-4 shrink-0 text-black" />
              <span>{msg('Automatic stock reservation')}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Truck className="h-4 w-4 shrink-0 text-black" />
              <span>{msg('Delivery in 2–4 days')}</span>
            </div>
          </div>
        </div>
      </aside>
    </form>
  );
};

interface AuthenticatedCheckoutProps {
  customerEmail?: string;
  customerFullName?: string;
}

const AuthenticatedCheckoutWrapper: React.FC<AuthenticatedCheckoutProps> = ({
  customerEmail,
  customerFullName,
}) => {
  const { data: addresses = [], isLoading } = useAddresses();
  const [pickedAddress, setPickedAddress] = useState<CustomerAddress | null>(
    null,
  );

  const defaultAddress =
    pickedAddress ?? addresses.find((a) => a.isDefault) ?? addresses[0] ?? null;

  if (isLoading) {
    return (
      <div className="animate-pulse space-y-4">
        <div className="h-44 rounded-md bg-[#eeeeee]" />
        <div className="h-64 rounded-md bg-[#eeeeee]" />
      </div>
    );
  }

  return (
    <CheckoutFormBody
      key={defaultAddress?.id ?? 'authenticated-manual'}
      isAuthenticated
      customerEmail={customerEmail}
      customerFullName={customerFullName}
      initialAddress={defaultAddress}
      savedAddresses={addresses}
      selectedAddressId={defaultAddress?.id}
      onSelectAddress={setPickedAddress}
    />
  );
};

/**
 * Checkout Page matching Stitch screen_4_checkout_dynamic_qr ([UI-07]) for US-15.
 */
export const CheckoutView: React.FC = () => {
  const isAuthenticated = Boolean(customerTokenStorage.getAccessToken());
  const customer = customerTokenStorage.getCustomerProfile();

  return (
    <main className="mx-auto max-w-[1440px] px-4 py-8 sm:px-6 lg:px-10">
      {/* Header & Step Progress */}
      <div className="mb-8 flex flex-col gap-3 border-b border-[#eaeaea] pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <Link
            to="/cart"
            className="mb-2 inline-flex items-center gap-1.5 text-xs text-[#71717a] hover:text-black"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>{msg('Back to cart')}</span>
          </Link>
          <p className="text-[11px] font-semibold tracking-[0.08em] text-[#71717a] uppercase">
            {msg('ATELIER CHECKOUT')}
          </p>
          <h1 className="mt-1 text-2xl font-medium tracking-tight text-black sm:text-3xl">
            {msg('Checkout & delivery')}
          </h1>
        </div>

        <nav className="flex items-center gap-3 text-[11px] font-semibold tracking-wider uppercase">
          <Link to="/cart" className="text-[#71717a] hover:text-black">
            {msg('01 Cart')}
          </Link>
          <span className="text-[#cfc4c5]">/</span>
          <span className="text-black">{msg('02 Checkout')}</span>
          <span className="text-[#cfc4c5]">/</span>
          <span className="text-[#71717a]">{msg('03 Complete')}</span>
        </nav>
      </div>

      {isAuthenticated ? (
        <AuthenticatedCheckoutWrapper
          customerEmail={customer?.email}
          customerFullName={customer?.fullName}
        />
      ) : (
        <CheckoutFormBody isAuthenticated={false} />
      )}
    </main>
  );
};
