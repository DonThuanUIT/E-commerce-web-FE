import { attributeLabel } from '../../../shared/i18n/labels.ts';
import { msg } from '../../../shared/i18n/language.ts';
import { useSandboxConfig } from '../services/sepay';
import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ApiRequestError } from '../../../shared/api/apiRequestError';
import { localizeApiError } from '../../../shared/api/localizeApiError';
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
import type { CouponPricing, PlaceOrderPayload } from '../types/orderType';
import {
  validatePlaceOrderPayload,
  type CheckoutFieldErrors,
} from '../utils/orderValidation';
import {
  availablePaymentChoice,
  paymentChoiceStorage,
  type PaymentChoice,
} from '../utils/paymentChoice';
import { CheckoutField } from './checkoutField';
import { CouponField } from './couponField';
import { PaymentOptions } from './paymentOptions';
import { SummaryItem } from './summaryItem';

const CHECKOUT_GRID =
  'desk:grid desk:grid-cols-[minmax(0,1fr)_420px] desk:items-start desk:gap-14';
const SECTION = 'border-b border-line py-8 last:border-b-0 desk:py-10';
const SECTION_HEAD = 'mb-4 flex flex-wrap items-center justify-between gap-x-4';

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
  /** Held by the page so the chosen payment method stays synced across checkout. */
  paymentChoice: PaymentChoice;
  onPaymentChoiceChange: (choice: PaymentChoice) => void;
}

