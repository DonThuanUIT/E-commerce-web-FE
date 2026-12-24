import { variantLabel } from '../../../shared/i18n/labels.ts';
import { msg } from '../../../shared/i18n/language.ts';
import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { RefreshCw } from 'lucide-react';
import {
  formatDateTime,
  formatVND,
  normalizeSearchText,
} from '../../../shared/utils/formatters';
import { useCancelOrder, useMyOrders } from '../hooks/useOrders';
import type { OrderSummary } from '../types/orderType';
import { canRequestOrderReturn } from '../utils/orderValidation';
import { CancelOrderModal, type CancelTargetOrder } from './CancelOrderModal';
import { ProductImage } from '../../../shared/components/ProductImage';
import { OrderStatusMark } from './orderStatusMark';

const STATUS_TABS = [
  { code: 'ALL', label: msg('All') },
  { code: 'PENDING', label: msg('Pending') },
  { code: 'CONFIRMED', label: msg('Confirmed') },
  { code: 'PACKING', label: msg('Packing') },
  { code: 'SHIPPING', label: msg('Out for delivery') },
  { code: 'DELIVERED', label: msg('Delivered') },
  { code: 'COMPLETED', label: msg('Completed') },
  { code: 'CANCELLED', label: msg('Cancelled') },
];

/**
 * Order history of the signed-in customer, with filters and cancellation (US-21, US-23).
 */
