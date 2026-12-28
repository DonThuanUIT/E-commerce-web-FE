import { msg } from '../../../shared/i18n/language.ts';
import { localizeApiError } from '../../../shared/api/localizeApiError.ts';
import React from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  Calendar,
  ExternalLink,
  Mail,
  MapPin,
  Package,
  Phone,
  RefreshCw,
  RotateCcw,
  ShoppingBag,
  User,
} from 'lucide-react';
import { ApiRequestError } from '../../../shared/api/apiRequestError';
import {
  OrderStatusBadge,
  PaymentStatusBadge,
} from '../../adminOrder/components/adminOrderBadges';
import { useStaffAuthStore } from '../../staffAuth/stores/useStaffAuthStore';
import { useAdminCustomerDetail } from '../hooks/useAdminCustomers';
import type {
  AdminCustomerAddress,
  AdminCustomerOrderSummary,
  AdminCustomerProfile,
  AdminCustomerReturnSummary,
} from '../types/adminCustomerType';
import {
  formatCustomerDate,
  formatCustomerDateTime,
  formatCustomerVND,
  getCustomerGenderLabel,
  getCustomerInitials,
  getReturnReasonLabel,
} from '../utils/adminCustomerFormatters';
import {
  CustomerStatusBadge,
  EmailVerifiedBadge,
  ReturnStatusBadge,
  ReturnTypeBadge,
} from './adminCustomerBadges';

const ProfileInfoCard: React.FC<{ customer: AdminCustomerProfile }> = ({
  customer,
}) => (
  <div className="rounded-lg border border-[#e5e7eb] bg-surface-container-lowest p-5 shadow-sm">
    <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#e5e7eb] pb-4">
      <div className="flex items-center gap-3">
        {customer.avatarUrl ? (
          <img
            src={customer.avatarUrl}
            alt={customer.fullName}
            className="h-12 w-12 rounded-full border border-[#e5e7eb] object-cover"
          />
        ) : (
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#111827] font-mono text-sm font-bold text-white">
            {getCustomerInitials(customer.fullName)}
          </div>
        )}
        <div>
          <h2 className="font-headline-sm text-on-surface uppercase">
            {customer.fullName}
          </h2>
          <p className="mt-0.5 font-mono text-xs text-secondary">
            {customer.id}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <CustomerStatusBadge status={customer.status} />
        <EmailVerifiedBadge verified={Boolean(customer.emailVerifiedAt)} />
      </div>
    </div>

    <div className="mt-4 grid gap-4 sm:grid-cols-2">
      <div className="flex items-start gap-2.5">
        <Mail className="mt-0.5 h-4 w-4 shrink-0 text-secondary" />
        <div className="min-w-0">
          <p className="font-label-sm text-secondary uppercase">Email</p>
          <p className="truncate font-mono text-xs text-on-surface">
            {customer.email}
          </p>
        </div>
      </div>

      <div className="flex items-start gap-2.5">
        <Phone className="mt-0.5 h-4 w-4 shrink-0 text-secondary" />
        <div>
          <p className="font-label-sm text-secondary uppercase">
            {msg('Phone number')}
          </p>
          <p className="font-mono text-xs text-on-surface">
            {customer.phone || msg('Not provided')}
          </p>
        </div>
      </div>

      <div className="flex items-start gap-2.5">
        <User className="mt-0.5 h-4 w-4 shrink-0 text-secondary" />
        <div>
          <p className="font-label-sm text-secondary uppercase">
            {msg('Gender / Date of birth')}
          </p>
          <p className="font-body-sm text-xs text-on-surface">
            {getCustomerGenderLabel(customer.gender)} •{' '}
            {customer.dateOfBirth
              ? formatCustomerDate(customer.dateOfBirth)
              : msg('Not provided')}
          </p>
        </div>
      </div>

      <div className="flex items-start gap-2.5">
        <Calendar className="mt-0.5 h-4 w-4 shrink-0 text-secondary" />
        <div>
          <p className="font-label-sm text-secondary uppercase">
            {msg('Registration date')}
          </p>
          <p className="font-mono text-xs text-on-surface">
            {formatCustomerDateTime(customer.createdAt)}
          </p>
        </div>
      </div>
    </div>
  </div>
);