const CheckoutFormBody: React.FC<CheckoutFormBodyProps> = ({
  isAuthenticated,
  customerEmail,
  customerFullName,
  initialAddress,
  savedAddresses = [],
  selectedAddressId,
  onSelectAddress,
  paymentChoice: selectedPayment,
  onPaymentChoiceChange,
}) => {
  const navigate = useNavigate();
  const sandboxConfig = useSandboxConfig();
  const {
    cart,
    items,
    itemCount,
    subtotal,
    isLoading: isCartLoading,
    refetch: refetchCart,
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
  // The server refuses a bank transfer of zero.
  const qrAvailable = sandboxConfig.data === true && grandTotal > 0;
  const paymentChoice = availablePaymentChoice(selectedPayment, qrAvailable);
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
      setCouponError(localizeApiError(err, msg('Could not check coupon.')));
    }
  };

  const removeCoupon = () => {
    setAppliedCoupon(null);
    setCouponCode('');
    setCouponError(null);
    setCouponNeedsRefresh(false);
  };

  const handleSelectSavedAddress = (addr: CustomerAddress) => {
    onSelectAddress?.(addr);
    setRecipientName(addr.recipientName);
    setPhone(addr.phone);
    setAddress(formatFullAddress(addr));
    setFieldErrors((prev) => {
      const next = { ...prev };
      delete next.recipientName;
      delete next.phone;
      delete next.address;
      return next;
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (couponPreview.isPending || couponStale || placeOrderMutation.isPending)
      return;
    setSubmitError(null);

    const payload: PlaceOrderPayload = {
      recipientName: recipientName.trim(),
      phone: phone.trim(),
      address: address.trim(),
      note: note.trim() || undefined,
      guestEmail: isAuthenticated ? undefined : guestEmail.trim(),
      couponCode: couponPricing?.couponCode,
      expectedGrandTotal:
        couponPricing?.grandTotal ??
        (shippingFee !== null ? grandTotal : undefined),
      paymentMethod: paymentChoice === 'qr' ? 'BANK_TRANSFER' : 'COD',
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
      paymentChoiceStorage.save(placedOrder.order.id, paymentChoice);
      navigate('/order-success', {
        replace: true,
        state: { placedOrder, paymentChoice },
      });
    } catch (err) {
      if (
        err instanceof ApiRequestError &&
        err.code === 'COUPON_TOTAL_CHANGED'
      ) {
        void refetchCart();
        if (appliedCoupon) {
          setCouponNeedsRefresh(true);
          setCouponError(localizeApiError(err, msg('Could not check coupon.')));
        }
        setSubmitError(
          msg(
            'Your cart or order total has changed. Please review your order and try again.',
          ),
        );
      } else if (
        err instanceof ApiRequestError &&
        err.code.startsWith('COUPON_')
      ) {
        setCouponNeedsRefresh(true);
        setCouponError(localizeApiError(err, msg('Could not check coupon.')));
      } else if (
        err instanceof ApiRequestError &&
        err.code === 'NOT_FOUND' &&
        payload.paymentMethod === 'BANK_TRANSFER'
      ) {
        // An administrator switched QR payment off while this page was open.
        void sandboxConfig.refetch();
        setSubmitError(
          msg(
            'QR payment is currently unavailable. Your order was not placed. Order again to pay on delivery.',
          ),
        );
      } else {
        setSubmitError(
          localizeApiError(err, msg('Could not place order. Try again.')),
        );
      }
    }
  };

  if (isCartLoading) return <CheckoutSkeleton />;

  if (items.length === 0) {
    return (
      <div className="max-w-[560px] pt-8">
        <h2 className="text-[22px] leading-[30px]">
          {msg('No items to check out')}
        </h2>
        <p className="pt-2 pb-6">{msg('Your cart is empty.')}</p>
        <Link
          to="/products"
          className="shop-btn w-full sm:w-auto sm:min-w-[280px]"
        >
          {msg('Explore store')}
        </Link>
      </div>
    );
  }

  const fieldErrorCount = Object.keys(fieldErrors).length;

  return (
    <form onSubmit={handleSubmit} className={CHECKOUT_GRID}>
      <div>
        <div className="border-b border-line desk:hidden">
          <a href="#checkout-summary" className="shop-link">
            {msg('{0} items, view summary', itemCount)}
          </a>
        </div>

        <section aria-labelledby="checkout-contact" className={SECTION}>
          <div className={SECTION_HEAD}>
            <h2 id="checkout-contact" className="shop-h2">
              {msg('Contact')}
            </h2>
            {!isAuthenticated && (
              <Link
                to={`/auth/login?redirect=${encodeURIComponent('/checkout')}`}
                className="shop-link"
              >
                {msg('Already registered? Sign in')}
              </Link>
            )}
          </div>

          {isAuthenticated ? (
            <dl className="shop-rows border-t border-line *:last:border-b-0 desk:*:grid-cols-[200px_minmax(0,1fr)]">
              <div>
                <dt>{msg('Full name')}</dt>
                <dd>{customerFullName || msg('ATELIER customer')}</dd>
              </div>
              <div>
                <dt>{msg('Order confirmation email')}</dt>
                <dd>{customerEmail}</dd>
              </div>
            </dl>
          ) : (
            <CheckoutField
              id="checkout-guest-email"
              label={msg('Order notification email')}
              error={fieldErrors.guestEmail}
              hint={msg(
                'Checkout as a guest. We will email your order details.',
              )}
            >
              {(control) => (
                <input
                  {...control}
                  type="email"
                  autoComplete="email"
                  value={guestEmail}
                  onChange={(e) => setGuestEmail(e.target.value)}
                  placeholder={msg('customer@example.com')}
                />
              )}
            </CheckoutField>
          )}
        </section>

        <section aria-labelledby="checkout-delivery" className={SECTION}>
          <div className={SECTION_HEAD}>
            <h2 id="checkout-delivery" className="shop-h2">
              {msg('Shipping address')}
            </h2>
            {isAuthenticated && (
              <Link to="/account/addresses" className="shop-link">
                {msg('Manage address book')}
              </Link>
            )}
          </div>

          {isAuthenticated && savedAddresses.length > 0 && onSelectAddress && (
            <div className="pb-6">
              <div
                role="group"
                aria-label={msg('Address book')}
                className="grid gap-3"
              >
                {savedAddresses.map((addr) => (
                  <button
                    key={addr.id}
                    type="button"
                    aria-pressed={selectedAddressId === addr.id}
                    onClick={() => handleSelectSavedAddress(addr)}
                    className="shop-option"
                  >
                    <span className="min-w-0 wrap-anywhere">
                      <span className="flex flex-wrap items-center gap-x-2.5 gap-y-1 font-semibold">
                        {addr.recipientName}
                        {addr.isDefault && (
                          <span className="shop-tag font-normal">
                            {msg('Default')}
                          </span>
                        )}
                      </span>
                      <span className="shop-sub block pt-1">{addr.phone}</span>
                      <span className="shop-sub block pt-1">
                        {formatFullAddress(addr)}
                      </span>
                    </span>
                  </button>
                ))}
              </div>
              <p className="shop-sub pt-3">
                {msg('Pick a saved address, or edit the details below.')}
              </p>
            </div>
          )}

          <div className="grid gap-x-4 gap-y-5 sm:grid-cols-2">
            <CheckoutField
              id="checkout-name"
              label={msg('Recipient name *')}
              error={fieldErrors.recipientName}
            >
              {(control) => (
                <input
                  {...control}
                  type="text"
                  autoComplete="name"
                  value={recipientName}
                  onChange={(e) => setRecipientName(e.target.value)}
                  placeholder="Nguyễn Văn A"
                />
              )}
            </CheckoutField>

            <CheckoutField
              id="checkout-phone"
              label={msg('Phone number *')}
              error={fieldErrors.phone}
            >
              {(control) => (
                <input
                  {...control}
                  type="tel"
                  autoComplete="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="0912345678"
                />
              )}
            </CheckoutField>

            <CheckoutField
              id="checkout-address"
              label={msg('Full shipping address *')}
              error={fieldErrors.address}
              className="sm:col-span-2"
            >
              {(control) => (
                // Two rows so a long address stays readable; the value is still one line.
                <textarea
                  {...control}
                  className={`${control.className} h-20 resize-none`}
                  rows={2}
                  autoComplete="street-address"
                  value={address}
                  onChange={(e) =>
                    setAddress(e.target.value.replace(/\s*\n\s*/g, ' '))
                  }
                  placeholder={msg(
                    'House number, street, ward, district, city',
                  )}
                />
              )}
            </CheckoutField>

            <CheckoutField
              id="checkout-note"
              label={msg('Delivery notes (optional)')}
              error={fieldErrors.note}
              className="sm:col-span-2"
            >
              {(control) => (
                <textarea
                  {...control}
                  rows={3}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder={msg('e.g. Deliver during business hours')}
                />
              )}
            </CheckoutField>
          </div>
        </section>

        <section aria-labelledby="checkout-payment" className={SECTION}>
          <div className={SECTION_HEAD}>
            <h2 id="checkout-payment" className="shop-h2">
              {msg('How to pay')}
            </h2>
          </div>
          <PaymentOptions
            value={paymentChoice}
            onChange={onPaymentChoiceChange}
            qrAvailable={qrAvailable}
            disabled={placeOrderMutation.isPending}
            labelledBy="checkout-payment"
          />
        </section>
      </div>

      <aside
        id="checkout-summary"
        aria-labelledby="checkout-summary-title"
        className="scroll-mt-4 bg-ground px-5 py-6 desk:sticky desk:top-6 desk:mt-10 desk:p-7"
      >
        <div className={SECTION_HEAD}>
          <h2
            id="checkout-summary-title"
            className="text-[22px] leading-[30px]"
          >
            {msg('Your order')}
          </h2>
          <Link to="/cart" className="shop-link">
            {msg('Edit cart')}
          </Link>
        </div>

        <ul className="border-t border-line desk:max-h-96 desk:overflow-y-auto">
          {items.map((item) => (
            <SummaryItem
              key={item.id}
              imageUrl={item.variant.imageUrl}
              name={item.variant.productName}
              options={
                item.variant.attributes
                  .map((a) => attributeLabel(a.value))
                  .join(' / ') || item.variant.sku
              }
              quantity={item.quantity}
              lineTotal={item.lineTotal}
            />
          ))}
        </ul>

        <div className="pt-5 pb-2">
          <CouponField
            code={couponCode}
            onCodeChange={(code) => {
              setCouponCode(code);
              setCouponError(null);
            }}
            pricing={couponPricing}
            hasCoupon={Boolean(appliedCoupon)}
            isStale={couponStale}
            error={couponError}
            isChecking={couponPreview.isPending}
            isPlacingOrder={placeOrderMutation.isPending}
            onApply={() => void applyCoupon()}
            onRemove={removeCoupon}
          />
        </div>

        <dl className="shop-totals" aria-live="polite">
          <div>
            <dt>{msg('Subtotal')}</dt>
            <dd>{formatVND(couponPricing?.subtotal ?? subtotal)}</dd>
          </div>
          <div>
            <dt>{msg('Standard shipping')}</dt>
            <dd>
              {shippingFee === null
                ? '—'
                : shippingFee > 0
                  ? formatVND(shippingFee)
                  : msg('Free')}
            </dd>
          </div>
          {couponPricing && (
            <div>
              <dt>{msg('Discount')}</dt>
              <dd>−{formatVND(couponPricing.discountTotal)}</dd>
            </div>
          )}
          <div className="shop-total-end">
            <dt>{msg('Total due')}</dt>
            <dd>{formatVND(grandTotal)}</dd>
          </div>
        </dl>
        {freeShippingGap !== null && (
          <p className="shop-sub">
            {msg('Spend another')} {formatVND(freeShippingGap)}{' '}
            {msg('for free shipping.')}
          </p>
        )}

        {(submitError || fieldErrorCount > 0) && (
          <p
            role="alert"
            className="shop-note shop-note-alert mt-5 text-sm leading-5 font-semibold"
          >
            {fieldErrorCount > 0
              ? msg('{0} fields need your attention.', fieldErrorCount)
              : submitError}
          </p>
        )}
        <button
          type="submit"
          disabled={
            placeOrderMutation.isPending ||
            couponPreview.isPending ||
            couponStale
          }
          className="shop-btn mt-5 w-full disabled:border-line disabled:bg-white"
        >
          {placeOrderMutation.isPending
            ? msg('Placing order…')
            : msg('Place your order')}
        </button>
        <p className="shop-sub pt-2.5">
          {paymentChoice === 'qr'
            ? msg('You pay by QR code on the next page.')
            : msg('Nothing to pay at this step.')}{' '}
          {msg('Delivery in 2–4 days')}.
        </p>
      </aside>
    </form>
  );
};

function CheckoutSkeleton() {
  return (
    <div aria-busy="true" className={`${CHECKOUT_GRID} pt-8 desk:pt-10`}>
      <div>
        <div className="shop-skeleton h-[34px] w-2/5" />
        <div className="shop-skeleton mt-6 h-24" />
        <div className="shop-skeleton mt-10 h-[34px] w-2/5" />
        <div className="shop-skeleton mt-6 h-64" />
      </div>
      <div className="shop-skeleton h-[420px] max-desk:mt-8" />
    </div>
  );
}

interface AuthenticatedCheckoutProps {
  customerEmail?: string;
  customerFullName?: string;
  paymentChoice: PaymentChoice;
  onPaymentChoiceChange: (choice: PaymentChoice) => void;
}

const AuthenticatedCheckoutWrapper: React.FC<AuthenticatedCheckoutProps> = ({
  customerEmail,
  customerFullName,
  paymentChoice,
  onPaymentChoiceChange,
}) => {
  const { data: addresses = [], isLoading } = useAddresses();
  const [pickedAddress, setPickedAddress] = useState<CustomerAddress | null>(
    null,
  );

  const defaultAddress =
    pickedAddress ?? addresses.find((a) => a.isDefault) ?? addresses[0] ?? null;

  if (isLoading) return <CheckoutSkeleton />;

  return (
    <CheckoutFormBody
      isAuthenticated
      customerEmail={customerEmail}
      customerFullName={customerFullName}
      initialAddress={defaultAddress}
      savedAddresses={addresses}
      selectedAddressId={defaultAddress?.id}
      onSelectAddress={setPickedAddress}
      paymentChoice={paymentChoice}
      onPaymentChoiceChange={onPaymentChoiceChange}
    />
  );
};

/** Checkout page for signed-in customers and guests (US-15). */
export const CheckoutView: React.FC = () => {
  const isAuthenticated = Boolean(customerTokenStorage.getAccessToken());
  const customer = customerTokenStorage.getCustomerProfile();
  const [paymentChoice, setPaymentChoice] = useState<PaymentChoice>('cod');

  return (
    <main className="shop-wrap shop-page">
      <h1 className="shop-h1 shop-title">{msg('Payment')}</h1>

      {isAuthenticated ? (
        <AuthenticatedCheckoutWrapper
          customerEmail={customer?.email}
          customerFullName={customer?.fullName}
          paymentChoice={paymentChoice}
          onPaymentChoiceChange={setPaymentChoice}
        />
      ) : (
        <CheckoutFormBody
          isAuthenticated={false}
          paymentChoice={paymentChoice}
          onPaymentChoiceChange={setPaymentChoice}
        />
      )}
    </main>
  );
};
