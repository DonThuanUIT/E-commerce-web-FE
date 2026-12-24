import { attributeLabel } from '../../../shared/i18n/labels.ts';
import { msg } from '../../../shared/i18n/language.ts';
import { useSandboxEnabled } from '../services/sepay';
import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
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
import type { CheckoutPaymentMethod, CouponPricing } from '../types/orderType';
import {
  validatePlaceOrderPayload,
  type CheckoutFieldErrors,
} from '../utils/orderValidation';
import { ProductImage } from '../../../shared/components/ProductImage';
import { StatusMark } from '../../../shared/components/statusMark';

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
  paymentMethod: CheckoutPaymentMethod;
  onSelectPaymentMethod: (method: CheckoutPaymentMethod) => void;
}

const CheckoutFormBody: React.FC<CheckoutFormBodyProps> = ({
  isAuthenticated,
  customerEmail,
  customerFullName,
  initialAddress,
  savedAddresses = [],
  selectedAddressId,
  onSelectAddress,
  paymentMethod,
  onSelectPaymentMethod,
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
        state: {
          placedOrder,
          paymentMethod: sandbox ? paymentMethod : 'cod',
        },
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
      <div className="grid animate-pulse grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1fr)_400px] lg:gap-12 xl:grid-cols-[minmax(0,1fr)_480px] xl:gap-24">
        <div className="space-y-6">
          <div className="h-32 bg-mist" />
          <div className="h-80 bg-mist" />
        </div>
        <div className="h-120 bg-mist-light" />
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="border-t border-ink pt-10">
        <h2 className="type-h2">{msg('No items to check out')}</h2>
        <p className="max-w-xl pt-2 pb-6 text-ink-soft">
          {msg('Your cart is empty.')}
        </p>
        <Link to="/products" className="btn btn-primary">
          {msg('Explore store')}
        </Link>
      </div>
    );
  }

  const invalidFieldCount = Object.keys(fieldErrors).length;

  return (
    <form
      onSubmit={handleSubmit}
      className="grid grid-cols-1 items-start gap-10 lg:grid-cols-[minmax(0,1fr)_400px] lg:gap-12 xl:grid-cols-[minmax(0,1fr)_480px] xl:gap-24"
    >
      <div className="min-w-0">
        {/* Small screens: the summary sits below the form */}
        <a
          href="#checkout-summary"
          className="mb-6 flex min-h-13 items-center justify-between gap-4 bg-mist-light px-4 py-2 text-sm lg:hidden"
        >
          <span>{msg('{0} item(s), view summary', itemCount)}</span>
          <b className="text-lg whitespace-nowrap">{formatVND(grandTotal)}</b>
        </a>

        <section
          aria-labelledby="checkout-contact-title"
          className="border-t border-ink pt-6 pb-8 lg:pb-12"
        >
          <div className="flex flex-wrap items-center justify-between gap-x-6 pb-3">
            <h2 id="checkout-contact-title" className="type-h3">
              {msg('Contact')}
            </h2>
            {!isAuthenticated && (
              <Link
                to={`/auth/login?redirect=${encodeURIComponent('/checkout')}`}
                className="btn btn-text"
              >
                {msg('Already registered? Sign in')}
              </Link>
            )}
          </div>

          {isAuthenticated ? (
            <>
              <p className="font-semibold">
                {customerFullName || msg('ATELIER customer')}
              </p>
              <p className="pt-2 text-sm text-ink-soft">
                {msg('Order confirmation email')}
              </p>
              <p className="font-semibold wrap-anywhere">{customerEmail}</p>
            </>
          ) : (
            <div>
              <label htmlFor="checkout-guest-email" className="field-label">
                {msg('Order notification email')}
              </label>
              <input
                id="checkout-guest-email"
                type="email"
                value={guestEmail}
                onChange={(e) => setGuestEmail(e.target.value)}
                placeholder={msg('customer@example.com')}
                aria-invalid={Boolean(fieldErrors.guestEmail)}
                aria-describedby="checkout-guest-email-error"
                className="field"
              />
              <p
                id="checkout-guest-email-error"
                role="alert"
                className="field-error empty:hidden"
              >
                {fieldErrors.guestEmail}
              </p>
              <p className="pt-1.5 text-sm text-ink-soft">
                {msg('Checkout as a guest. We will email your order details.')}
              </p>
            </div>
          )}
        </section>

        <section
          aria-labelledby="checkout-address-title"
          className="border-t border-ink pt-6 pb-8 lg:pb-12"
        >
          <div className="flex flex-wrap items-center justify-between gap-x-6">
            <h2 id="checkout-address-title" className="type-h3">
              {msg('Shipping address')}
            </h2>
            {isAuthenticated && (
              <Link to="/account/addresses" className="btn btn-text">
                {msg('Manage address book')}
              </Link>
            )}
          </div>

          {isAuthenticated && savedAddresses.length > 0 && onSelectAddress && (
            <>
              <p className="pt-1 text-sm text-ink-soft">
                {msg('Choose a saved address, or edit the details below.')}
              </p>
              <div className="grid grid-cols-1 gap-3 pt-3 sm:grid-cols-2 xl:grid-cols-3">
                {savedAddresses.map((addr) => {
                  const selected = selectedAddressId === addr.id;
                  return (
                    <button
                      key={addr.id}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => onSelectAddress(addr)}
                      className="flex cursor-pointer items-start gap-3 rounded-xs border border-field p-4 text-left text-sm hover:bg-mist-light aria-pressed:border-wine aria-pressed:ring-1 aria-pressed:ring-wine aria-pressed:ring-inset"
                    >
                      <span
                        aria-hidden="true"
                        className={`mt-0.5 grid size-4.5 shrink-0 place-items-center rounded-full border ${selected ? 'border-wine' : 'border-field'}`}
                      >
                        {selected && (
                          <span className="size-2.5 rounded-full bg-wine" />
                        )}
                      </span>
                      <span className="min-w-0">
                        <span className="block text-[15px] font-semibold wrap-anywhere">
                          {addr.recipientName}
                        </span>
                        {addr.isDefault && (
                          <span className="block font-medium text-wine">
                            {msg('Default')}
                          </span>
                        )}
                        <span className="block">{addr.phone}</span>
                        <span className="line-clamp-3">
                          {formatFullAddress(addr)}
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </>
          )}

          <div className="grid gap-4.5 pt-6">
            <div className="grid grid-cols-1 gap-x-5 gap-y-4.5 sm:grid-cols-2">
              <div>
                <label htmlFor="checkout-name" className="field-label">
                  {msg('Recipient name *')}
                </label>
                <input
                  id="checkout-name"
                  type="text"
                  value={recipientName}
                  onChange={(e) => setRecipientName(e.target.value)}
                  placeholder="Nguyễn Văn A"
                  aria-invalid={Boolean(fieldErrors.recipientName)}
                  aria-describedby="checkout-name-error"
                  className="field"
                />
                <p
                  id="checkout-name-error"
                  role="alert"
                  className="field-error empty:hidden"
                >
                  {fieldErrors.recipientName}
                </p>
              </div>
              <div>
                <label htmlFor="checkout-phone" className="field-label">
                  {msg('Phone number *')}
                </label>
                <input
                  id="checkout-phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="0912345678"
                  aria-invalid={Boolean(fieldErrors.phone)}
                  aria-describedby="checkout-phone-error"
                  className="field"
                />
                <p
                  id="checkout-phone-error"
                  role="alert"
                  className="field-error empty:hidden"
                >
                  {fieldErrors.phone}
                </p>
              </div>
            </div>
            <div>
              <label htmlFor="checkout-address" className="field-label">
                {msg('Full shipping address *')}
              </label>
              <input
                id="checkout-address"
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder={msg('House number, street, ward, district, city')}
                aria-invalid={Boolean(fieldErrors.address)}
                aria-describedby="checkout-address-error"
                className="field"
              />
              <p
                id="checkout-address-error"
                role="alert"
                className="field-error empty:hidden"
              >
                {fieldErrors.address}
              </p>
            </div>
            <div>
              <label htmlFor="checkout-note" className="field-label">
                {msg('Delivery notes (optional)')}
              </label>
              <textarea
                id="checkout-note"
                rows={2}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder={msg('e.g. Deliver during business hours')}
                aria-invalid={Boolean(fieldErrors.note)}
                aria-describedby="checkout-note-error"
                className="field"
              />
              <p
                id="checkout-note-error"
                role="alert"
                className="field-error empty:hidden"
              >
                {fieldErrors.note}
              </p>
            </div>
          </div>
        </section>

        <section
          aria-labelledby="checkout-payment-title"
          className="border-t border-ink pt-6"
        >
          <h2 id="checkout-payment-title" className="type-h3 pb-3">
            {msg('How you pay')}
          </h2>
          {sandbox ? (
            <div
              role="radiogroup"
              aria-labelledby="checkout-payment-title"
              className="grid grid-cols-1 gap-3 sm:grid-cols-2"
            >
              <PaymentOption
                value="cod"
                selected={paymentMethod}
                onSelect={onSelectPaymentMethod}
                title={msg('Cash on delivery')}
                description={msg('Pay the courier when your order arrives.')}
              />
              <PaymentOption
                value="qr"
                selected={paymentMethod}
                onSelect={onSelectPaymentMethod}
                title={msg('Bank transfer by QR code')}
                description={msg(
                  'The QR code is created right after you place the order. Unpaid orders are cancelled when time runs out.',
                )}
                note={msg('SePay test payment, no real money is sent.')}
              />
            </div>
          ) : (
            <>
              <p className="font-semibold">{msg('Cash on delivery')}</p>
              <p className="pt-1 text-ink-soft">
                {msg('Pay the courier when your order arrives.')}
              </p>
            </>
          )}
        </section>
      </div>

      <aside
        id="checkout-summary"
        aria-labelledby="checkout-summary-title"
        className="-mx-5 bg-mist-light px-5 py-7 lg:sticky lg:top-6 lg:mx-0 lg:p-8"
      >
        <div className="flex items-center justify-between gap-4 pb-4">
          <h2 id="checkout-summary-title" className="type-h3">
            {msg('Your items')}
          </h2>
          <Link to="/cart" className="btn btn-text">
            {msg('Edit cart')}
          </Link>
        </div>

        <ul className="grid gap-4 pb-5 lg:max-h-96 lg:overflow-y-auto">
          {items.map((item) => {
            const optionsLabel = item.variant.attributes
              .map((a) => attributeLabel(a.value))
              .join(', ');

            return (
              <li
                key={item.id}
                className="grid grid-cols-[64px_minmax(0,1fr)_auto] items-start gap-4"
              >
                <ProductImage
                  src={item.variant.imageUrl}
                  alt={item.variant.productName}
                  className="block aspect-4/5 w-full bg-mist object-cover"
                />
                <div className="min-w-0">
                  <p className="font-semibold">{item.variant.productName}</p>
                  <p className="text-sm text-ink-soft">
                    {optionsLabel || item.variant.sku},{' '}
                    {msg('quantity {0}', item.quantity)}
                  </p>
                </div>
                <p className="whitespace-nowrap">{formatVND(item.lineTotal)}</p>
              </li>
            );
          })}
        </ul>

        <div className="border-t border-line py-5">
          {couponPricing ? (
            <div className="flex flex-wrap items-center justify-between gap-x-4">
              <p role="status">
                <StatusMark tone="ok">
                  {msg('Coupon applied')} {couponPricing.couponCode}
                </StatusMark>
              </p>
              <button
                type="button"
                onClick={removeCoupon}
                disabled={
                  couponPreview.isPending || placeOrderMutation.isPending
                }
                className="btn btn-text"
              >
                {msg('Remove coupon')}
              </button>
            </div>
          ) : (
            <>
              <label htmlFor="checkout-coupon" className="field-label">
                {msg('Coupon')}
              </label>
              <div className="flex flex-wrap gap-2">
                <input
                  id="checkout-coupon"
                  value={couponCode}
                  maxLength={50}
                  disabled={
                    couponPreview.isPending || placeOrderMutation.isPending
                  }
                  onChange={(event) => {
                    setCouponCode(event.target.value);
                    setCouponError(null);
                  }}
                  onKeyDown={(event) => {
                    if (event.key !== 'Enter') return;
                    event.preventDefault();
                    if (couponCode.trim() && !couponPreview.isPending)
                      void applyCoupon();
                  }}
                  aria-invalid={Boolean(couponError)}
                  aria-describedby={
                    couponError ? 'checkout-coupon-error' : undefined
                  }
                  className="field min-w-0 flex-1"
                />
                <button
                  type="button"
                  onClick={() => void applyCoupon()}
                  disabled={
                    !couponCode.trim() ||
                    couponPreview.isPending ||
                    placeOrderMutation.isPending
                  }
                  className="btn btn-outline px-5"
                >
                  {couponPreview.isPending ? msg('Checking…') : msg('Apply')}
                </button>
                {appliedCoupon && (
                  <button
                    type="button"
                    onClick={removeCoupon}
                    disabled={
                      couponPreview.isPending || placeOrderMutation.isPending
                    }
                    className="btn btn-text"
                  >
                    {msg('Remove coupon')}
                  </button>
                )}
              </div>
              {couponError ? (
                <p
                  id="checkout-coupon-error"
                  role="alert"
                  className="field-error"
                >
                  {couponError}
                </p>
              ) : couponStale ? (
                <p role="status" className="pt-1.5 text-sm text-ink-soft">
                  {msg('Reapply or remove this coupon.')}
                </p>
              ) : null}
            </>
          )}
        </div>

        <dl aria-live="polite" className="grid gap-2 border-t border-line pt-4">
          <div className="flex items-baseline justify-between gap-4">
            <dt>{msg('Subtotal')}</dt>
            <dd className="whitespace-nowrap">
              {formatVND(couponPricing?.subtotal ?? subtotal)}
            </dd>
          </div>
          <div className="flex items-baseline justify-between gap-4">
            <dt>{msg('Standard shipping')}</dt>
            <dd className="whitespace-nowrap">
              {shippingFee === null
                ? '—'
                : shippingFee > 0
                  ? formatVND(shippingFee)
                  : msg('Free')}
            </dd>
          </div>
          {couponPricing && (
            <div className="flex items-baseline justify-between gap-4 text-ok">
              <dt>{msg('Discount')}</dt>
              <dd className="whitespace-nowrap">
                -{formatVND(couponPricing.discountTotal)}
              </dd>
            </div>
          )}
          <div className="mt-2 flex flex-wrap items-center justify-between gap-x-4 border-t border-ink pt-4">
            <dt className="font-semibold">{msg('Total due')}</dt>
            <dd className="type-h2 whitespace-nowrap">
              {formatVND(grandTotal)}
            </dd>
          </div>
        </dl>
        {freeShippingGap !== null && (
          <p className="pt-2 text-sm text-ink-soft">
            {msg('Spend another')} {formatVND(freeShippingGap)}{' '}
            {msg('for free shipping.')}
          </p>
        )}

        <div className="pt-6">
          {submitError && (
            <p role="alert" className="notice mb-4 bg-white text-danger">
              {submitError}
            </p>
          )}
          <button
            type="submit"
            disabled={
              placeOrderMutation.isPending ||
              couponPreview.isPending ||
              couponStale
            }
            className="btn btn-primary w-full"
          >
            {placeOrderMutation.isPending
              ? msg('Placing order…')
              : msg('Place order')}
          </button>
          {invalidFieldCount > 0 && (
            <p
              role="alert"
              className="pt-3 text-center text-sm font-semibold text-danger"
            >
              {msg('Fields to check: {0}', invalidFieldCount)}
            </p>
          )}
          <p className="pt-3 text-center text-sm text-ink-soft">
            {sandbox && paymentMethod === 'qr'
              ? msg('The next page shows your QR code.')
              : msg('No payment is needed at this step.')}{' '}
            {msg('Delivery in 2–4 days')}.
          </p>
        </div>
      </aside>
    </form>
  );
};

interface PaymentOptionProps {
  value: CheckoutPaymentMethod;
  selected: CheckoutPaymentMethod;
  onSelect: (method: CheckoutPaymentMethod) => void;
  title: string;
  description: string;
  note?: string;
}

/** One payment method, shown as a card that acts as a radio button. */
function PaymentOption({
  value,
  selected,
  onSelect,
  title,
  description,
  note,
}: PaymentOptionProps) {
  const id = `checkout-payment-${value}`;
  return (
    <label
      htmlFor={id}
      className="flex cursor-pointer items-start gap-3 rounded-xs border border-field p-4 hover:bg-mist-light has-checked:border-wine has-checked:ring-1 has-checked:ring-wine has-checked:ring-inset"
    >
      <input
        id={id}
        type="radio"
        name="checkout-payment"
        value={value}
        checked={selected === value}
        onChange={() => onSelect(value)}
        aria-labelledby={`${id}-title`}
        aria-describedby={`${id}-description`}
        className="mt-0.5 size-4.5 shrink-0 accent-wine"
      />
      <span className="min-w-0">
        <span id={`${id}-title`} className="block font-semibold">
          {title}
        </span>
        <span
          id={`${id}-description`}
          className="block pt-1 text-sm text-ink-soft"
        >
          {description}
          {note && <span className="block pt-1 text-warn">{note}</span>}
        </span>
      </span>
    </label>
  );
}

interface AuthenticatedCheckoutProps {
  customerEmail?: string;
  customerFullName?: string;
  paymentMethod: CheckoutPaymentMethod;
  onSelectPaymentMethod: (method: CheckoutPaymentMethod) => void;
}

const AuthenticatedCheckoutWrapper: React.FC<AuthenticatedCheckoutProps> = ({
  customerEmail,
  customerFullName,
  paymentMethod,
  onSelectPaymentMethod,
}) => {
  const { data: addresses = [], isLoading } = useAddresses();
  const [pickedAddress, setPickedAddress] = useState<CustomerAddress | null>(
    null,
  );

  const defaultAddress =
    pickedAddress ?? addresses.find((a) => a.isDefault) ?? addresses[0] ?? null;

  if (isLoading) {
    return (
      <div className="animate-pulse space-y-6">
        <div className="h-32 bg-mist" />
        <div className="h-80 bg-mist" />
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
      paymentMethod={paymentMethod}
      onSelectPaymentMethod={onSelectPaymentMethod}
    />
  );
};

/**
 * Checkout for guests and signed-in customers (US-15).
 */
export const CheckoutView: React.FC = () => {
  const isAuthenticated = Boolean(customerTokenStorage.getAccessToken());
  const customer = customerTokenStorage.getCustomerProfile();
  // Kept here because picking another saved address remounts the form.
  const [paymentMethod, setPaymentMethod] =
    useState<CheckoutPaymentMethod>('cod');

  return (
    <main className="page-frame pb-18 lg:pb-28">
      <h1 className="type-h1 pt-7 pb-5 lg:pt-12 lg:pb-7">{msg('Payment')}</h1>

      {isAuthenticated ? (
        <AuthenticatedCheckoutWrapper
          customerEmail={customer?.email}
          customerFullName={customer?.fullName}
          paymentMethod={paymentMethod}
          onSelectPaymentMethod={setPaymentMethod}
        />
      ) : (
        <CheckoutFormBody
          isAuthenticated={false}
          paymentMethod={paymentMethod}
          onSelectPaymentMethod={setPaymentMethod}
        />
      )}
    </main>
  );
};
