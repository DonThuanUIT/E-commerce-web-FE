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
import { ProductImage } from '../../../shared/components/ProductImage';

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
        <div className="h-10 w-64 rounded-xs bg-mist" />
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-7">
            <div className="h-44 rounded-xs bg-mist" />
            <div className="h-64 rounded-xs bg-mist" />
          </div>
          <div className="h-80 rounded-xs bg-mist lg:col-span-5" />
        </div>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="flex min-h-[50vh] flex-col items-center justify-center rounded-xs border border-dashed border-line bg-white px-6 py-16 text-center">
        <ShoppingBag className="h-10 w-10 text-ink-soft" />
        <h2 className="mt-4 text-lg font-semibold text-ink">
          {msg('No items to check out')}
        </h2>
        <p className="mt-1.5 max-w-md text-sm text-ink-soft">
          {msg('Your cart is empty.')}
        </p>
        <Link
          to="/products"
          className="mt-6 inline-flex h-11 items-center gap-2 rounded-xs bg-wine px-6 text-sm font-medium text-white hover:bg-wine-deep"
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
          <div className="rounded-xs border border-danger/40 bg-mist-light px-4 py-3 text-sm text-danger">
            {submitError}
          </div>
        )}

        {/* Section 1: Contact Information */}
        <section className="rounded-xs border border-line bg-white p-6">
          <div className="mb-4 flex items-center justify-between border-b border-line pb-3">
            <div className="flex items-center gap-2.5">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-wine text-[13px] font-semibold text-white">
                1
              </span>
              <h2 className="text-sm font-semibold text-ink">
                {msg('Contact details')}
              </h2>
            </div>
            {!isAuthenticated && (
              <Link
                to={`/auth/login?redirect=${encodeURIComponent('/checkout')}`}
                className="text-sm font-medium text-ink underline underline-offset-2"
              >
                {msg('Already registered? Sign in')}
              </Link>
            )}
          </div>

          {isAuthenticated ? (
            <div className="grid grid-cols-1 gap-3 rounded-xs border border-line bg-mist-light p-4 sm:grid-cols-2">
              <div>
                <p className="text-[13px] font-semibold text-ink-soft">
                  {msg('Customer account')}
                </p>
                <p className="mt-1 text-sm font-semibold text-ink">
                  {customerFullName || msg('ATELIER customer')}
                </p>
              </div>
              <div>
                <p className="text-[13px] font-semibold text-ink-soft">
                  {msg('Order confirmation email')}
                </p>
                <p className="mt-1 text-sm font-medium text-ink">
                  {customerEmail}
                </p>
              </div>
            </div>
          ) : (
            <div className="space-y-1.5">
              <label
                htmlFor="checkout-guest-email"
                className="block text-[13px] font-semibold text-ink-soft"
              >
                {msg('Order notification email')}
              </label>
              <input
                id="checkout-guest-email"
                type="email"
                value={guestEmail}
                onChange={(e) => setGuestEmail(e.target.value)}
                placeholder={msg('customer@example.com')}
                className={`h-11 w-full rounded-xs border px-3 text-sm text-ink focus:outline-none ${
                  fieldErrors.guestEmail
                    ? 'border-danger'
                    : 'border-line focus:border-wine'
                }`}
              />
              {fieldErrors.guestEmail && (
                <p className="text-sm text-danger">{fieldErrors.guestEmail}</p>
              )}
              <p className="text-[13px] text-ink-soft">
                {msg('Checkout as a guest. We will email your order details.')}
              </p>
            </div>
          )}
        </section>

        {/* Section 2: Delivery Information */}
        <section className="rounded-xs border border-line bg-white p-6">
          <div className="mb-4 flex items-center justify-between border-b border-line pb-3">
            <div className="flex items-center gap-2.5">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-wine text-[13px] font-semibold text-white">
                2
              </span>
              <h2 className="text-sm font-semibold text-ink">
                {msg('Shipping address')}
              </h2>
            </div>
            {isAuthenticated && (
              <Link
                to="/account/addresses"
                className="inline-flex items-center gap-1 text-sm font-medium text-ink-soft hover:text-ink"
              >
                <MapPin className="h-3.5 w-3.5" />
                <span>{msg('Manage address book')}</span>
              </Link>
            )}
          </div>

          {isAuthenticated && savedAddresses.length > 0 && onSelectAddress && (
            <div className="mb-5 space-y-2">
              <p className="text-[13px] font-semibold text-ink-soft">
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
                      className={`cursor-pointer rounded-xs border p-3 text-left transition ${
                        selected
                          ? 'border-ink bg-mist-light ring-1 ring-wine'
                          : 'border-line bg-white hover:border-ink'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate text-sm font-semibold text-ink">
                          {addr.recipientName}
                        </span>
                        {addr.isDefault && (
                          <span className="rounded-xs bg-wine px-1.5 py-0.5 text-[13px] font-semibold text-white">
                            {msg('Default')}
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-[13px] text-ink-soft">
                        {addr.phone}
                      </p>
                      <p className="mt-0.5 line-clamp-2 text-[13px] text-ink">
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
                  className="block text-[13px] font-semibold text-ink-soft"
                >
                  {msg('Recipient name *')}
                </label>
                <input
                  id="checkout-name"
                  type="text"
                  value={recipientName}
                  onChange={(e) => setRecipientName(e.target.value)}
                  placeholder="Nguyễn Văn A"
                  className={`h-11 w-full rounded-xs border px-3 text-sm text-ink focus:outline-none ${
                    fieldErrors.recipientName
                      ? 'border-danger'
                      : 'border-line focus:border-wine'
                  }`}
                />
                {fieldErrors.recipientName && (
                  <p className="text-sm text-danger">
                    {fieldErrors.recipientName}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="checkout-phone"
                  className="block text-[13px] font-semibold text-ink-soft"
                >
                  {msg('Phone number *')}
                </label>
                <input
                  id="checkout-phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="0912345678"
                  className={`h-11 w-full rounded-xs border px-3 text-sm text-ink focus:outline-none ${
                    fieldErrors.phone
                      ? 'border-danger'
                      : 'border-line focus:border-wine'
                  }`}
                />
                {fieldErrors.phone && (
                  <p className="text-sm text-danger">{fieldErrors.phone}</p>
                )}
              </div>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="checkout-address"
                className="block text-[13px] font-semibold text-ink-soft"
              >
                {msg('Full shipping address *')}
              </label>
              <input
                id="checkout-address"
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder={msg('House number, street, ward, district, city')}
                className={`h-11 w-full rounded-xs border px-3 text-sm text-ink focus:outline-none ${
                  fieldErrors.address
                    ? 'border-danger'
                    : 'border-line focus:border-wine'
                }`}
              />
              {fieldErrors.address && (
                <p className="text-sm text-danger">{fieldErrors.address}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="checkout-note"
                className="block text-[13px] font-semibold text-ink-soft"
              >
                {msg('Delivery notes (optional)')}
              </label>
              <textarea
                id="checkout-note"
                rows={2}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder={msg('e.g. Deliver during business hours')}
                className={`w-full rounded-xs border p-3 text-sm text-ink focus:outline-none ${
                  fieldErrors.note
                    ? 'border-danger'
                    : 'border-line focus:border-wine'
                }`}
              />
              {fieldErrors.note && (
                <p className="text-sm text-danger">{fieldErrors.note}</p>
              )}
            </div>
          </div>
        </section>

        {/* Section 3: Shipping & Payment Method */}
        <section className="rounded-xs border border-line bg-white p-6">
          <div className="mb-4 flex items-center justify-between border-b border-line pb-3">
            <div className="flex items-center gap-2.5">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-wine text-[13px] font-semibold text-white">
                3
              </span>
              <h2 className="text-sm font-semibold text-ink">
                {msg('Payment & delivery')}
              </h2>
            </div>
            <span className="inline-flex items-center gap-1 text-[13px] text-ink-soft">
              <Lock className="h-3 w-3" />
              <span>{msg('Order security')}</span>
            </span>
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between rounded-xs border border-ink bg-mist-light p-4">
              <div className="flex items-center gap-3">
                <CheckCircle2 className="h-4 w-4 text-ink" />
                <div>
                  <p className="text-sm font-semibold text-ink">
                    {msg('Place order and pay later')}
                  </p>
                  <p className="mt-0.5 text-[13px] text-ink-soft">
                    {msg(
                      'Stock is reserved immediately. Pay on delivery or follow the transfer instructions.',
                    )}
                  </p>
                </div>
              </div>
              <CreditCard className="h-5 w-5 text-ink-soft" />
            </div>

            {sandbox && (
              <div className="flex items-center justify-between rounded-xs border border-line bg-white p-4">
                <div className="flex items-center gap-3">
                  <QrCode className="h-4 w-4 text-ink-soft" />
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-semibold text-ink">
                        {msg('Test QR payment')}
                      </p>
                      <span className="rounded-xs bg-mist-light px-1.5 py-0.5 text-[13px] font-semibold text-ink-soft">
                        {msg('SePay Sandbox')}
                      </span>
                    </div>
                    <p className="mt-0.5 text-[13px] text-ink-soft">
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
        <div className="sticky top-24 space-y-5 rounded-xs border border-line bg-white p-6">
          <div className="flex items-center justify-between border-b border-line pb-4">
            <h2 className="text-base font-semibold text-ink">
              {msg('Your order (')}
              {itemCount} {msg('items)')}
            </h2>
            <Link
              to="/cart"
              className="text-sm font-medium text-ink-soft underline underline-offset-2 hover:text-ink"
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
                  className="flex items-center justify-between gap-3 border-b border-line pb-3 last:border-b-0 last:pb-0"
                >
                  <div className="flex items-center gap-3">
                    <ProductImage
                      src={item.variant.imageUrl}
                      alt={item.variant.productName}
                      className="h-16 w-12 shrink-0 bg-mist object-cover"
                    />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-ink">
                        {item.variant.productName}
                      </p>
                      <p className="text-[13px] text-ink-soft">
                        {optionsLabel || item.variant.sku} {msg('• Qty:')}{' '}
                        {item.quantity}
                      </p>
                    </div>
                  </div>
                  <span className="shrink-0 text-sm font-semibold text-ink">
                    {formatVND(item.lineTotal)}
                  </span>
                </div>
              );
            })}
          </div>

          <div className="space-y-2 border-t border-line pt-4 text-sm">
            <label htmlFor="checkout-coupon" className="font-semibold text-ink">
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
                className="h-10 min-w-0 flex-1 rounded-xs border border-line px-3 text-ink disabled:bg-mist-light"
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
                  className="h-10 rounded-xs border border-line px-3 font-semibold text-ink disabled:opacity-50"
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
                  className="h-10 rounded-xs border border-line px-3 font-semibold text-ink disabled:opacity-50"
                >
                  {msg('Remove coupon')}
                </button>
              )}
            </div>
            {couponError ? (
              <p role="alert" className="text-danger">
                {couponError}
              </p>
            ) : couponStale ? (
              <p role="status" className="text-ink-soft">
                {msg('Reapply or remove this coupon.')}
              </p>
            ) : couponPricing ? (
              <p role="status" className="text-ok">
                {msg('Coupon applied')} {couponPricing.couponCode}.
              </p>
            ) : null}
          </div>

          <div className="space-y-2 border-t border-line pt-4 text-sm">
            <div className="flex justify-between text-ink-soft">
              <span>{msg('Subtotal')}</span>
              <span className="font-medium text-ink">
                {formatVND(couponPricing?.subtotal ?? subtotal)}
              </span>
            </div>
            <div className="flex justify-between text-ink-soft">
              <span>{msg('Standard shipping')}</span>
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
            {couponPricing && (
              <div className="flex justify-between text-ok">
                <span>{msg('Discount')}</span>
                <span>-{formatVND(couponPricing.discountTotal)}</span>
              </div>
            )}
          </div>

          <div className="flex items-baseline justify-between border-t border-line pt-4">
            <span className="text-sm font-semibold text-ink">
              {msg('Total due')}
            </span>
            <span className="text-xl font-bold text-ink">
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
            className="flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-xs bg-wine text-sm font-semibold text-white transition hover:bg-wine-deep disabled:cursor-not-allowed disabled:opacity-60"
          >
            <span>
              {placeOrderMutation.isPending
                ? msg('PLACING ORDER...')
                : msg('PLACE ORDER')}
            </span>
            <ArrowRight className="h-4 w-4" />
          </button>

          <div className="grid grid-cols-2 gap-3 rounded-xs border border-line bg-mist-light p-3 text-[13px] text-ink-soft">
            <div className="flex items-center gap-1.5">
              <ShieldCheck className="h-4 w-4 shrink-0 text-ink" />
              <span>{msg('Automatic stock reservation')}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Truck className="h-4 w-4 shrink-0 text-ink" />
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
        <div className="h-44 rounded-xs bg-mist" />
        <div className="h-64 rounded-xs bg-mist" />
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
      <div className="mb-8 flex flex-col gap-3 border-b border-line pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <Link
            to="/cart"
            className="mb-2 inline-flex items-center gap-1.5 text-sm text-ink-soft hover:text-ink"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>{msg('Back to cart')}</span>
          </Link>
          <p className="text-[13px] font-semibold text-ink-soft">
            {msg('ATELIER CHECKOUT')}
          </p>
          <h1 className="mt-1 text-2xl font-medium text-ink sm:text-3xl">
            {msg('Checkout & delivery')}
          </h1>
        </div>

        <nav className="flex items-center gap-3 text-[13px] font-semibold">
          <Link to="/cart" className="text-ink-soft hover:text-ink">
            {msg('01 Cart')}
          </Link>
          <span className="text-line-muted">/</span>
          <span className="text-ink">{msg('02 Checkout')}</span>
          <span className="text-line-muted">/</span>
          <span className="text-ink-soft">{msg('03 Complete')}</span>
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
