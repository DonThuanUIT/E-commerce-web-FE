import { variantLabel } from '../../../shared/i18n/labels.ts';
import { statusLabel } from '../../../shared/i18n/labels.ts';
import { msg } from '../../../shared/i18n/language.ts';
import { useQuery } from '@tanstack/react-query';
import { getPayment, useSandboxConfig } from '../services/sepay';
import { SepayPanel } from './SepayPanel';
import { matchesOrder, shouldPollPayment } from '../utils/sepayStatus';
import React, { useEffect, useLayoutEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  MapPin,
  Package,
  PackageCheck,
  ShoppingBag,
} from 'lucide-react';
import { formatDateTime, formatVND } from '../../../shared/utils/formatters';
import { customerTokenStorage } from '../../auth/utils/customerTokenStorage';
import type { PlacedOrder } from '../types/orderType';
import { placedOrderStorage } from '../utils/placedOrderStorage';
import { ProductImage } from '../../../shared/components/ProductImage';

interface LocationState {
  placedOrder?: PlacedOrder;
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
 * Order Confirmation Page matching Stitch screen_5_order_success ([UI-08]) for US-15.
 */
export const OrderSuccessView: React.FC = () => {
  const location = useLocation();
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
      <main className="mx-auto flex min-h-[60vh] max-w-lg flex-col items-center justify-center px-4 text-center">
        <ShoppingBag className="h-10 w-10 text-ink-soft" />
        <h1 className="mt-4 text-xl font-semibold text-ink">
          {msg('Could not find this order.')}
        </h1>
        <p className="mt-2 text-sm text-ink-soft">
          {msg('Check your orders or contact support.')}
        </p>
        <div className="mt-6 flex gap-3">
          {isAuthenticated && (
            <Link
              to="/account/orders"
              className="rounded-xs border border-line bg-white px-5 py-2.5 text-sm font-semibold text-ink hover:border-ink"
            >
              {msg('My orders')}
            </Link>
          )}
          <Link
            to="/products"
            className="rounded-xs bg-wine px-5 py-2.5 text-sm font-semibold text-white hover:bg-wine-deep"
          >
            {msg('Shop now')}
          </Link>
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
    <main className="mx-auto max-w-3xl px-4 py-6 sm:px-6 sm:py-12">
      {config.data === false ? (
        <>
          <div className="text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-xs bg-mist-light text-ok">
              <CheckCircle2 className="h-8 w-8" />
            </div>
            <p className="mt-4 text-[13px] font-semibold text-ink-soft">
              {msg('ORDER PLACED')}
            </p>
            <h1 className="mt-1 text-3xl font-medium text-ink">
              {msg('Thank you for your order!')}
            </h1>
            <p className="mt-2 text-sm text-ink-soft">
              {msg('Orders')}{' '}
              <strong className="text-ink">#{order.orderCode}</strong>{' '}
              {msg('is awaiting confirmation.')}
            </p>
          </div>

          <div className="mt-6 flex items-center gap-2.5 rounded-xs border border-ok/40 bg-mist-light p-4 text-sm text-ok">
            <PackageCheck className="h-4 w-4 shrink-0" />
            <span>{msg('Items reserved. Pay on delivery.')}</span>
          </div>
        </>
      ) : (
        <SepayPanel
          key={order.id}
          placed={placedOrder}
          phase={paymentPhase()}
          countdown={formatCountdown(remainingMs)}
          checking={config.isFetching || status.isFetching}
          refresh={() => {
            if (sandbox) void status.refetch();
            else void config.refetch();
          }}
        />
      )}
      {/* Order Specification Card */}
      <div className="mt-6 rounded-xs border border-line bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-4">
          <div>
            <p className="text-[13px] font-semibold text-ink-soft">
              {msg('Order number')}
            </p>
            <p className="text-sm font-bold text-ink">#{order.orderCode}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-xs border border-warn/40 bg-mist-light px-2.5 py-1 text-[13px] font-semibold text-warn">
              {cancelled
                ? msg('Cancelled')
                : paid
                  ? status.data?.orderStatus === 'CONFIRMED'
                    ? msg('Confirmed')
                    : statusLabel({ code: status.data?.orderStatus })
                  : statusLabel(order.status)}
            </span>
            <span
              className={`rounded-xs border px-2.5 py-1 text-[13px] font-semibold ${paid ? 'border-ok/40 bg-mist-light text-ok' : 'border-danger/40 bg-mist-light text-danger'}`}
            >
              {paid
                ? msg('Paid')
                : config.data !== false && (!matched || status.isError)
                  ? msg('Unverified')
                  : statusLabel(order.paymentStatus)}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 border-b border-line py-4 text-sm sm:grid-cols-2">
          <div>
            <p className="text-[13px] font-semibold text-ink-soft">
              {msg('Order date')}
            </p>
            <p className="mt-1 font-medium text-ink">
              {formatDateTime(order.placedAt)}
            </p>
          </div>
          <div>
            <p className="flex items-center gap-1 text-[13px] font-semibold text-ink-soft">
              <MapPin className="h-3 w-3" />
              <span>{msg('Recipient & address')}</span>
            </p>
            <p className="mt-1 font-medium text-ink">
              {order.recipient.name} • {order.recipient.phone}
            </p>
            <p className="mt-0.5 text-ink-soft">{order.recipient.address}</p>
          </div>
        </div>

        <div className="divide-y divide-line py-2">
          {order.items.map((item) => (
            <div
              key={item.id}
              className="flex items-center justify-between gap-4 py-3 text-sm"
            >
              <div className="flex items-center gap-3">
                <ProductImage
                  src={item.imageUrl}
                  alt={item.productName}
                  className="h-16 w-12 bg-mist object-cover"
                />
                <div>
                  <p className="font-semibold text-ink">{item.productName}</p>
                  <p className="text-[13px] text-ink-soft">
                    {(item.attributesSummary &&
                      variantLabel(item.attributesSummary)) ||
                      item.sku}{' '}
                    {msg('• Qty:')} {item.quantity}
                  </p>
                </div>
              </div>
              <span className="font-semibold text-ink">
                {formatVND(item.lineTotal)}
              </span>
            </div>
          ))}
        </div>

        {order.pricing.couponCode && (
          <div className="flex justify-between border-t border-line pt-4 text-sm text-ok">
            <span>
              {msg('Discount (')}
              {order.pricing.couponCode})
            </span>
            <span>-{formatVND(order.pricing.discountTotal)}</span>
          </div>
        )}
        <div className="flex items-baseline justify-between border-t border-line pt-4">
          <span className="text-sm font-semibold text-ink-soft">
            {msg('Total due')}
          </span>
          <span className="text-xl font-bold text-ink">
            {formatVND(order.pricing.grandTotal)}
          </span>
        </div>
      </div>

      {/* CTAs */}
      <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
        {isAuthenticated ? (
          <Link
            to={`/account/orders/${order.id}`}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-xs bg-wine px-6 text-sm font-semibold text-white hover:bg-wine-deep"
          >
            <Package className="h-4 w-4" />
            <span>{msg('View order details')}</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        ) : (
          <Link
            to="/track-order"
            className="inline-flex h-11 items-center justify-center gap-2 rounded-xs bg-wine px-6 text-sm font-semibold text-white hover:bg-wine-deep"
          >
            <Package className="h-4 w-4" />
            <span>{msg('Track shipment')}</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        )}

        <Link
          to="/products"
          className="inline-flex h-11 items-center justify-center rounded-xs border border-line bg-white px-6 text-sm font-semibold text-ink hover:border-ink"
        >
          {msg('Continue shopping')}
        </Link>
      </div>
    </main>
  );
};
