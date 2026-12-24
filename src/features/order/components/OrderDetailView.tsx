import { variantLabel } from '../../../shared/i18n/labels.ts';
import { statusLabel } from '../../../shared/i18n/labels.ts';
import { msg } from '../../../shared/i18n/language.ts';
import { PurchaseReview } from './purchaseReview';
import React, { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  MapPin,
  MessageSquare,
  RefreshCw,
  RotateCcw,
  Truck,
  XCircle,
} from 'lucide-react';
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
      <div className="space-y-4 rounded-xs border border-line bg-white p-6">
        <div className="h-7 w-48 animate-pulse rounded-xs bg-mist" />
        <div className="h-44 animate-pulse rounded-xs bg-mist" />
      </div>
    );
  }

  if (isError || !order) {
    return (
      <div className="rounded-xs border border-danger/40 bg-mist-light p-8 text-center">
        <p className="text-sm font-medium text-danger">
          {error instanceof Error ? error.message : msg('Order not found')}
        </p>
        <div className="mt-4 flex justify-center gap-3">
          <button
            type="button"
            onClick={() => refetch()}
            className="inline-flex cursor-pointer items-center gap-2 rounded-xs border border-danger/40 bg-white px-4 py-2 text-sm font-semibold text-danger"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>{msg('Retry')}</span>
          </button>
          <Link
            to="/account/orders"
            className="rounded-xs bg-wine px-4 py-2 text-sm font-semibold text-white"
          >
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
    <div className="space-y-6 rounded-xs border border-line bg-white p-6">
      <div className="flex flex-col gap-4 border-b border-line pb-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <Link
            to="/account/orders"
            className="mb-2 inline-flex items-center gap-1.5 text-sm text-ink-soft hover:text-ink"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>{msg('Back to order history')}</span>
          </Link>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-medium text-ink">
              {msg('Order #')}
              {order.orderCode}
            </h1>
            <span className="rounded-xs border border-line bg-mist-light px-2.5 py-0.5 text-[13px] font-semibold text-ink">
              {statusLabel(order.status)}
            </span>
            <span className="rounded-xs border border-line bg-mist-light px-2.5 py-0.5 text-[13px] font-semibold text-ink">
              {statusLabel(order.paymentStatus)}
            </span>
          </div>
          <p className="mt-1 text-sm text-ink-soft">
            {msg('Placed:')} {formatDateTime(order.placedAt)}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            to={
              tracking?.shipment.trackingCode
                ? `/track-order/${encodeURIComponent(tracking.shipment.trackingCode)}`
                : '/track-order'
            }
            className="inline-flex h-9 items-center gap-1.5 rounded-xs border border-line bg-white px-3 text-sm font-medium text-ink hover:border-ink"
          >
            <Truck className="h-3.5 w-3.5" />
            <span>
              {tracking?.shipment.trackingCode
                ? msg('Track #{0}', tracking.shipment.trackingCode)
                : msg('Track shipment')}
            </span>
          </Link>

          <Link
            to={`/support?order=${encodeURIComponent(order.orderCode)}`}
            className="inline-flex h-9 items-center gap-1.5 rounded-xs border border-line bg-white px-3 text-sm font-medium text-ink hover:border-ink"
          >
            <MessageSquare className="h-3.5 w-3.5" />
            <span>{msg('Get help')}</span>
          </Link>

          {canReturn && (
            <Link
              to={`/account/orders/${order.id}/return`}
              className="inline-flex h-9 items-center gap-1.5 rounded-xs bg-wine px-4 text-sm font-medium text-white hover:bg-wine-deep"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>{msg('Request return')}</span>
            </Link>
          )}

          {canCancel && (
            <button
              type="button"
              onClick={() => {
                setCancelError(null);
                setIsCancelOpen(true);
              }}
              className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xs border border-danger/40 bg-mist-light px-3.5 text-sm font-medium text-danger hover:bg-mist-light"
            >
              <XCircle className="h-3.5 w-3.5" />
              <span>{msg('Cancel order')}</span>
            </button>
          )}
        </div>
      </div>

      {notice && (
        <div className="rounded-xs border border-ok/40 bg-mist-light px-4 py-3 text-sm text-ok">
          {notice}
        </div>
      )}

      {order.cancelledAt && (
        <div className="rounded-xs border border-danger/40 bg-mist-light p-4 text-sm text-danger">
          <p className="font-semibold">
            {msg('Order cancelled at')} {formatDateTime(order.cancelledAt)}
          </p>
          {order.cancelReason && (
            <p className="mt-1 text-danger">
              {msg('Reason:')} {order.cancelReason}
            </p>
          )}
        </div>
      )}

      {isCompletedOrder && (
        <div className="flex items-start gap-2.5 rounded-xs border border-ok/40 bg-mist-light p-4 text-sm text-ok">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-ok" />
          <div>
            <p className="font-semibold">{msg('Order completed.')}</p>
            <p className="mt-0.5 text-ok">{msg('Return period has ended.')}</p>
          </div>
        </div>
      )}

      {/* Embedded Shipment Tracking Timeline (US-22) */}
      <section aria-label={msg('Shipment tracking')} className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-ink-soft">
            {msg('Tracking & location')}
          </h2>
        </div>

        {isTrackingLoading ? (
          <div className="space-y-3 rounded-xs border border-line bg-mist-light p-5">
            <div className="h-5 w-44 animate-pulse rounded-xs bg-mist" />
            <div className="h-24 animate-pulse rounded-xs bg-mist" />
          </div>
        ) : isTrackingError ? (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xs border border-warn/40 bg-mist-light p-4 text-sm text-warn">
            <span>{msg('Could not load tracking.')}</span>
            <button
              type="button"
              onClick={() => refetchTracking()}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xs border border-warn/40 bg-white px-3 py-1 font-medium text-warn hover:bg-mist-light"
            >
              <RefreshCw className="h-3 w-3" />
              <span>{msg('Reload')}</span>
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
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xs border border-dashed border-field bg-mist-light p-4 text-sm text-ink-soft">
            <div className="flex items-center gap-2.5">
              <Truck className="h-4 w-4 shrink-0 text-ink-soft" />
              <span>
                {order.cancelledAt
                  ? msg('Order cancelled. No shipment.')
                  : msg('No tracking number yet. Check again later.')}
              </span>
            </div>
            <Link
              to="/track-order"
              className="font-semibold text-ink underline underline-offset-4 hover:text-ink-soft"
            >
              {msg('Track another shipment')}
            </Link>
          </div>
        )}
      </section>

      {/* Recipient & Pricing Info */}
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <div className="rounded-xs border border-line bg-mist-light p-4 text-sm">
          <p className="flex items-center gap-1.5 text-[13px] font-semibold text-ink-soft">
            <MapPin className="h-3.5 w-3.5" />
            <span>{msg('Delivery details')}</span>
          </p>
          <p className="mt-2 text-sm font-semibold text-ink">
            {order.recipient.name}
          </p>
          <p className="mt-1 text-ink">
            {msg('Phone:')} {order.recipient.phone}
          </p>
          <p className="mt-1 text-ink">{order.recipient.address}</p>
          {order.recipient.note && (
            <p className="mt-2 border-t border-line pt-2 text-ink-soft">
              {msg('Notes:')} {order.recipient.note}
            </p>
          )}
        </div>

        <div className="rounded-xs border border-line bg-mist-light p-4 text-sm">
          <p className="text-[13px] font-semibold text-ink-soft">
            {msg('Payment details')}
          </p>
          <div className="mt-2 space-y-1.5">
            <div className="flex justify-between text-ink-soft">
              <span>{msg('Subtotal')}</span>
              <span className="font-medium text-ink">
                {formatVND(order.pricing.subtotal)}
              </span>
            </div>
            <div className="flex justify-between text-ink-soft">
              <span>{msg('Discount')}</span>
              <span className="font-medium text-ink">
                -{formatVND(order.pricing.discountTotal)}
              </span>
            </div>
            <div className="flex justify-between text-ink-soft">
              <span>{msg('Shipping')}</span>
              <span className="font-medium text-ink">
                {formatVND(order.pricing.shippingFee)}
              </span>
            </div>
            <div className="flex justify-between border-t border-line pt-2 text-sm font-bold text-ink">
              <span>{msg('Total')}</span>
              <span>{formatVND(order.pricing.grandTotal)}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Purchased Items List */}
      <div className="space-y-3">
        <h2 className="text-sm font-semibold text-ink-soft">
          {msg('Ordered products (')}
          {order.items.length})
        </h2>
        {statusCode !== 'DELIVERED' && (
          <p className="mb-3 text-sm text-ink-soft">
            {msg('You can review items after delivery.')}
          </p>
        )}
        <div className="divide-y divide-line rounded-xs border border-line">
          {order.items.map((item) => (
            <div key={item.id} className="min-w-0 space-y-3 p-4 text-sm">
              <div className="flex items-center justify-between gap-4 text-sm">
                <div className="flex items-center gap-3.5">
                  <ProductImage
                    src={item.imageUrl}
                    alt={item.productName}
                    className="h-16 w-12 shrink-0 bg-mist object-cover"
                  />
                  <div>
                    <p className="text-sm font-semibold text-ink">
                      {item.productName}
                    </p>
                    <p className="mt-0.5 text-ink-soft">
                      SKU: {item.sku}{' '}
                      {item.attributesSummary
                        ? `• ${variantLabel(item.attributesSummary)}`
                        : ''}
                    </p>
                    <p className="mt-0.5 text-ink">
                      {formatVND(item.unitPrice)} × {item.quantity}
                    </p>
                  </div>
                </div>
                <span className="text-sm font-bold text-ink">
                  {formatVND(item.lineTotal)}
                </span>
              </div>
              {statusCode === 'DELIVERED' && (
                <PurchaseReview
                  orderId={order.id}
                  itemId={item.id}
                  name={item.productName}
                />
              )}
            </div>
          ))}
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
