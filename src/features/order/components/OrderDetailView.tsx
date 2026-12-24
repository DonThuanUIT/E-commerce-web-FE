import { variantLabel } from '../../../shared/i18n/labels.ts';
import { msg } from '../../../shared/i18n/language.ts';
import { PurchaseReview } from './purchaseReview';
import React, { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, RefreshCw } from 'lucide-react';
import { formatDateTime, formatVND } from '../../../shared/utils/formatters';
import {
  useCancelOrder,
  useOrderDetail,
  useOrderTracking,
} from '../hooks/useOrders';
import { canRequestOrderReturn } from '../utils/orderValidation';
import { CancelOrderModal } from './CancelOrderModal';
import { ShipmentTimelinePanel } from './ShipmentTimelinePanel';
import { ProductImage } from '../../../shared/components/ProductImage';
import { OrderStatusMark } from './orderStatusMark';

/**
 * One order of the signed-in customer, with tracking, reviews and cancellation (US-21, US-23).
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
      <div className="animate-pulse space-y-6">
        <div className="h-10 w-72 max-w-full bg-mist" />
        <div className="h-9 bg-mist" />
        <div className="h-44 bg-mist-light" />
      </div>
    );
  }

  if (isError || !order) {
    return (
      <div>
        <h1 className="type-h2">{msg('Order details')}</h1>
        <p role="alert" className="notice my-6 text-danger">
          {error instanceof Error ? error.message : msg('Order not found')}
        </p>
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => refetch()}
            className="btn btn-primary"
          >
            <RefreshCw aria-hidden="true" className="size-4" />
            <span>{msg('Retry')}</span>
          </button>
          <Link to="/account/orders" className="btn btn-outline">
            {msg('Back to orders')}
          </Link>
        </div>
      </div>
    );
  }

  const statusCode = order.status?.code?.toUpperCase() || '';
  const canCancel = statusCode === 'PENDING' || statusCode === 'CONFIRMED';
  const canReturn = canRequestOrderReturn(statusCode);
  const isCompletedOrder = statusCode === 'COMPLETED';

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
      setCancelError(
        err instanceof Error ? err.message : msg('Could not cancel order.'),
      );
    }
  };

  return (
    <div>
      <Link
        to="/account/orders"
        className="inline-flex min-h-11 items-center gap-2 text-[15px] font-medium hover:text-wine"
      >
        <ArrowLeft aria-hidden="true" className="size-4.5" />
        <span>{msg('Back to order history')}</span>
      </Link>
      <h1 className="type-h2 pt-2 wrap-anywhere">
        {msg('Order #')}
        {order.orderCode}
      </h1>
      <p className="pt-1 text-ink-soft">
        {msg('Placed:')} {formatDateTime(order.placedAt)}
      </p>
      <div className="flex flex-wrap gap-x-7 gap-y-1 pt-3">
        <OrderStatusMark status={order.status} />
        <OrderStatusMark status={order.paymentStatus} />
      </div>

      <div className="flex flex-wrap items-center gap-x-7 gap-y-2 pt-4">
        {canReturn && (
          <Link
            to={`/account/orders/${order.id}/return`}
            className="btn btn-primary"
          >
            {msg('Request return')}
          </Link>
        )}

        <div className="-ml-1 flex flex-wrap items-center gap-x-7">
          <Link
            to={
              tracking?.shipment.trackingCode
                ? `/track-order/${encodeURIComponent(tracking.shipment.trackingCode)}`
                : '/track-order'
            }
            className="btn btn-text"
          >
            {tracking?.shipment.trackingCode
              ? msg('Track #{0}', tracking.shipment.trackingCode)
              : msg('Track shipment')}
          </Link>

          <Link
            to={`/support?order=${encodeURIComponent(order.orderCode)}`}
            className="btn btn-text"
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
              className="btn btn-text text-danger"
            >
              {msg('Cancel order')}
            </button>
          )}
        </div>
      </div>

      {notice && (
        <p role="status" className="notice mt-6 text-ok">
          {notice}
        </p>
      )}

      {order.cancelledAt && (
        <div className="notice mt-6 text-danger">
          <p className="font-semibold">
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
        <div className="notice mt-6 text-ok">
          <p className="font-semibold">{msg('This order is complete.')}</p>
          <p>{msg('Return period has ended.')}</p>
        </div>
      )}

      <div className="grid grid-cols-1 items-start gap-10 pt-8 xl:grid-cols-[minmax(0,1fr)_360px] xl:gap-14">
        <div className="min-w-0 space-y-10">
          <section
            aria-labelledby="order-tracking-title"
            className="border-t border-ink pt-6"
          >
            <h2 id="order-tracking-title" className="type-h3 pb-4">
              {msg('Shipment progress')}
            </h2>

            {isTrackingLoading ? (
              <div className="animate-pulse space-y-4">
                <div className="h-6 w-44 bg-mist" />
                <div className="h-9 bg-mist" />
              </div>
            ) : isTrackingError ? (
              <div className="notice flex flex-wrap items-center justify-between gap-x-6 text-warn">
                <span>{msg('Could not load tracking.')}</span>
                <button
                  type="button"
                  onClick={() => refetchTracking()}
                  className="btn btn-text"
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
              <div className="flex flex-wrap items-center justify-between gap-x-6">
                <p className="text-ink-soft">
                  {order.cancelledAt
                    ? msg('Order cancelled. No shipment.')
                    : msg('No tracking number yet. Check again later.')}
                </p>
                <Link to="/track-order" className="btn btn-text -ml-1">
                  {msg('Track another shipment')}
                </Link>
              </div>
            )}
          </section>

          <section
            aria-labelledby="order-items-title"
            className="border-t border-ink pt-6"
          >
            <h2 id="order-items-title" className="type-h3">
              {msg('Ordered products (')}
              {order.items.length})
            </h2>
            {statusCode !== 'DELIVERED' && (
              <p className="pt-1 text-sm text-ink-soft">
                {msg('You can review items after delivery.')}
              </p>
            )}
            <ul>
              {order.items.map((item) => (
                <li
                  key={item.id}
                  className="space-y-4 border-b border-line py-5"
                >
                  <div className="grid grid-cols-[72px_minmax(0,1fr)] gap-x-4 gap-y-1 sm:grid-cols-[88px_minmax(0,1fr)_auto] sm:gap-x-5">
                    <ProductImage
                      src={item.imageUrl}
                      alt={item.productName}
                      className="row-span-2 block aspect-4/5 w-full self-start bg-mist object-cover sm:row-span-1"
                    />
                    <div className="min-w-0">
                      <p className="font-semibold">{item.productName}</p>
                      {item.attributesSummary && (
                        <p className="text-sm text-ink-soft">
                          {variantLabel(item.attributesSummary)}
                        </p>
                      )}
                      <p className="type-num text-sm wrap-anywhere text-ink-soft">
                        SKU: {item.sku}
                      </p>
                      <p className="text-sm">
                        {formatVND(item.unitPrice)} × {item.quantity}
                      </p>
                    </div>
                    <p className="col-start-2 font-semibold whitespace-nowrap sm:col-start-3">
                      {formatVND(item.lineTotal)}
                    </p>
                  </div>
                  {statusCode === 'DELIVERED' && (
                    <PurchaseReview
                      orderId={order.id}
                      itemId={item.id}
                      name={item.productName}
                    />
                  )}
                </li>
              ))}
            </ul>
          </section>
        </div>

        <div className="-mx-5 bg-mist-light px-5 py-7 lg:mx-0 lg:p-8">
          <section aria-labelledby="order-payment-title">
            <h2 id="order-payment-title" className="type-h3">
              {msg('Payment')}
            </h2>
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
              {order.pricing.discountTotal > 0 && (
                <div className="flex items-baseline justify-between gap-4 text-ok">
                  <dt>{msg('Discount')}</dt>
                  <dd className="whitespace-nowrap">
                    -{formatVND(order.pricing.discountTotal)}
                  </dd>
                </div>
              )}
              <div className="flex items-baseline justify-between gap-4 border-t border-ink pt-3 font-semibold">
                <dt>{msg('Total')}</dt>
                <dd className="text-lg whitespace-nowrap">
                  {formatVND(order.pricing.grandTotal)}
                </dd>
              </div>
            </dl>
          </section>

          <section aria-labelledby="order-recipient-title" className="pt-8">
            <h2 id="order-recipient-title" className="type-h3 pb-2">
              {msg('Ship to')}
            </h2>
            <p className="font-semibold">{order.recipient.name}</p>
            <p>
              {msg('Phone:')} {order.recipient.phone}
            </p>
            <p>{order.recipient.address}</p>
            {order.recipient.note && (
              <p className="pt-2 text-ink-soft">
                {msg('Notes:')} {order.recipient.note}
              </p>
            )}
          </section>
        </div>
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
