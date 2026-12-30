import {
  variantLabel,
  paymentMethodLabel,
} from '../../../shared/i18n/labels.ts';
import { statusLabel } from '../../../shared/i18n/labels.ts';
import { msg } from '../../../shared/i18n/language.ts';
import { PaymentSync, PaymentSyncShortcut } from './PaymentSync';
import React, { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  Check,
  Clock,
  Copy,
  CreditCard,
  History,
  MapPin,
  Package,
  RefreshCw,
  RotateCcw,
  User,
  X,
} from 'lucide-react';
import { useStaffPermission } from '../../staffAuth/hooks/useStaffPermission';
import { localizeApiError } from '../../../shared/api/localizeApiError';
import {
  useAdminOrderDetail,
  useAdminOrderTransition,
} from '../hooks/useAdminOrders';
import type { AdminOrderAction } from '../services/adminOrderService';
import {
  formatAdminDateTime,
  formatAdminVND,
  shouldShowOrderTransitionBanner,
} from '../utils/adminOrderFormatters';
import { OrderStatusBadge, PaymentStatusBadge } from './adminOrderBadges';
import { AdminCancelOrderDialog } from './adminCancelOrderDialog';
import { AdminRefundForm } from './adminRefundForm';
import { AdminOrderShipmentSection } from './adminOrderShipmentSection';
import { ORDER_REFUND_STATUS_LABELS } from '../types/adminOrderType';
import { ProductImage } from '../../../shared/components/ProductImage';

const ACTION_DONE: Record<AdminOrderAction, string> = {
  confirm: msg('Order confirmed.'),
  'start-packing': msg('Packing started.'),
  cancel: msg('Order cancelled and stock released.'),
  'complete-refund': msg('Refund recorded.'),
};

/**
 * Administrative Order Detail view matching Stitch Screen 5 (US-47).
 * Displays line items, payment records, refunds, and order_status_history timeline.
 */