export const OrderHistoryView: React.FC = () => {
  const {
    data: orders = [],
    isLoading,
    isError,
    error,
    refetch,
  } = useMyOrders();
  const cancelMutation = useCancelOrder();

  const [activeTab, setActiveTab] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [cancelTarget, setCancelTarget] = useState<CancelTargetOrder | null>(
    null,
  );
  const [cancelError, setCancelError] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const filteredOrders = useMemo(() => {
    const normalizedQ = normalizeSearchText(searchQuery);
    return orders.filter((order: OrderSummary) => {
      const statusCode = order.status?.code?.toUpperCase() || '';
      if (activeTab !== 'ALL' && statusCode !== activeTab) {
        return false;
      }
      if (!normalizedQ) return true;
      const matchesCode = normalizeSearchText(order.orderCode).includes(
        normalizedQ,
      );
      const matchesItem = order.firstItem
        ? normalizeSearchText(order.firstItem.productName).includes(normalizedQ)
        : false;
      return matchesCode || matchesItem;
    });
  }, [activeTab, orders, searchQuery]);

  const totalSpent = useMemo(
    () =>
      orders
        .filter((o) => o.status?.code?.toUpperCase() !== 'CANCELLED')
        .reduce((acc, o) => acc + o.grandTotal, 0),
    [orders],
  );

  const handleConfirmCancel = async (reason: string) => {
    if (!cancelTarget) return;
    setCancelError(null);
    try {
      await cancelMutation.mutateAsync({
        orderId: cancelTarget.id,
        payload: { reason },
      });
      setToastMessage(msg('Order #{0} cancelled.', cancelTarget.orderCode));
      setCancelTarget(null);
      setTimeout(() => setToastMessage(null), 4000);
    } catch (err) {
      setCancelError(
        err instanceof Error ? err.message : msg('Could not cancel order.'),
      );
    }
  };

  if (isLoading) {
    return (
      <div className="animate-pulse space-y-6">
        <div className="h-10 w-64 bg-mist lg:h-15" />
        <div className="h-24 bg-mist" />
        <div className="h-24 bg-mist" />
        <div className="h-24 bg-mist" />
      </div>
    );
  }

  if (isError) {
    return (
      <div>
        <h1 className="type-h1">{msg('Order history')}</h1>
        <p role="alert" className="notice my-6 text-danger">
          {error instanceof Error
            ? error.message
            : msg('Could not load orders.')}
        </p>
        <button
          type="button"
          onClick={() => refetch()}
          className="btn btn-outline"
        >
          <RefreshCw aria-hidden="true" className="size-4" />
          <span>{msg('Retry')}</span>
        </button>
      </div>
    );
  }

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-5">
        <div>
          <h1 className="type-h1">{msg('Order history')}</h1>
          <p className="flex flex-wrap items-center gap-x-5 pt-1 text-ink-soft">
            <span>
              {orders.length} {msg('orders')}
            </span>
            <span>
              {msg('Eligible order value')}{' '}
              <b className="font-semibold text-ink">{formatVND(totalSpent)}</b>
            </span>
            <Link to="/track-order" className="btn btn-text -ml-1">
              {msg('Track shipment')}
            </Link>
          </p>
        </div>

        <div className="w-full sm:w-80">
          <label htmlFor="order-search" className="field-label">
            {msg('Find an order')}
          </label>
          <input
            id="order-search"
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={msg('Order code or product name')}
            className="field"
          />
        </div>
      </div>

      {toastMessage && (
        <p role="status" className="notice mt-6 text-ok">
          {toastMessage}
        </p>
      )}

      <div
        role="group"
        aria-label={msg('Filter by status')}
        className="-mx-5 mt-5 overflow-x-auto px-5 lg:mx-0 lg:mt-7 lg:px-0"
      >
        <div className="flex min-w-max gap-6 border-b border-ink">
          {STATUS_TABS.map((tab) => (
            <button
              key={tab.code}
              type="button"
              aria-pressed={activeTab === tab.code}
              onClick={() => setActiveTab(tab.code)}
              className="min-h-11 cursor-pointer border-b-3 border-transparent text-sm font-medium whitespace-nowrap text-ink-soft -outline-offset-2 hover:text-ink aria-pressed:border-wine aria-pressed:font-semibold aria-pressed:text-ink"
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {filteredOrders.length === 0 ? (
        <div className="py-14">
          <h2 className="type-h3">
            {orders.length === 0
              ? msg('No orders yet')
              : msg('No matching orders')}
          </h2>
          <p className="pt-1.5 text-ink-soft">
            {orders.length === 0
              ? msg('Start shopping to track your orders here.')
              : msg('Change status or search terms.')}
          </p>
          {orders.length === 0 && (
            <Link to="/products" className="btn btn-primary mt-5">
              {msg('Explore products')}
            </Link>
          )}
        </div>
      ) : (
        <ul>
          {filteredOrders.map((order) => {
            const statusCode = order.status?.code?.toUpperCase() || '';
            const canCancel =
              statusCode === 'PENDING' || statusCode === 'CONFIRMED';
            const canReturn = canRequestOrderReturn(statusCode);

            return (
              <li key={order.id} className="border-b border-line py-6">
                <div className="grid grid-cols-[56px_minmax(0,1fr)] items-center gap-x-4 gap-y-3 xl:grid-cols-[56px_minmax(0,1fr)_160px_120px_110px] xl:gap-x-6">
                  {order.firstItem ? (
                    <ProductImage
                      src={order.firstItem.imageUrl}
                      alt={order.firstItem.productName}
                      className="block aspect-4/5 w-full self-start bg-mist object-cover"
                    />
                  ) : (
                    <div
                      aria-hidden="true"
                      className="aspect-4/5 w-full self-start bg-mist"
                    />
                  )}

                  <div className="min-w-0">
                    <h2 className="font-semibold wrap-anywhere">
                      {order.orderCode}
                    </h2>
                    <p className="text-sm text-ink-soft">
                      {msg(
                        'Placed {0}, {1} item(s)',
                        formatDateTime(order.placedAt),
                        order.totalItems,
                      )}
                    </p>
                    {order.firstItem && (
                      <p className="pt-1 text-sm">
                        {order.firstItem.productName}
                        <span className="text-ink-soft">
                          ,{' '}
                          {(order.firstItem.attributesSummary &&
                            variantLabel(order.firstItem.attributesSummary)) ||
                            order.firstItem.sku}
                          , {msg('quantity {0}', order.firstItem.quantity)}
                        </span>
                      </p>
                    )}
                  </div>

                  <div className="col-span-full flex flex-wrap gap-x-5 gap-y-1 xl:col-span-1 xl:flex-col">
                    <OrderStatusMark status={order.status} />
                    <OrderStatusMark status={order.paymentStatus} />
                  </div>

                  <div className="col-span-full flex items-center justify-between gap-4 xl:contents">
                    <p className="text-lg font-semibold whitespace-nowrap xl:text-right">
                      {formatVND(order.grandTotal)}
                    </p>
                    <Link
                      to={`/account/orders/${order.id}`}
                      className="btn btn-text xl:justify-self-end"
                    >
                      {msg('View details')}
                    </Link>
                  </div>
                </div>

                {(canCancel || canReturn) && (
                  <div className="flex flex-wrap items-center gap-x-7 gap-y-3 pt-3 xl:pl-20">
                    {canCancel && (
                      <button
                        type="button"
                        onClick={() => {
                          setCancelError(null);
                          setCancelTarget(order);
                        }}
                        className="btn btn-text -ml-1"
                      >
                        {msg('Cancel order')}
                      </button>
                    )}

                    {canReturn && (
                      <Link
                        to={`/account/orders/${order.id}/return`}
                        className="btn btn-outline"
                      >
                        {msg('Request return')}
                      </Link>
                    )}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}

      {cancelTarget && (
        <CancelOrderModal
          key={cancelTarget.id}
          isOpen
          orderCode={cancelTarget.orderCode}
          paymentStatusCode={cancelTarget.paymentStatus?.code}
          grandTotal={cancelTarget.grandTotal}
          isSubmitting={cancelMutation.isPending}
          errorMessage={cancelError}
          onClose={() => setCancelTarget(null)}
          onConfirm={handleConfirmCancel}
        />
      )}
    </div>
  );
};
