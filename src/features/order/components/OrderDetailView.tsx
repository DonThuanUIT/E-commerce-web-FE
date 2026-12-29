import { variantLabel } from '../../../shared/i18n/labels.ts';
import { statusLabel } from '../../../shared/i18n/labels.ts';
import { msg } from '../../../shared/i18n/language.ts';
import { localizeApiError } from '../../../shared/api/localizeApiError.ts';
import { PurchaseReview } from './purchaseReview';
import React, { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ChevronLeft } from 'lucide-react';
import { formatDateTime, formatVND } from '../../../shared/utils/formatters';
import {
  useCancelOrder,
  useOrderDetail,
  useOrderTracking,
} from '../hooks/useOrders';
import { canRequestOrderReturn } from '../utils/orderValidation';
import { CancelOrderModal } from './CancelOrderModal';
import { orderStatusTag } from './orderStatusTag';
import { ShipmentTimelinePanel } from './ShipmentTimelinePanel';
import { ProductImage } from '../../../shared/components/ProductImage';

/**
 * Customer Order Detail View implementing US-21 and inline US-23 cancellation.
 */
export const OrderDetailView: React.FC = () => {
  const { orderId } = useParams<{ orderId: string }>();
  const {
    data: order,
    isLoading,
    isError,
    error,
    refetch,
  } = useOrderDetail(orderId);
  const {
    data: tracking,
    isLoading: isTrackingLoading,
    isError: isTrackingError,
    refetch: refetchTracking,
  } = useOrderTracking(orderId, Boolean(order));
  const cancelMutation = useCancelOrder();

  const [isCancelOpen, setIsCancelOpen] = useState(false);
  const [cancelError, setCancelError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  if (isLoading) {
    return (
      <div aria-busy="true">
        <p role="status" className="sr-only">
          {msg('Loading…')}
        </p>
        <div className="shop-skeleton h-10 w-3/5" />
        <div className="shop-skeleton mt-3 h-5 w-2/5" />
        <div className="shop-skeleton mt-5 h-11 w-7/10 rounded-full" />
        <div className="shop-skeleton mt-10 h-50" />
        <div className="shop-skeleton mt-6 h-40" />
      </div>
    );
  }

  if (isError || !order) {
    return (
      <div>
        <h1 className="shop-h1 shop-title">{msg('Your order details')}</h1>
        <div role="alert" className="pt-8">
          <p className="pb-6">
            {localizeApiError(error, msg('Order not found'))}
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => refetch()}
              className="shop-btn shop-btn-sm"
            >
              {msg('Retry')}
            </button>
            <Link
              to="/account/orders"
              className="shop-btn shop-btn-outline shop-btn-sm"
            >
              {msg('Back to orders')}
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const statusCode = order.status?.code?.toUpperCase() || '';
  const canCancel = statusCode === 'PENDING' || statusCode === 'CONFIRMED';
  const canReturn = canRequestOrderReturn(statusCode);
  const isCompletedOrder = statusCode === 'COMPLETED';
  const canReview = statusCode === 'DELIVERED' || isCompletedOrder;

  const handleConfirmCancel = async (reason: string) => {
    setCancelError(null);
    try {
      await cancelMutation.mutateAsync({
        orderId: order.id,
        payload: { reason },
      });
      setIsCancelOpen(false);
      setNotice(msg('Order #{0} cancelled.', order.orderCode));
    } catch (err) {
      setCancelError(localizeApiError(err, msg('Could not cancel order.')));
    }
  };

  return (
    <div>
      <Link to="/account/orders" className="shop-link -mt-2.5">
        <ChevronLeft className="size-4" strokeWidth={1.6} aria-hidden />
        {msg('Back to order history')}
      </Link>
      <div className="shop-title">
        <h1 className="shop-h1 wrap-anywhere">
          {msg('Order #')}
          {order.orderCode}
        </h1>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 pt-2">
          <p className="shop-sub">
            {msg('Placed:')} {formatDateTime(order.placedAt)}
          </p>
          <div className="flex flex-wrap gap-2">
            <span className={orderStatusTag(statusCode)}>
              {statusLabel(order.status)}
            </span>
            <span className={orderStatusTag(order.paymentStatus?.code)}>
              {statusLabel(order.paymentStatus)}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap gap-2 pt-5">
          {canReturn && (
            <Link
              to={`/account/orders/${order.id}/return`}
              className="shop-btn shop-btn-sm"
            >
              {msg('Request return')}
            </Link>
          )}
          <Link
            to={
              tracking?.shipment.trackingCode
                ? `/track-order/${encodeURIComponent(tracking.shipment.trackingCode)}`
                : '/track-order'
            }
            className="shop-btn shop-btn-outline shop-btn-sm wrap-anywhere"
          >
            {tracking?.shipment.trackingCode
              ? msg('Track #{0}', tracking.shipment.trackingCode)
              : msg('Track shipment')}
          </Link>
          <Link
            to={`/support?order=${encodeURIComponent(order.orderCode)}`}
            className="shop-btn shop-btn-outline shop-btn-sm"
          >
            {msg('Get help')}
          </Link>
          {canCancel && (
            <button
              type="button"
              onClick={() => {
                setCancelError(null);
                setIsCancelOpen(true);
              }}
              className="shop-btn shop-btn-outline shop-btn-sm border-alert text-alert"
            >
              {msg('Cancel order')}
            </button>
          )}
        </div>
      </div>

      <div role="status">
        {notice && <p className="shop-note mt-5 text-sm leading-5">{notice}</p>}
      </div>

      {order.cancelledAt && (
        <div className="shop-note mt-5 text-sm leading-5 wrap-anywhere">
          <p>
            {msg('Order cancelled at')} {formatDateTime(order.cancelledAt)}
          </p>
          {order.cancelReason && (
            <p>
              {msg('Reason:')} {order.cancelReason}
            </p>
          )}
        </div>
      )}

      {isCompletedOrder && (
        <div className="shop-note mt-5 text-sm leading-5">
          <p className="font-semibold">{msg('This order is complete.')}</p>
          <p>{msg('Return period has ended.')}</p>
        </div>
      )}

      <section
        aria-labelledby="order-shipment"
        className="border-b border-line py-8"
      >
        <h2 id="order-shipment" className="pb-4 text-[22px] leading-[30px]">
          {msg('Shipment tracking')}
        </h2>

        {isTrackingLoading ? (
          <div aria-busy="true">
            <p role="status" className="sr-only">
              {msg('Loading…')}
            </p>
            <div className="shop-skeleton h-6 w-1/2" />
            <div className="shop-skeleton mt-4 h-40" />
          </div>
        ) : isTrackingError ? (
          <div role="alert">
            <p className="pb-3">{msg('Could not load tracking.')}</p>
            <button
              type="button"
              onClick={() => refetchTracking()}
              className="shop-btn shop-btn-outline shop-btn-sm"
            >
              {msg('Reload')}
            </button>
          </div>
        ) : tracking ? (
          <ShipmentTimelinePanel
            timeline={tracking}
            compact
            showExternalCarrierLink
            detailLinkToTrackingPage
          />
        ) : (
          <>
            <p>
              {order.cancelledAt
                ? msg('Order cancelled. No shipment.')
                : msg('No tracking number yet. Check again later.')}
            </p>
            <Link to="/track-order" className="shop-link">
              {msg('Track another shipment')}
            </Link>
          </>
        )}
      </section>

      <section
        aria-labelledby="order-items"
        className="border-b border-line py-8"
      >
        <h2 id="order-items" className="pb-4 text-[22px] leading-[30px]">
          {msg('Ordered products (')}
          {order.items.length})
        </h2>
        {!canReview && (
          <p className="shop-sub pb-4">
            {msg('You can review items after delivery.')}
          </p>
        )}
        <ul>
          {order.items.map((item) => (
            <li
              key={item.id}
              className="grid grid-cols-[96px_minmax(0,1fr)] items-start gap-x-4 gap-y-2 border-t border-line py-5 last:pb-0 sm:grid-cols-[120px_minmax(0,1fr)_auto] sm:grid-rows-[auto_1fr] sm:gap-x-6"
            >
              <ProductImage
                src={item.imageUrl}
                alt={item.productName}
                className="row-span-2 h-32 w-24 bg-ground object-cover sm:h-40 sm:w-30"
              />
              <div className="min-w-0 wrap-anywhere">
                <p>{item.productName}</p>
                {item.attributesSummary && (
                  <p className="shop-sub">
                    {variantLabel(item.attributesSummary)}
                  </p>
                )}
                <p className="shop-sub">SKU: {item.sku}</p>
                <p className="shop-sub">
                  {formatVND(item.unitPrice)} × {item.quantity}
                </p>
              </div>
              <p className="shop-price max-sm:col-start-2">
                {formatVND(item.lineTotal)}
              </p>
              {canReview && (
                <div className="col-span-full min-w-0 self-end sm:col-start-2">
                  <PurchaseReview
                    orderId={order.id}
                    itemId={item.id}
                    name={item.productName}
                  />
                </div>
              )}
            </li>
          ))}
        </ul>
      </section>

      <div className="grid gap-8 pt-8 sm:grid-cols-2 sm:gap-14">
        <section aria-labelledby="order-payment">
          <h2 id="order-payment" className="pb-3 text-[22px] leading-[30px]">
            {msg('Payment')}
          </h2>
          <dl className="shop-totals">
            <div>
              <dt>{msg('Subtotal')}</dt>
              <dd>{formatVND(order.pricing.subtotal)}</dd>
            </div>
            <div>
              <dt>{msg('Shipping')}</dt>
              <dd>
                {order.pricing.shippingFee === 0
                  ? msg('Free')
                  : formatVND(order.pricing.shippingFee)}
              </dd>
            </div>
            {order.pricing.discountTotal > 0 && (
              <div>
                <dt>{msg('Discount')}</dt>
                <dd>−{formatVND(order.pricing.discountTotal)}</dd>
              </div>
            )}
            <div className="shop-total-end">
              <dt>{msg('Total due')}</dt>
              <dd>{formatVND(order.pricing.grandTotal)}</dd>
            </div>
          </dl>
        </section>

        <section aria-labelledby="order-recipient" className="wrap-anywhere">
          <h2 id="order-recipient" className="pb-3 text-[22px] leading-[30px]">
            {msg('Deliver to')}
          </h2>
          <p>{order.recipient.name}</p>
          <p>
            {msg('Phone:')} {order.recipient.phone}
          </p>
          <p>{order.recipient.address}</p>
          {order.recipient.note && (
            <p className="shop-sub pt-2">
              {msg('Notes:')} {order.recipient.note}
            </p>
          )}
        </section>
      </div>

      {isCancelOpen && (
        <CancelOrderModal
          key={order.id}
          isOpen
          orderCode={order.orderCode}
          paymentStatusCode={order.paymentStatus?.code}
          grandTotal={order.pricing.grandTotal}
          isSubmitting={cancelMutation.isPending}
          errorMessage={cancelError}
          onClose={() => setIsCancelOpen(false)}
          onConfirm={handleConfirmCancel}
        />
      )}
    </div>
  );
};