export const AdminOrderDetailView: React.FC = () => {
  const { orderId } = useParams<{ orderId: string }>();
  const {
    data: order,
    isLoading,
    isError,
    error,
    refetch,
    isRefetching,
  } = useAdminOrderDetail(orderId);
  const canUpdateOrder = useStaffPermission('order:write');
  const transition = useAdminOrderTransition();

  const [copiedCode, setCopiedCode] = useState(false);
  const [isCancelling, setIsCancelling] = useState(false);

  const handleCopyCode = (code: string) => {
    navigator.clipboard?.writeText(code);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 1500);
  };

  if (isLoading) {
    return (
      <div className="mx-auto max-w-7xl space-y-6 p-4 sm:p-8">
        <div className="h-24 animate-pulse rounded-lg bg-surface-container" />
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="h-80 animate-pulse rounded-lg bg-surface-container lg:col-span-8" />
          <div className="h-80 animate-pulse rounded-lg bg-surface-container lg:col-span-4" />
        </div>
      </div>
    );
  }

  if (isError || !order) {
    return (
      <div className="mx-auto max-w-3xl p-4 sm:p-8">
        <Link
          to="/admin/orders"
          className="inline-flex items-center gap-1.5 font-label-sm uppercase text-secondary hover:text-on-surface"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          {msg('Back to orders')}
        </Link>

        <div className="mt-6 rounded-lg border border-error/40 bg-surface-container-lowest p-8 text-center shadow-sm">
          <AlertCircle className="mx-auto h-9 w-9 text-error" />
          <h2 className="mt-3 font-headline-sm uppercase text-on-surface">
            {msg('Order not found')}
          </h2>
          <p className="mt-1 font-body-sm text-secondary">
            {localizeApiError(error, msg('Order not found or access denied.'))}
          </p>
          <button
            type="button"
            onClick={() => refetch()}
            className="mt-4 inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[#e5e7eb] bg-surface-container px-4 py-2 font-label-md uppercase text-on-surface hover:bg-surface-container-high"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            {msg('Retry')}
          </button>
        </div>
      </div>
    );
  }

  const orderAction =
    order.status.code === 'PENDING'
      ? 'confirm'
      : order.status.code === 'CONFIRMED'
        ? 'start-packing'
        : null;
  const isConfirmation = orderAction === 'confirm';
  const ActionIcon = isConfirmation ? Check : Package;

  return (
    <div className="mx-auto max-w-7xl space-y-6 p-4 sm:p-8">
      {/* Top Breadcrumb & Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 font-label-sm uppercase text-secondary">
          <Link
            to="/admin/orders"
            className="inline-flex items-center gap-1.5 text-secondary transition hover:text-on-surface"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            {msg('Orders')}
          </Link>
          <span>/</span>
          <span className="text-on-surface">#{order.orderCode}</span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {canUpdateOrder && orderAction && (
            <button
              type="button"
              onClick={() =>
                transition.mutate({ orderId: order.id, action: orderAction })
              }
              disabled={transition.isPending}
              className="inline-flex h-9 items-center gap-2 rounded-lg bg-primary px-3.5 font-label-sm text-on-primary disabled:opacity-50"
            >
              <ActionIcon aria-hidden="true" className="h-3.5 w-3.5" />
              {transition.isPending
                ? msg('Updating…')
                : isConfirmation
                  ? msg('Confirm order')
                  : msg('Start packing')}
            </button>
          )}
          {canUpdateOrder && orderAction && (
            <button
              type="button"
              onClick={() => {
                transition.reset();
                setIsCancelling(true);
              }}
              disabled={transition.isPending}
              className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-lg border border-rose-300 bg-surface-container-lowest px-3.5 font-label-sm text-rose-700 transition hover:bg-rose-50 disabled:opacity-50"
            >
              <X aria-hidden="true" className="h-3.5 w-3.5" />
              {msg('Cancel order')}
            </button>
          )}
          <button
            type="button"
            onClick={() => refetch()}
            disabled={isRefetching}
            className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-lg border border-[#e5e7eb] bg-surface-container px-3.5 font-label-sm uppercase text-on-surface transition hover:bg-surface-container-high disabled:opacity-50"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${isRefetching ? 'animate-spin' : ''}`}
            />
            {msg('Refresh')}
          </button>
        </div>
      </div>

      {isCancelling && (
        <AdminCancelOrderDialog
          order={order}
          isPending={transition.isPending}
          serverError={
            transition.isError ? localizeApiError(transition.error) : null
          }
          onClose={() => setIsCancelling(false)}
          onConfirm={(reason) =>
            transition.mutate(
              { orderId: order.id, action: 'cancel', reason },
              { onSuccess: () => setIsCancelling(false) },
            )
          }
        />
      )}
      {!isCancelling &&
        transition.isError &&
        transition.variables.action !== 'complete-refund' &&
        transition.variables.orderId === order.id && (
          <p role="alert" className="text-error">
            {localizeApiError(transition.error)}
          </p>
        )}
      {shouldShowOrderTransitionBanner({
        isSuccess: transition.isSuccess,
        mutatedOrderId: transition.variables?.orderId,
        mutatedAction: transition.variables?.action,
        currentOrderId: order.id,
        currentStatusCode: order.status.code,
      }) &&
        transition.variables && (
          <p role="status" className="text-emerald-700">
            {ACTION_DONE[transition.variables.action]}
          </p>
        )}

      {/* Header Summary Card */}
      <div className="rounded-lg border border-[#e5e7eb] bg-surface-container-lowest p-6 shadow-sm">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="font-headline-md tracking-tight text-on-surface">
                {msg('Order #')}
                {order.orderCode}
              </h1>
              <button
                type="button"
                onClick={() => handleCopyCode(order.orderCode)}
                className="inline-flex cursor-pointer items-center gap-1 rounded border border-[#e5e7eb] bg-surface-container px-2 py-0.5 font-label-sm uppercase text-secondary hover:text-on-surface"
              >
                {copiedCode ? (
                  <Check className="h-3 w-3 text-emerald-700" />
                ) : (
                  <Copy className="h-3 w-3" />
                )}
                {copiedCode ? msg('Copied') : msg('Copy')}
              </button>
              <OrderStatusBadge status={order.status} />
              <PaymentStatusBadge paymentStatus={order.paymentStatus} />
              <span className="rounded border border-[#e5e7eb] bg-surface-container-low px-2 py-0.5 font-label-sm uppercase text-secondary">
                {order.customerId ? msg('Member account') : msg('Guest')}
              </span>
            </div>

            <div className="mt-2.5 flex flex-wrap items-center gap-x-5 gap-y-1.5 font-body-sm text-secondary">
              <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                <Clock className="h-3.5 w-3.5" />
                {msg('Placed:')} {formatAdminDateTime(order.placedAt)}
              </span>
              <span className="whitespace-nowrap">
                {msg('Updated:')} {formatAdminDateTime(order.updatedAt)}
              </span>
              <span className="font-mono text-[11px] break-all">
                {msg('ID:')} {order.id}
              </span>
            </div>
          </div>

          <div className="shrink-0 text-left md:text-right">
            <p className="font-label-sm uppercase text-secondary">
              {msg('Total due')}
            </p>
            <p className="mt-0.5 font-headline-md text-on-surface">
              {formatAdminVND(order.pricing.grandTotal)}
            </p>
          </div>
        </div>

        <PaymentSyncShortcut order={order} />
        {order.cancelledAt && (
          <div className="mt-4 rounded-md border border-rose-200 bg-rose-50 p-3.5 text-xs text-rose-900">
            <p className="font-semibold">
              {msg('Order cancelled at')}{' '}
              {formatAdminDateTime(order.cancelledAt)}
            </p>
            <p className="mt-1">
              {msg('Reason:')} {order.cancelReason || msg('No notes')}
            </p>
          </div>
        )}
      </div>

      {/* Main 2-Column Content */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left Column: Items + Order Status History */}
        <div className="space-y-6 lg:col-span-8">
          {/* 1. Order Items */}
          <section className="overflow-hidden rounded-lg border border-[#e5e7eb] bg-surface-container-lowest shadow-sm">
            <div className="flex items-center justify-between border-b border-[#e5e7eb] bg-surface-container-low px-5 py-3.5">
              <div className="flex items-center gap-2">
                <Package className="h-4 w-4 text-on-surface" />
                <h2 className="font-label-md font-semibold uppercase text-on-surface">
                  {msg('Product details (')}
                  {order.items.length})
                </h2>
              </div>
            </div>

            <div className="divide-y divide-[#e5e7eb]">
              {order.items.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex items-start gap-3.5">
                    <ProductImage
                      src={item.imageUrl}
                      alt={item.productName}
                      className="h-16 w-14 shrink-0 rounded border border-[#e5e7eb] bg-surface-container object-cover"
                    />
                    <div>
                      <p className="font-body-md font-semibold text-on-surface">
                        {item.productName}
                      </p>
                      <p className="mt-0.5 font-mono text-[11px] text-secondary">
                        SKU: {item.sku}
                        {item.attributesSummary
                          ? ` • ${variantLabel(item.attributesSummary)}`
                          : ''}
                      </p>
                      <p className="mt-1 font-body-sm text-secondary">
                        {msg('Unit price:')} {formatAdminVND(item.unitPrice)}{' '}
                        {msg('× Qty:')}{' '}
                        <span className="font-semibold text-on-surface">
                          {item.quantity}
                        </span>
                      </p>
                    </div>
                  </div>

                  <div className="text-left sm:text-right">
                    <p className="font-label-sm uppercase text-secondary">
                      {msg('Line total')}
                    </p>
                    <p className="font-mono font-semibold text-on-surface">
                      {formatAdminVND(item.lineTotal)}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            {/* Pricing Breakdown */}
            <div className="space-y-2 border-t border-[#e5e7eb] bg-surface-container-low/70 p-5 font-body-sm">
              <div className="flex justify-between text-secondary">
                <span>{msg('Subtotal')}</span>
                <span className="font-mono text-on-surface">
                  {formatAdminVND(order.pricing.subtotal)}
                </span>
              </div>
              <div className="flex justify-between text-secondary">
                <span>
                  {msg('Discount')}
                  {order.pricing.couponCode
                    ? msg(' (Code: {0})', order.pricing.couponCode)
                    : ''}
                </span>
                <span className="font-mono text-on-surface">
                  -{formatAdminVND(order.pricing.discountTotal)}
                </span>
              </div>
              <div className="flex justify-between text-secondary">
                <span>{msg('Shipping')}</span>
                <span className="font-mono text-on-surface">
                  {formatAdminVND(order.pricing.shippingFee)}
                </span>
              </div>
              <div className="flex justify-between border-t border-[#e5e7eb] pt-2.5 text-sm font-semibold text-on-surface">
                <span>{msg('Total')}</span>
                <span className="font-mono">
                  {formatAdminVND(order.pricing.grandTotal)}
                </span>
              </div>
            </div>
          </section>

          {/* 2. Shipment Dispatch & Manual Tracking Updates (US-36 / US-37) */}
          <AdminOrderShipmentSection key={order.id} order={order} />

          {/* 3. Order Status History Timeline */}
          <section className="rounded-lg border border-[#e5e7eb] bg-surface-container-lowest shadow-sm">
            <div className="flex items-center justify-between border-b border-[#e5e7eb] bg-surface-container-low px-5 py-3.5">
              <div className="flex items-center gap-2">
                <History className="h-4 w-4 text-on-surface" />
                <h2 className="font-label-md font-semibold uppercase text-on-surface">
                  {msg('Order history (')}
                  {order.statusHistory.length})
                </h2>
              </div>
            </div>

            <div className="p-5">
              {order.statusHistory.length === 0 ? (
                <p className="font-body-sm text-secondary">
                  {msg('No status changes yet.')}
                </p>
              ) : (
                <ol className="relative space-y-5 border-l-2 border-[#e5e7eb] pl-5">
                  {order.statusHistory.map((entry, idx) => {
                    const isLatest = idx === order.statusHistory.length - 1;
                    return (
                      <li key={entry.id} className="relative">
                        <span
                          className={`absolute top-1 -left-[27px] h-3 w-3 rounded-full border-2 border-white ${
                            isLatest ? 'bg-primary' : 'bg-outline-variant'
                          }`}
                        />

                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-2">
                            {entry.fromStatus ? (
                              <>
                                <span className="rounded bg-surface-container px-2 py-0.5 font-label-sm uppercase text-secondary">
                                  {statusLabel(entry.fromStatus)}
                                </span>
                                <span className="font-label-sm text-secondary">
                                  →
                                </span>
                              </>
                            ) : (
                              <span className="rounded bg-surface-container px-2 py-0.5 font-label-sm uppercase text-secondary">
                                {msg('Created')}
                              </span>
                            )}
                            <OrderStatusBadge status={entry.toStatus} />
                          </div>

                          <span className="font-mono text-[11px] text-secondary">
                            {formatAdminDateTime(entry.createdAt)}
                          </span>
                        </div>

                        {entry.note && (
                          <p className="mt-1.5 font-body-sm text-on-surface">
                            {entry.note}
                          </p>
                        )}

                        <p
                          className={`mt-1 text-[11px] text-secondary ${
                            entry.changedByStaffName
                              ? 'font-body-sm'
                              : 'font-mono'
                          }`}
                        >
                          {msg('By:')}{' '}
                          {entry.changedByStaffName
                            ? entry.changedByStaffName
                            : entry.changedByStaffId
                              ? msg('Staff ({0})', entry.changedByStaffId)
                              : msg('System / Customer')}
                        </p>
                      </li>
                    );
                  })}
                </ol>
              )}
            </div>
          </section>
        </div>

        {/* Right Column: Customer & Shipping + Payment Ledger */}
        <div className="space-y-6 lg:col-span-4">
          {/* 3. Customer & Delivery Card */}
          <section className="rounded-lg border border-[#e5e7eb] bg-surface-container-lowest shadow-sm">
            <div className="flex items-center gap-2 border-b border-[#e5e7eb] bg-surface-container-low px-5 py-3.5">
              <User className="h-4 w-4 text-on-surface" />
              <h2 className="font-label-md font-semibold uppercase text-on-surface">
                {msg('Customer & shipping')}
              </h2>
            </div>

            <div className="space-y-4 p-5 font-body-sm">
              <div>
                <p className="font-label-sm uppercase text-secondary">
                  {msg('Recipient')}
                </p>
                <p className="mt-1 font-semibold text-on-surface">
                  {order.recipient.name}
                </p>
                <p className="font-mono text-secondary">
                  {order.recipient.phone}
                </p>
              </div>

              <div className="border-t border-[#e5e7eb] pt-3">
                <p className="inline-flex items-center gap-1 font-label-sm uppercase text-secondary">
                  <MapPin className="h-3 w-3" />
                  {msg('Shipping address')}
                </p>
                <p className="mt-1 text-on-surface">
                  {order.recipient.address}
                </p>
              </div>

              {(order.customerId || order.guestEmail || order.guestPhone) && (
                <div className="border-t border-[#e5e7eb] pt-3">
                  <p className="font-label-sm uppercase text-secondary">
                    {msg('Customer account')}
                  </p>
                  {order.customerId && (
                    <p className="mt-1 font-mono text-[11px] break-all text-on-surface">
                      {msg('Customer UUID:')} {order.customerId}
                    </p>
                  )}
                  {order.guestEmail && (
                    <p className="mt-1 text-on-surface">
                      {msg('Guest email:')} {order.guestEmail}
                    </p>
                  )}
                  {order.guestPhone && (
                    <p className="mt-0.5 font-mono text-secondary">
                      {msg('Guest phone:')} {order.guestPhone}
                    </p>
                  )}
                </div>
              )}

              {order.recipient.note && (
                <div className="border-t border-[#e5e7eb] pt-3">
                  <p className="font-label-sm uppercase text-secondary">
                    {msg('Customer notes')}
                  </p>
                  <p className="mt-1 whitespace-pre-line text-on-surface">
                    {order.recipient.note}
                  </p>
                </div>
              )}
            </div>
          </section>

          {/* 4. Payments Ledger */}
          <section className="rounded-lg border border-[#e5e7eb] bg-surface-container-lowest shadow-sm">
            <div className="flex items-center gap-2 border-b border-[#e5e7eb] bg-surface-container-low px-5 py-3.5">
              <CreditCard className="h-4 w-4 text-on-surface" />
              <h2 className="font-label-md font-semibold uppercase text-on-surface">
                {msg('Payment details (')}
                {order.payments.length})
              </h2>
            </div>

            <div className="space-y-4 p-5 font-body-sm">
              <div className="flex items-center justify-between rounded border border-[#e5e7eb] bg-surface-container-low p-3">
                <span className="font-label-sm uppercase text-secondary">
                  {msg('Payment status')}
                </span>
                <PaymentStatusBadge paymentStatus={order.paymentStatus} />
              </div>

              <PaymentSync key={order.id} order={order} />
              {order.payments.length === 0 ? (
                <p className="text-secondary">
                  {msg('No transaction details (default')}{' '}
                  {statusLabel(order.paymentStatus)}).
                </p>
              ) : (
                <div className="space-y-3">
                  {order.payments.map((payment) => (
                    <div
                      key={payment.id}
                      className="space-y-2 rounded-md border border-[#e5e7eb] p-3.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-on-surface">
                          {paymentMethodLabel(
                            payment.methodCode,
                            payment.methodName,
                          )}
                        </span>
                        <PaymentStatusBadge
                          paymentStatus={{
                            id: 0,
                            code: payment.statusCode,
                            name: payment.statusName,
                          }}
                        />
                      </div>

                      <div className="flex justify-between">
                        <span className="text-secondary">{msg('Amount')}</span>
                        <span className="font-mono font-semibold text-on-surface">
                          {formatAdminVND(payment.amount)}
                        </span>
                      </div>

                      {payment.provider && (
                        <div className="flex justify-between">
                          <span className="text-secondary">
                            {msg('Gateway / Channel')}
                          </span>
                          <span className="font-mono text-on-surface">
                            {payment.provider === 'SEPAY_SANDBOX'
                              ? msg('SePay Sandbox')
                              : payment.provider}
                          </span>
                        </div>
                      )}

                      {payment.providerTxnId && (
                        <div className="flex flex-col gap-1">
                          <span className="text-secondary">
                            {msg('Transaction code')}
                          </span>
                          <span className="font-mono text-xs break-all select-all text-on-surface">
                            {payment.providerTxnId}
                          </span>
                        </div>
                      )}

                      {payment.paidAt && (
                        <div className="flex justify-between">
                          <span className="text-secondary">
                            {msg('Paid at')}
                          </span>
                          <span className="font-mono text-[11px] text-on-surface">
                            {formatAdminDateTime(payment.paidAt)}
                          </span>
                        </div>
                      )}

                      {!payment.paidAt && payment.expiresAt && (
                        <div className="flex justify-between">
                          <span className="text-secondary">
                            {msg('Hold expires')}
                          </span>
                          <span className="font-mono text-[11px] text-secondary">
                            {formatAdminDateTime(payment.expiresAt)}
                          </span>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {/* Refunds Section (if any) */}
              {order.refunds.length > 0 && (
                <div className="border-t border-[#e5e7eb] pt-4">
                  <div className="mb-2.5 flex items-center gap-1.5 font-label-sm uppercase text-on-surface">
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>
                      {msg('Refunds (')}
                      {order.refunds.length})
                    </span>
                  </div>
                  <div className="space-y-2.5">
                    {order.refunds.map((refund) => (
                      <div
                        key={refund.id}
                        className="space-y-1 rounded border border-[#e5e7eb] bg-surface-container-low p-3 text-xs"
                      >
                        <div className="flex justify-between">
                          <span className="font-semibold text-on-surface">
                            {formatAdminVND(refund.amount)}
                          </span>
                          <span className="font-label-sm uppercase text-secondary">
                            {ORDER_REFUND_STATUS_LABELS[
                              refund.status.toUpperCase()
                            ]?.() ?? refund.status}
                          </span>
                        </div>
                        {refund.reason && (
                          <p className="text-secondary">
                            {msg('Reason:')} {refund.reason}
                          </p>
                        )}
                        {refund.transactionRef && (
                          <p className="font-mono text-[11px] text-secondary">
                            {msg('Reference:')} {refund.transactionRef}
                          </p>
                        )}
                        {refund.processedAt && (
                          <p className="font-mono text-[11px] text-secondary">
                            {msg('Processed at:')}{' '}
                            {formatAdminDateTime(refund.processedAt)}
                          </p>
                        )}
                        {canUpdateOrder &&
                          order.status.code === 'CANCELLED' &&
                          refund.status === 'PENDING' && (
                            <AdminRefundForm
                              amount={refund.amount}
                              isPending={transition.isPending}
                              onConfirm={(transactionRef) =>
                                transition.mutate({
                                  orderId: order.id,
                                  action: 'complete-refund',
                                  transactionRef,
                                })
                              }
                            />
                          )}
                      </div>
                    ))}
                  </div>
                  {/* Outside the form: a 409 reloads the order and removes the form. */}
                  {transition.isError &&
                    transition.variables.action === 'complete-refund' &&
                    transition.variables.orderId === order.id && (
                      <p role="alert" className="mt-2.5 text-xs text-error">
                        {localizeApiError(transition.error)}
                      </p>
                    )}
                </div>
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