const AddressesCard: React.FC<{ addresses: AdminCustomerAddress[] }> = ({
  addresses,
}) => (
  <div className="rounded-lg border border-[#e5e7eb] bg-surface-container-lowest p-5 shadow-sm">
    <div className="flex items-center justify-between border-b border-[#e5e7eb] pb-3">
      <div className="flex items-center gap-2">
        <MapPin className="h-4 w-4 text-secondary" />
        <h3 className="font-label-md text-on-surface uppercase">
          {msg('Address book (')}
          {addresses.length})
        </h3>
      </div>
    </div>

    {addresses.length === 0 ? (
      <p className="mt-4 font-body-sm text-secondary">
        {msg('No saved addresses.')}
      </p>
    ) : (
      <div className="mt-4 space-y-3">
        {addresses.map((addr) => (
          <div
            key={addr.id}
            className="rounded-md border border-[#e5e7eb] bg-surface-container-low p-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-semibold text-on-surface">
                {addr.recipientName} •{' '}
                <span className="font-mono font-normal text-secondary">
                  {addr.phone}
                </span>
              </p>
              {addr.isDefault && (
                <span className="rounded border border-emerald-200 bg-emerald-50 px-1.5 py-0.5 font-label-sm text-[10px] text-emerald-700 uppercase">
                  {msg('Default')}
                </span>
              )}
            </div>
            <p className="mt-1 text-xs text-secondary">
              {addr.addressLine}, {addr.ward}, {addr.district}, {addr.province}
            </p>
          </div>
        ))}
      </div>
    )}
  </div>
);

