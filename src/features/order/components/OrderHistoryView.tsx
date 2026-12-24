import { variantLabel } from '../../../shared/i18n/labels.ts';
import { statusLabel } from '../../../shared/i18n/labels.ts';
import { msg } from '../../../shared/i18n/language.ts';
import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Package,
  RefreshCw,
  RotateCcw,
  Search,
  Truck,
  XCircle,
} from 'lucide-react';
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

function getStatusBadgeClass(code: string): string {
  switch (code.toUpperCase()) {
    case 'COMPLETED':
    case 'DELIVERED':
    case 'PAID':
      return 'border-ok/40 bg-mist-light text-ok';
    case 'SHIPPING':
    case 'PACKING':
    case 'CONFIRMED':
      return 'border-info/40 bg-mist-light text-info';
    case 'CANCELLED':
    case 'UNPAID':
      return 'border-danger/40 bg-mist-light text-danger';
    default:
      return 'border-warn/40 bg-mist-light text-warn';
  }
}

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
      setCancelError(
        err instanceof Error ? err.message : msg('Could not cancel order.'),
      );
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-4 rounded-xs border border-line bg-white p-6">
        <div className="h-8 w-48 animate-pulse rounded-xs bg-mist" />
        <div className="h-32 animate-pulse rounded-xs bg-mist" />
        <div className="h-32 animate-pulse rounded-xs bg-mist" />
      </div>
    );
  }

  if (isError) {
    return (
      <div className="rounded-xs border border-danger/40 bg-mist-light p-8 text-center">
        <p className="text-sm font-medium text-danger">
          {error instanceof Error
            ? error.message
            : msg('Could not load orders.')}
        </p>
        <button
          type="button"
          onClick={() => refetch()}
          className="mt-4 inline-flex cursor-pointer items-center gap-2 rounded-xs border border-danger/40 bg-white px-4 py-2 text-sm font-semibold text-danger"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          <span>{msg('Retry')}</span>
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6 rounded-xs border border-line bg-white p-6">
      {/* Header & Summary Metric */}
      <div className="flex flex-col gap-4 border-b border-line pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[13px] font-semibold text-ink-soft">
            {msg('PURCHASE HISTORY')}
          </p>
          <div className="mt-1 flex items-center gap-3">
            <h1 className="text-2xl font-medium text-ink">
              {msg('My orders')}
            </h1>
            <span className="rounded-xs bg-mist-light px-2.5 py-0.5 text-sm font-semibold text-ink">
              {orders.length} {msg('orders')}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <div className="rounded-xs border border-line bg-mist-light px-4 py-2 text-right">
            <p className="text-[13px] font-semibold text-ink-soft">
              {msg('Eligible order value')}
            </p>
            <p className="text-sm font-bold text-ink">
              {formatVND(totalSpent)}
            </p>
          </div>
          <Link
            to="/track-order"
            className="inline-flex h-10 items-center gap-1.5 rounded-xs border border-line bg-white px-3.5 text-sm font-medium text-ink hover:border-ink"
          >
            <Truck className="h-3.5 w-3.5" />
            <span>{msg('Track shipment')}</span>
          </Link>
        </div>
      </div>

      {toastMessage && (
        <div className="rounded-xs border border-ok/40 bg-mist-light px-4 py-3 text-sm text-ok">
          {toastMessage}
        </div>
      )}

      {/* Status Filter Pills & Search */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap gap-1.5">
          {STATUS_TABS.map((tab) => (
            <button
              key={tab.code}
              type="button"
              onClick={() => setActiveTab(tab.code)}
              className={`cursor-pointer rounded-xs border px-3 py-1.5 text-sm font-medium transition ${
                activeTab === tab.code
                  ? 'border-ink bg-wine text-white'
                  : 'border-line bg-white text-ink-soft hover:border-ink hover:text-ink'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full lg:w-64">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-ink-soft" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={msg('Search order or product...')}
            className="h-9 w-full rounded-xs border border-line bg-mist-light pr-3 pl-9 text-sm text-ink focus:border-wine focus:bg-white focus:outline-none"
          />
        </div>
      </div>

      {/* Orders List */}
      {filteredOrders.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xs border border-dashed border-line bg-mist-light px-6 py-14 text-center">
          <Package className="h-9 w-9 text-ink-soft" />
          <h2 className="mt-3 text-base font-semibold text-ink">
            {orders.length === 0
              ? msg('No orders yet')
              : msg('No matching orders')}
          </h2>
          <p className="mt-1 text-sm text-ink-soft">
            {orders.length === 0
              ? msg('Start shopping to track your orders here.')
              : msg('Change status or search terms.')}
          </p>
          {orders.length === 0 && (
            <Link
              to="/products"
              className="mt-5 rounded-xs bg-wine px-5 py-2.5 text-sm font-medium text-white hover:bg-wine-deep"
            >
              {msg('Explore products')}
            </Link>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {filteredOrders.map((order) => {
            const statusCode = order.status?.code?.toUpperCase() || '';
            const paymentCode = order.paymentStatus?.code?.toUpperCase() || '';
            const canCancel =
              statusCode === 'PENDING' || statusCode === 'CONFIRMED';
            const canReturn = canRequestOrderReturn(statusCode);

            return (
              <div
                key={order.id}
                className="rounded-xs border border-line bg-white p-5 transition hover:border-ink/40"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-3.5">
                  <div className="flex flex-wrap items-center gap-6">
                    <div>
                      <p className="text-[13px] font-semibold text-ink-soft">
                        {msg('Order number')}
                      </p>
                      <p className="text-sm font-bold text-ink">
                        #{order.orderCode}
                      </p>
                    </div>
                    <div>
                      <p className="text-[13px] font-semibold text-ink-soft">
                        {msg('Order date')}
                      </p>
                      <p className="text-sm font-medium text-ink">
                        {formatDateTime(order.placedAt)}
                      </p>
                    </div>
                    <div>
                      <p className="text-[13px] font-semibold text-ink-soft">
                        {msg('Total')}
                      </p>
                      <p className="text-sm font-bold text-ink">
                        {formatVND(order.grandTotal)}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`rounded-xs border px-2.5 py-1 text-[13px] font-semibold ${getStatusBadgeClass(statusCode)}`}
                    >
                      {statusLabel(order.status)}
                    </span>
                    <span
                      className={`rounded-xs border px-2.5 py-1 text-[13px] font-semibold ${getStatusBadgeClass(paymentCode)}`}
                    >
                      {statusLabel(order.paymentStatus)}
                    </span>
                  </div>
                </div>

                <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  {order.firstItem ? (
                    <div className="flex items-center gap-3.5">
                      <ProductImage
                        src={order.firstItem.imageUrl}
                        alt={order.firstItem.productName}
                        className="h-16 w-12 shrink-0 bg-mist object-cover"
                      />
                      <div>
                        <p className="text-sm font-semibold text-ink">
                          {order.firstItem.productName}
                        </p>
                        <p className="mt-0.5 text-[13px] text-ink-soft">
                          {(order.firstItem.attributesSummary &&
                            variantLabel(order.firstItem.attributesSummary)) ||
                            order.firstItem.sku}{' '}
                          {msg('• Qty:')} {order.firstItem.quantity}
                        </p>
                        {order.totalItems > 1 && (
                          <p className="mt-0.5 text-[13px] font-medium text-ink">
                            {msg('and a total of')} {order.totalItems}{' '}
                            {msg('items in this order')}
                          </p>
                        )}
                      </div>
                    </div>
                  ) : (
                    <p className="text-sm text-ink-soft">
                      {msg('Total')} {order.totalItems} {msg('products')}
                    </p>
                  )}

                  <div className="flex flex-wrap items-center gap-2">
                    {canCancel && (
                      <button
                        type="button"
                        onClick={() => {
                          setCancelError(null);
                          setCancelTarget(order);
                        }}
                        className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xs border border-danger/40 bg-mist-light px-3 text-sm font-medium text-danger hover:bg-mist-light"
                      >
                        <XCircle className="h-3.5 w-3.5" />
                        <span>{msg('Cancel order')}</span>
                      </button>
                    )}

                    {canReturn && (
                      <Link
                        to={`/account/orders/${order.id}/return`}
                        className="inline-flex h-9 items-center gap-1.5 rounded-xs border border-line bg-white px-3 text-sm font-medium text-ink hover:border-ink"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        <span>{msg('Request return')}</span>
                      </Link>
                    )}

                    <Link
                      to={`/account/orders/${order.id}`}
                      className="inline-flex h-9 items-center gap-1.5 rounded-xs bg-wine px-4 text-sm font-medium text-white hover:bg-wine-deep"
                    >
                      <span>{msg('View details')}</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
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
