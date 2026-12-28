import { variantLabel } from '../../../shared/i18n/labels.ts';
import { statusLabel } from '../../../shared/i18n/labels.ts';
import { msg } from '../../../shared/i18n/language.ts';
import { localizeApiError } from '../../../shared/api/localizeApiError.ts';
import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  formatDateTime,
  formatVND,
  normalizeSearchText,
} from '../../../shared/utils/formatters';
import { useCancelOrder, useMyOrders } from '../hooks/useOrders';
import type { OrderSummary } from '../types/orderType';
import { canRequestOrderReturn } from '../utils/orderValidation';
import { CancelOrderModal, type CancelTargetOrder } from './CancelOrderModal';
import { orderStatusTag } from './orderStatusTag';
import { ProductImage } from '../../../shared/components/ProductImage';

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
 * Customer Order History view matching Stitch screen_7_order_history ([UI-10]) for US-21 & US-23.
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
      setCancelError(localizeApiError(err, msg('Could not cancel order.')));
    }
  };

  if (isLoading) {
    return (
      <div aria-busy="true">
        <h1 className="shop-h1">{msg('Order history')}</h1>
        <p role="status" className="sr-only">
          {msg('Loading…')}
        </p>
        <div className="shop-skeleton mt-6 h-11 max-w-[420px] rounded-full" />
        <div className="shop-skeleton mt-4 h-12" />
        {[1, 2, 3].map((row) => (
          <div key={row} className="border-b border-line py-6">
            <div className="shop-skeleton mb-4 h-11 w-1/2" />
            <div className="grid grid-cols-[96px_minmax(0,1fr)] gap-4 sm:grid-cols-[120px_minmax(0,1fr)] sm:gap-6">
              <div className="shop-skeleton h-32 sm:h-40" />
              <div>
                <div className="shop-skeleton h-5 w-2/3" />
                <div className="shop-skeleton mt-2.5 h-4 w-2/5" />
              </div>
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (isError) {
    return (
      <div>
        <h1 className="shop-h1">{msg('Order history')}</h1>
        <div role="alert" className="max-w-[560px] pt-8">
          <p className="pb-6">
            {localizeApiError(error, msg('Could not load orders.'))}
          </p>
          <button
            type="button"
            onClick={() => refetch()}
            className="shop-btn max-sm:w-full"
          >
            {msg('Retry')}
          </button>
        </div>
      </div>
    );
  }

  const hasOrders = orders.length > 0;

  return (
    <div>
      <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
        <h1 className="shop-h1">{msg('Order history')}</h1>
        {hasOrders && (
          <p className="shop-sub">
            {orders.length} {msg('orders')}
          </p>
        )}
      </div>

      {hasOrders && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-x-6 pt-2 pb-4">
            <p className="shop-sub">
              {msg('Eligible order value')}{' '}
              <span className="shop-price text-ink">
                {formatVND(totalSpent)}
              </span>
            </p>
            <Link to="/track-order" className="shop-link">
              {msg('Track shipment')}
            </Link>
          </div>

          <div role="search">
            <label htmlFor="order-search" className="shop-label">
              {msg('Search orders')}
            </label>
            <input
              id="order-search"
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={msg('Order code or product name')}
              className="shop-input h-11 rounded-full px-4.5 sm:max-w-[420px]"
            />
          </div>

          <div
            role="group"
            aria-label={msg('Filter by order status')}
            className="shop-tabs mt-4"
          >
            {STATUS_TABS.map((tab) => (
              <button
                key={tab.code}
                type="button"
                aria-pressed={activeTab === tab.code}
                onClick={() => setActiveTab(tab.code)}
                className="shop-tab min-w-11"
              >
                {tab.label}
              </button>
            ))}
          </div>
        </>
      )}

      <div role="status">
        {toastMessage && (
          <p className="shop-note mt-5 text-sm leading-5">{toastMessage}</p>
        )}
      </div>

      {filteredOrders.length === 0 ? (
        <div className="max-w-[560px] pt-8">
          <h2 className="text-[22px] leading-[30px]">
            {hasOrders ? msg('No matching orders') : msg('No orders yet')}
          </h2>
          <p className="pt-2">
            {hasOrders
              ? msg('Change status or search terms.')
              : msg('Start shopping to track your orders here.')}
          </p>
          {!hasOrders && (
            <Link to="/products" className="shop-btn mt-6 max-sm:w-full">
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
                <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 pb-4">
                  <div className="min-w-0">
                    <h2 className="shop-h3 wrap-anywhere">{order.orderCode}</h2>
                    <p className="shop-sub">
                      {msg(
                        'Placed at {0}, items: {1}',
                        formatDateTime(order.placedAt),
                        order.totalItems,
                      )}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <span className={orderStatusTag(statusCode)}>
                      {statusLabel(order.status)}
                    </span>
                    <span className={orderStatusTag(order.paymentStatus?.code)}>
                      {statusLabel(order.paymentStatus)}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-[96px_minmax(0,1fr)] gap-4 sm:grid-cols-[120px_minmax(0,1fr)_200px] sm:gap-6">
                  {order.firstItem && (
                    <>
                      <ProductImage
                        src={order.firstItem.imageUrl}
                        alt={order.firstItem.productName}
                        className="h-32 w-24 bg-ground object-cover sm:h-40 sm:w-30"
                      />
                      <div className="min-w-0 wrap-anywhere">
                        <p>{order.firstItem.productName}</p>
                        <p className="shop-sub">
                          {(order.firstItem.attributesSummary &&
                            variantLabel(order.firstItem.attributesSummary)) ||
                            order.firstItem.sku}
                        </p>
                        <p className="shop-sub">
                          {msg('Quantity: {0}', order.firstItem.quantity)}
                        </p>
                      </div>
                    </>
                  )}

                  <div className="col-span-full flex flex-col gap-2 sm:col-span-1 sm:col-start-3 sm:text-right">
                    <p className="shop-price pb-1 text-[22px] leading-7">
                      {formatVND(order.grandTotal)}
                    </p>
                    <Link
                      to={`/account/orders/${order.id}`}
                      className="shop-btn shop-btn-outline shop-btn-sm"
                    >
                      {msg('View details')}
                    </Link>
                    {canCancel && (
                      <button
                        type="button"
                        onClick={() => {
                          setCancelError(null);
                          setCancelTarget(order);
                        }}
                        className="shop-link justify-center"
                      >
                        {msg('Cancel order')}
                      </button>
                    )}
                    {canReturn && (
                      <Link
                        to={`/account/orders/${order.id}/return`}
                        className="shop-link justify-center"
                      >
                        {msg('Request return')}
                      </Link>
                    )}
                  </div>
                </div>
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
