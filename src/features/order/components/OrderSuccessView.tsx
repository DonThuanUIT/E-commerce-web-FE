import { statusLabel, variantLabel } from '../../../shared/i18n/labels.ts';
import { msg } from '../../../shared/i18n/language.ts';
import { useQuery } from '@tanstack/react-query';
import { getPayment, useSandboxConfig } from '../services/sepay';
import { SepayPanel } from './SepayPanel';
import { matchesOrder, shouldPollPayment } from '../utils/sepayStatus';
import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { formatDateTime, formatVND } from '../../../shared/utils/formatters';
import { customerTokenStorage } from '../../auth/utils/customerTokenStorage';
import type { PlacedOrder } from '../types/orderType';
import { placedOrderStorage } from '../utils/placedOrderStorage';
import {
  getPaymentPhase,
  getPaymentView,
  parsePaymentChoice,
  paymentChoiceStorage,
  shouldRequestQr,
} from '../utils/paymentChoice';
import { PaymentBlock } from './paymentBlock';
import { SummaryItem } from './summaryItem';

interface LocationState {
  placedOrder?: PlacedOrder;
  paymentChoice?: unknown;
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

/** Order confirmation page with the payment status (US-15). */
export const OrderSuccessView: React.FC = () => {
  const location = useLocation();
  const state = (location.state as LocationState | null) ?? null;
  const placedOrder = state?.placedOrder ?? placedOrderStorage.read();

  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const isAuthenticated = Boolean(customerTokenStorage.getAccessToken());
  const [switchedToQr, setSwitchedToQr] = useState(false);
  const paymentRef = useRef<HTMLDivElement>(null);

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
      <main className="shop-wrap shop-page">
        <h1 className="shop-h1 shop-title">
          {msg('Could not find this order.')}
        </h1>
        <div className="max-w-[560px] pt-8">
          <p>{msg('Check your orders or contact support.')}</p>
          <div className="flex flex-wrap gap-3 pt-6">
            <Link
              to="/products"
              className="shop-btn w-full sm:w-auto sm:min-w-[260px]"
            >
              {msg('Shop now')}
            </Link>
            {isAuthenticated && (
              <Link
                to="/account/orders"
                className="shop-btn shop-btn-outline w-full sm:w-auto sm:min-w-[260px]"
              >
                {msg('Order history')}
              </Link>
            )}
          </div>
        </div>
      </main>
    );
  }

  const { order, reservationExpiresAt } = placedOrder;
  const expiresAtMs = new Date(reservationExpiresAt).getTime();
  const remainingMs = Math.max(0, expiresAtMs - nowMs);
  const payment = status.data;
  const matched = matchesOrder(payment, order);
  const phase = getPaymentPhase({
    status: payment,
    order,
    isLoading: config.isLoading || status.isLoading,
    isError: status.isError,
    sepayEnabled: config.data,
    remainingMs,
  });
  // Read apart from the phase: a paid order that was cancelled is both.
  const paid = matched && payment.paymentStatus === 'PAID';
  const cancelled = phase === 'cancelled';

  // Storage comes first: navigation state survives a reload but misses a later switch to QR.
  const saved = paymentChoiceStorage.read(order.id);
  const choice = switchedToQr
    ? 'qr'
    : (saved?.choice ?? parsePaymentChoice(state?.paymentChoice));
  const view = getPaymentView({
    choice,
    qrRequested: saved?.qrRequested ?? false,
    sepayEnabled: config.data,
    phase,
  });

  const switchToQr = () => {
    paymentChoiceStorage.save(order.id, 'qr');
    setSwitchedToQr(true);
    // The button disappears, so hand focus to the block that replaces it.
    paymentRef.current?.focus();
  };

  return (
    <main className="shop-wrap shop-page">
      <h1 className="shop-h1 shop-title">
        {cancelled ? msg('Order cancelled') : msg('Order placed successfully')}
      </h1>
      <p className="pt-5 pb-3">
        {msg('Thank you. Order')}{' '}
        <strong className="font-semibold">{order.orderCode}</strong>{' '}
        {msg('placed at')} {formatDateTime(order.placedAt)}.
      </p>
      <div className="flex flex-wrap gap-2">
        <span className={`shop-tag ${cancelled ? 'shop-tag-alert' : ''}`}>
          {cancelled
            ? msg('Cancelled')
            : paid
              ? status.data?.orderStatus === 'CONFIRMED'
                ? msg('Confirmed')
                : statusLabel({ code: status.data?.orderStatus })
              : statusLabel(order.status)}
        </span>
        <span className={`shop-tag ${paid ? 'shop-tag-ok' : 'shop-tag-mute'}`}>
          {paid
            ? msg('Paid')
            : config.data !== false && (!matched || status.isError)
              ? msg('Unverified')
              : statusLabel(order.paymentStatus)}
        </span>
      </div>

      <div className="grid gap-10 pt-8 desk:grid-cols-[minmax(0,1fr)_420px] desk:items-start desk:gap-14">
        <div>
          <div ref={paymentRef} tabIndex={-1} className="outline-none">
            {view === 'sepay' ? (
              <SepayPanel
                key={order.id}
                placed={placedOrder}
                phase={phase}
                countdown={formatCountdown(remainingMs)}
                checking={config.isFetching || status.isFetching}
                autoRequest={shouldRequestQr(choice, phase)}
                refresh={() => {
                  if (sandbox) void status.refetch();
                  else void config.refetch();
                }}
              />
            ) : (
              <PaymentBlock
                title={msg('Cash on delivery')}
                amount={order.pricing.grandTotal}
              >
                <p>{msg('Items reserved. Pay on delivery.')}</p>
                {view === 'cod-switch' && (
                  <>
                    <button
                      type="button"
                      onClick={switchToQr}
                      aria-describedby="switch-to-qr-note"
                      className="shop-btn shop-btn-outline w-full sm:w-fit sm:min-w-[260px]"
                    >
                      {msg('Pay by QR code instead')}
                    </button>
                    <p id="switch-to-qr-note" className="shop-sub">
                      {msg(
                        'Once the QR code is created, the order is cancelled if you do not pay in time.',
                      )}
                    </p>
                  </>
                )}
              </PaymentBlock>
            )}
          </div>

          <div className="mt-10 flex flex-wrap gap-3 border-t border-line pt-8">
            {isAuthenticated ? (
              <Link
                to={`/account/orders/${order.id}`}
                className="shop-btn shop-btn-outline max-sm:w-full"
              >
                {msg('View order details')}
              </Link>
            ) : (
              <Link
                to="/track-order"
                className="shop-btn shop-btn-outline max-sm:w-full"
              >
                {msg('Track shipment')}
              </Link>
            )}
            <Link
              to="/products"
              className="shop-btn shop-btn-outline max-sm:w-full"
            >
              {msg('Continue shopping')}
            </Link>
          </div>
        </div>

        <aside
          aria-labelledby="order-summary-title"
          className="bg-ground px-5 py-6 sm:p-7"
        >
          <h2
            id="order-summary-title"
            className="pb-3 text-[22px] leading-[30px]"
          >
            {msg('Your order')}
          </h2>
          <ul className="border-t border-line">
            {order.items.map((item) => (
              <SummaryItem
                key={item.id}
                imageUrl={item.imageUrl}
                name={item.productName}
                options={
                  (item.attributesSummary &&
                    variantLabel(item.attributesSummary)) ||
                  item.sku
                }
                quantity={item.quantity}
                lineTotal={item.lineTotal}
              />
            ))}
          </ul>
          <dl className="shop-totals pt-2">
            <div>
              <dt>{msg('Subtotal')}</dt>
              <dd>{formatVND(order.pricing.subtotal)}</dd>
            </div>
            <div>
              <dt>{msg('Shipping')}</dt>
              <dd>
                {order.pricing.shippingFee > 0
                  ? formatVND(order.pricing.shippingFee)
                  : msg('Free')}
              </dd>
            </div>
            {order.pricing.couponCode && (
              <div>
                <dt>
                  {msg('Discount')} ({order.pricing.couponCode})
                </dt>
                <dd>−{formatVND(order.pricing.discountTotal)}</dd>
              </div>
            )}
            <div className="shop-total-end">
              <dt>{msg('Total due')}</dt>
              <dd>{formatVND(order.pricing.grandTotal)}</dd>
            </div>
          </dl>
          <div className="mt-6 border-t border-line pt-5 wrap-anywhere">
            <h3 className="shop-h3 pb-1.5">{msg('Deliver to')}</h3>
            <p>{order.recipient.name}</p>
            <p className="shop-sub">{order.recipient.phone}</p>
            <p className="shop-sub">{order.recipient.address}</p>
          </div>
        </aside>
      </div>
    </main>
  );
};
