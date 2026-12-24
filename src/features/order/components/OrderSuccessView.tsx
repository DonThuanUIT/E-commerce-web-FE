import { variantLabel } from '../../../shared/i18n/labels.ts';
import { msg } from '../../../shared/i18n/language.ts';
import { useQuery } from '@tanstack/react-query';
import { getPayment, useSandboxConfig } from '../services/sepay';
import { SepayPanel } from './SepayPanel';
import { matchesOrder, shouldPollPayment } from '../utils/sepayStatus';
import React, { useEffect, useLayoutEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { formatDateTime, formatVND } from '../../../shared/utils/formatters';
import { customerTokenStorage } from '../../auth/utils/customerTokenStorage';
import type { CheckoutPaymentMethod, PlacedOrder } from '../types/orderType';
import { placedOrderStorage } from '../utils/placedOrderStorage';
import { ProductImage } from '../../../shared/components/ProductImage';
import { StatusMark } from '../../../shared/components/statusMark';
import { OrderStatusMark } from './orderStatusMark';

interface LocationState {
  placedOrder?: PlacedOrder;
  /** Missing when the page was opened again without the checkout state. */
  paymentMethod?: CheckoutPaymentMethod;
}

function formatCountdown(remainingMs: number): string {
  if (remainingMs <= 0) return msg('Reservation expired');
  const totalSeconds = Math.ceil(remainingMs / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return msg(
    '{0} min {1} sec',
    String(minutes).padStart(2, '0'),
    String(seconds).padStart(2, '0'),
  );
}

/**
 * Confirmation shown after an order is placed, with its payment state (US-15).
 */
export const OrderSuccessView: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const state = (location.state as LocationState | null) ?? null;
  const placedOrder = state?.placedOrder ?? placedOrderStorage.read();

  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const isAuthenticated = Boolean(customerTokenStorage.getAccessToken());

  // Checkout submits from the bottom of a long form. Show the confirmation first.
  useLayoutEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, []);

  useEffect(() => {
    if (!placedOrder?.reservationExpiresAt) return;
    const timer = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(timer);
  }, [placedOrder?.reservationExpiresAt]);

  const config = useSandboxConfig();
  const sandbox = config.data === true;
  const status = useQuery({
    queryKey: ['sepay-status', placedOrder?.order.id],
    enabled: sandbox && !!placedOrder,
    queryFn: () => {
      if (!placedOrder) throw new Error(msg('Missing order'));
      return getPayment(placedOrder);
    },
    retry: false,
    gcTime: 0,
    refetchOnWindowFocus: 'always',
    refetchInterval: (query) =>
      !query.state.error &&
      placedOrder &&
      matchesOrder(query.state.data, placedOrder.order) &&
      shouldPollPayment(
        query.state.data,
        placedOrder.reservationExpiresAt,
        Date.now(),
      )
        ? 8000
        : false,
  });
  if (!placedOrder) {
    return (
      <main className="page-frame py-14 lg:py-24">
        <h1 className="type-h2">{msg('Could not find this order.')}</h1>
        <p className="max-w-xl pt-2 pb-6 text-ink-soft">
          {msg('Check your orders or contact support.')}
        </p>
        <div className="flex flex-wrap gap-3">
          <Link to="/products" className="btn btn-primary">
            {msg('Shop now')}
          </Link>
          {isAuthenticated && (
            <Link to="/account/orders" className="btn btn-outline">
              {msg('Order history')}
            </Link>
          )}
        </div>
      </main>
    );
  }

  const { order, reservationExpiresAt } = placedOrder;
  const expiresAtMs = new Date(reservationExpiresAt).getTime();
  const remainingMs = Math.max(0, expiresAtMs - nowMs);
  const payment = status.data;
  const matched = matchesOrder(payment, order);
  const paid = matched && payment.paymentStatus === 'PAID';
  const cancelled = matched && payment.orderStatus === 'CANCELLED';

  const payOnDelivery =
    config.data === false ||
    (state?.paymentMethod === 'cod' && !paid && !cancelled);

  /** Stored in the history entry, so a reload still knows a QR code was made. */
  const switchToQr = () =>
    navigate('.', {
      replace: true,
      state: { placedOrder, paymentMethod: 'qr' } satisfies LocationState,
    });

  function paymentPhase() {
    if (cancelled) return 'cancelled';
    if (paid) return 'paid';
    if (config.isLoading || status.isLoading) return 'loading';
    if (
      !sandbox ||
      status.isError ||
      !matched ||
      payment.orderStatus !== 'PENDING' ||
      payment.paymentStatus !== 'UNPAID'
    )
      return 'unknown';
    return remainingMs > 0 ? 'pending' : 'expired';
  }

  return (
    <main className="page-frame pb-18 lg:pb-28">
      <div className="pt-7 pb-6 lg:pt-14 lg:pb-10">
        <h1 className="type-h1">
          {cancelled ? msg('Order cancelled') : msg('Order placed')}
        </h1>
        <p className="pt-3 lg:text-lg lg:leading-7">
          {msg('Thank you. Your order number is')}{' '}
          <b className="whitespace-nowrap">{order.orderCode}</b>,{' '}
          {msg('placed at {0}.', formatDateTime(order.placedAt))}
        </p>
        <div className="flex flex-wrap gap-x-7 gap-y-2 pt-3">
          <OrderStatusMark
            status={
              cancelled
                ? { code: 'CANCELLED' }
                : paid
                  ? { code: status.data?.orderStatus }
                  : order.status
            }
          />
          {paid ? (
            <OrderStatusMark status={{ code: 'PAID' }} />
          ) : config.data !== false && (!matched || status.isError) ? (
            <StatusMark tone="warn" hollow>
              {msg('Unverified')}
            </StatusMark>
          ) : (
            <OrderStatusMark status={order.paymentStatus} />
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 items-start gap-12 lg:grid-cols-[minmax(0,1fr)_400px] xl:grid-cols-[minmax(0,1fr)_440px] xl:gap-20">
        {payOnDelivery ? (
          <section
            aria-labelledby="success-payment-title"
            className="-mx-5 bg-mist-light px-5 py-7 lg:mx-0 lg:p-10"
          >
            <h2 id="success-payment-title" className="type-h2">
              {msg('Cash on delivery')}
            </h2>
            <p className="pt-5 text-sm text-ink-soft">{msg('Total due')}</p>
            <p className="type-h1">{formatVND(order.pricing.grandTotal)}</p>
            <p className="max-w-[560px] pt-3">
              {msg('Items reserved. Pay on delivery.')}
            </p>
            {sandbox && paymentPhase() === 'pending' && (
              <div className="max-w-[560px] pt-6">
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={switchToQr}
                >
                  {msg('Pay by QR code instead')}
                </button>
                <p className="pt-3 text-sm text-ink-soft">
                  {msg(
                    'After you switch, the order is cancelled if you do not pay in time.',
                  )}
                </p>
              </div>
            )}
          </section>
        ) : (
          <SepayPanel
            key={order.id}
            placed={placedOrder}
            startNow={state?.paymentMethod === 'qr'}
            phase={paymentPhase()}
            countdown={formatCountdown(remainingMs)}
            checking={config.isFetching || status.isFetching}
            refresh={() => {
              if (sandbox) void status.refetch();
              else void config.refetch();
            }}
          />
        )}

        <section aria-labelledby="success-items-title">
          <h2
            id="success-items-title"
            className="type-h3 border-b border-ink pb-3"
          >
            {msg('Your items')}
          </h2>
          <ul>
            {order.items.map((item) => (
              <li
                key={item.id}
                className="grid grid-cols-[64px_minmax(0,1fr)_auto] gap-4 border-b border-line py-4"
              >
                <ProductImage
                  src={item.imageUrl}
                  alt={item.productName}
                  className="block aspect-4/5 w-full bg-mist object-cover"
                />
                <div className="min-w-0">
                  <p className="font-semibold">{item.productName}</p>
                  <p className="text-sm text-ink-soft">
                    {(item.attributesSummary &&
                      variantLabel(item.attributesSummary)) ||
                      item.sku}
                    , {msg('quantity {0}', item.quantity)}
                  </p>
                </div>
                <p className="whitespace-nowrap">{formatVND(item.lineTotal)}</p>
              </li>
            ))}
          </ul>

          <dl className="grid gap-2 pt-4">
            <div className="flex items-baseline justify-between gap-4">
              <dt>{msg('Subtotal')}</dt>
              <dd className="whitespace-nowrap">
                {formatVND(order.pricing.subtotal)}
              </dd>
            </div>
            <div className="flex items-baseline justify-between gap-4">
              <dt>{msg('Shipping')}</dt>
              <dd className="whitespace-nowrap">
                {formatVND(order.pricing.shippingFee)}
              </dd>
            </div>
            {order.pricing.couponCode && (
              <div className="flex items-baseline justify-between gap-4 text-ok">
                <dt>{msg('Discount ({0})', order.pricing.couponCode)}</dt>
                <dd className="whitespace-nowrap">
                  -{formatVND(order.pricing.discountTotal)}
                </dd>
              </div>
            )}
            <div className="flex items-baseline justify-between gap-4 border-t border-ink pt-3 font-semibold">
              <dt>{paid || cancelled ? msg('Total') : msg('Total due')}</dt>
              <dd className="text-lg whitespace-nowrap">
                {formatVND(order.pricing.grandTotal)}
              </dd>
            </div>
          </dl>

          <h3 className="pt-8 pb-1 font-semibold">{msg('Ship to')}</h3>
          <p>
            {order.recipient.name}, {order.recipient.phone}
          </p>
          <p>{order.recipient.address}</p>

          <div className="flex flex-wrap gap-x-6 gap-y-2 pt-6">
            {isAuthenticated ? (
              <Link
                to={`/account/orders/${order.id}`}
                className="btn btn-outline"
              >
                {msg('View order details')}
              </Link>
            ) : (
              <Link to="/track-order" className="btn btn-outline">
                {msg('Track shipment')}
              </Link>
            )}
            <Link to="/products" className="btn btn-text min-h-13">
              {msg('Continue shopping')}
            </Link>
          </div>
        </section>
      </div>
    </main>
  );
};