const OrdersSection: React.FC<{
  orders: AdminCustomerOrderSummary[];
  canViewOrderDetail: boolean;
}> = ({ orders, canViewOrderDetail }) => (
  <div className="overflow-hidden rounded-lg border border-[#e5e7eb] bg-surface-container-lowest shadow-sm">
    <div className="flex items-center justify-between border-b border-[#e5e7eb] bg-surface-container-low px-5 py-3.5">
      <div className="flex items-center gap-2">
        <ShoppingBag className="h-4 w-4 text-secondary" />
        <h3 className="font-label-md text-on-surface uppercase">
          {msg('Order history (')}
          {orders.length})
        </h3>
      </div>
    </div>

    {orders.length === 0 ? (
      <div className="px-5 py-10 text-center">
        <Package className="mx-auto h-7 w-7 text-secondary opacity-60" />
        <p className="mt-2 font-body-sm text-secondary">
          {msg('No orders yet.')}
        </p>
      </div>
    ) : (
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="border-b border-[#e5e7eb] bg-surface-container-low/60 font-label-sm text-secondary uppercase">
              <th className="px-4 py-2.5 whitespace-nowrap">
                {msg('Order code')}
              </th>
              <th className="px-3 py-2.5 whitespace-nowrap">
                {msg('Order date')}
              </th>
              <th className="px-3 py-2.5">{msg('Product')}</th>
              <th className="px-3 py-2.5 whitespace-nowrap">
                {msg('Payment')}
              </th>
              <th className="px-3 py-2.5 whitespace-nowrap">{msg('Status')}</th>
              <th className="px-3 py-2.5 text-right whitespace-nowrap">
                {msg('Total')}
              </th>
              {canViewOrderDetail && (
                <th className="px-4 py-2.5 text-right whitespace-nowrap">
                  {msg('Details')}
                </th>
              )}
            </tr>
          </thead>
          <tbody className="divide-y divide-[#e5e7eb] font-body-sm">
            {orders.map((order) => (
              <tr
                key={order.id}
                className="transition-colors hover:bg-surface-container-low/60"
              >
                <td className="px-4 py-3 align-middle font-mono text-xs font-semibold whitespace-nowrap text-on-surface">
                  #{order.orderCode}
                </td>
                <td className="px-3 py-3 align-middle font-mono text-xs whitespace-nowrap text-secondary">
                  {formatCustomerDateTime(order.placedAt)}
                </td>
                <td className="max-w-[220px] px-3 py-3 align-middle">
                  <p className="truncate text-xs font-medium text-on-surface">
                    {order.firstItem?.productName ||
                      msg('{0} items', order.totalItems)}
                  </p>
                  <p className="text-[11px] text-secondary">
                    {order.totalItems} {msg('products')}
                    {order.firstItem?.sku ? ` • ${order.firstItem.sku}` : ''}
                  </p>
                </td>
                <td className="px-3 py-3 align-middle whitespace-nowrap">
                  <PaymentStatusBadge paymentStatus={order.paymentStatus} />
                </td>
                <td className="px-3 py-3 align-middle whitespace-nowrap">
                  <OrderStatusBadge status={order.status} />
                </td>
                <td className="px-3 py-3 text-right align-middle font-mono text-xs font-semibold whitespace-nowrap text-on-surface tabular-nums">
                  {formatCustomerVND(order.grandTotal)}
                </td>
                {canViewOrderDetail && (
                  <td className="px-4 py-3 text-right align-middle whitespace-nowrap">
                    <Link
                      to={`/admin/orders/${order.id}`}
                      className="inline-flex items-center gap-1 font-label-sm text-on-surface uppercase hover:underline"
                    >
                      {msg('View order')}
                      <ExternalLink className="h-3 w-3" />
                    </Link>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    )}
  </div>
);

const ReturnsSection: React.FC<{
  returnRequests: AdminCustomerReturnSummary[];
  canViewOrderDetail: boolean;
}> = ({ returnRequests, canViewOrderDetail }) => (
  <div className="overflow-hidden rounded-lg border border-[#e5e7eb] bg-surface-container-lowest shadow-sm">
    <div className="flex items-center justify-between border-b border-[#e5e7eb] bg-surface-container-low px-5 py-3.5">
      <div className="flex items-center gap-2">
        <RotateCcw className="h-4 w-4 text-secondary" />
        <h3 className="font-label-md text-on-surface uppercase">
          {msg('Return requests (')}
          {returnRequests.length})
        </h3>
      </div>
    </div>

    {returnRequests.length === 0 ? (
      <div className="px-5 py-10 text-center">
        <RotateCcw className="mx-auto h-7 w-7 text-secondary opacity-60" />
        <p className="mt-2 font-body-sm text-secondary">
          {msg('No return requests yet.')}
        </p>
      </div>
    ) : (
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="border-b border-[#e5e7eb] bg-surface-container-low/60 font-label-sm text-secondary uppercase">
              <th className="px-4 py-2.5 whitespace-nowrap">
                {msg('Related order')}
              </th>
              <th className="px-3 py-2.5 whitespace-nowrap">{msg('Type')}</th>
              <th className="px-3 py-2.5">{msg('Reason')}</th>
              <th className="px-3 py-2.5 whitespace-nowrap">{msg('Status')}</th>
              <th className="px-3 py-2.5 text-center whitespace-nowrap">
                {msg('Qty')}
              </th>
              <th className="px-3 py-2.5 text-right whitespace-nowrap">
                {msg('Refund / Surcharge')}
              </th>
              <th className="px-4 py-2.5 text-right whitespace-nowrap">
                {msg('Created')}
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#e5e7eb] font-body-sm">
            {returnRequests.map((req) => (
              <tr
                key={req.id}
                className="transition-colors hover:bg-surface-container-low/60"
              >
                <td className="px-4 py-3 align-middle font-mono text-xs font-semibold whitespace-nowrap text-on-surface">
                  {canViewOrderDetail ? (
                    <Link
                      to={`/admin/orders/${req.orderId}`}
                      className="inline-flex items-center gap-1 hover:underline"
                    >
                      #{req.orderCode}
                      <ExternalLink className="h-3 w-3 text-secondary" />
                    </Link>
                  ) : (
                    <>#{req.orderCode}</>
                  )}
                </td>
                <td className="px-3 py-3 align-middle whitespace-nowrap">
                  <ReturnTypeBadge type={req.type} />
                </td>
                <td className="px-3 py-3 align-middle text-xs text-on-surface">
                  {getReturnReasonLabel(req.reasonCategory)}
                </td>
                <td className="px-3 py-3 align-middle whitespace-nowrap">
                  <ReturnStatusBadge status={req.status} />
                </td>
                <td className="px-3 py-3 text-center align-middle font-mono text-xs text-on-surface tabular-nums">
                  {req.totalItems}
                </td>
                <td className="px-3 py-3 text-right align-middle font-mono text-xs whitespace-nowrap tabular-nums">
                  {req.refundAmount > 0 ? (
                    <span className="font-semibold text-emerald-700">
                      {msg('Refund')} {formatCustomerVND(req.refundAmount)}
                    </span>
                  ) : req.surchargeAmount > 0 ? (
                    <span className="font-semibold text-amber-800">
                      {msg('Surcharge')}{' '}
                      {formatCustomerVND(req.surchargeAmount)}
                    </span>
                  ) : (
                    <span className="text-secondary">0 ₫</span>
                  )}
                </td>
                <td className="px-4 py-3 text-right align-middle font-mono text-xs whitespace-nowrap text-secondary">
                  {formatCustomerDateTime(req.createdAt)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    )}
  </div>
);

/**
 * Administrative 360 Customer Dossier View (US-38).
 * Displays `customers`, `customer_addresses`, `orders`, and `return_requests`.
 */
export const AdminCustomerDetailView: React.FC = () => {
  const { customerId } = useParams<{ customerId: string }>();
  const hasAnyPermission = useStaffAuthStore((state) => state.hasAnyPermission);
  const canViewOrderDetail = hasAnyPermission(['order:read', 'order:write']);

  const {
    data: dossier,
    isLoading,
    isError,
    error,
    refetch,
    isRefetching,
  } = useAdminCustomerDetail(customerId);

  if (isLoading) {
    return (
      <div className="mx-auto max-w-7xl space-y-6 p-4 sm:p-8">
        <div className="h-24 animate-pulse rounded-lg bg-surface-container" />
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="h-64 animate-pulse rounded-lg bg-surface-container lg:col-span-7" />
          <div className="h-64 animate-pulse rounded-lg bg-surface-container lg:col-span-5" />
        </div>
        <div className="h-56 animate-pulse rounded-lg bg-surface-container" />
      </div>
    );
  }

  if (isError || !dossier) {
    const errorStatus = error instanceof ApiRequestError ? error.status : 0;
    const errorHeading =
      errorStatus === 403
        ? msg('You cannot view this customer')
        : errorStatus === 404
          ? msg('Customer not found')
          : msg('Could not load customer');

    return (
      <div className="mx-auto max-w-3xl p-4 sm:p-8">
        <Link
          to="/admin/customers"
          className="inline-flex items-center gap-1.5 font-label-sm text-secondary uppercase hover:text-on-surface"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          {msg('Back to customers')}
        </Link>

        <div className="mt-6 rounded-lg border border-error/40 bg-surface-container-lowest p-8 text-center shadow-sm">
          <AlertCircle className="mx-auto h-9 w-9 text-error" />
          <h2 className="mt-3 font-headline-sm text-on-surface uppercase">
            {errorHeading}
          </h2>
          <p className="mt-1 font-body-sm text-secondary">
            {localizeApiError(
              error,
              msg('Customer not found or access denied.'),
            )}
          </p>
          <button
            type="button"
            onClick={() => refetch()}
            className="mt-4 inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[#e5e7eb] bg-surface-container px-4 py-2 font-label-md text-on-surface uppercase hover:bg-surface-container-high"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            {msg('Retry')}
          </button>
        </div>
      </div>
    );
  }

  const { customer, addresses, summary, orders, returnRequests } = dossier;

  return (
    <div className="mx-auto max-w-7xl space-y-6 p-4 sm:p-8">
      {/* Top Breadcrumb & Refresh */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/admin/customers"
          className="inline-flex items-center gap-1.5 font-label-sm text-secondary uppercase transition hover:text-on-surface"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          {msg('Customer list')}
        </Link>

        <button
          type="button"
          onClick={() => refetch()}
          disabled={isRefetching}
          className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[#e5e7eb] bg-surface-container-lowest px-3 py-1.5 font-label-sm text-on-surface uppercase shadow-xs transition hover:bg-surface-container disabled:opacity-60"
        >
          <RefreshCw
            className={`h-3.5 w-3.5 ${isRefetching ? 'animate-spin' : ''}`}
          />
          {msg('Refresh')}
        </button>
      </div>

      {/* Purchase Summary KPI Row */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-lg border border-[#e5e7eb] bg-surface-container-lowest p-4 shadow-sm">
          <p className="font-label-sm text-secondary uppercase">
            {msg('Total orders')}
          </p>
          <p className="mt-2 font-mono text-2xl font-bold text-on-surface tabular-nums">
            {summary.totalOrders}
          </p>
          <p className="mt-1 text-xs text-secondary">
            {summary.completedOrders} {msg('completed •')}{' '}
            {summary.cancelledOrders} {msg('cancelled')}
          </p>
        </div>

        <div className="rounded-lg border border-[#111827] bg-[#111827] p-4 text-white shadow-sm">
          <p className="font-label-sm text-zinc-300 uppercase">
            {msg('Lifetime value')}
          </p>
          <p className="mt-2 font-mono text-2xl font-bold tabular-nums">
            {formatCustomerVND(summary.lifetimeValue)}
          </p>
          <p className="mt-1 text-xs text-zinc-400">
            {msg('Excludes cancelled and returned orders')}
          </p>
        </div>

        <div className="rounded-lg border border-[#e5e7eb] bg-surface-container-lowest p-4 shadow-sm">
          <p className="font-label-sm text-secondary uppercase">
            {msg('Return requests')}
          </p>
          <p className="mt-2 font-mono text-2xl font-bold text-on-surface tabular-nums">
            {summary.totalReturnRequests}
          </p>
          <p className="mt-1 text-xs text-secondary">
            {msg('Total return requests')}
          </p>
        </div>
      </div>

      {/* Customer Profile + Delivery Addresses */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <ProfileInfoCard customer={customer} />
        </div>
        <div className="lg:col-span-5">
          <AddressesCard addresses={addresses} />
        </div>
      </div>

      {/* Related Orders */}
      <OrdersSection orders={orders} canViewOrderDetail={canViewOrderDetail} />

      {/* Related Return Requests */}
      <ReturnsSection
        returnRequests={returnRequests}
        canViewOrderDetail={canViewOrderDetail}
      />
    </div>
  );
};
