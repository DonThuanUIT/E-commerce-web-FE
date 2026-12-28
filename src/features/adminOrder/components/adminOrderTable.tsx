import { msg } from '../../../shared/i18n/language.ts';
import { localizeApiError } from '../../../shared/api/localizeApiError.ts';
import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Eye,
  PackageSearch,
  RefreshCw,
} from 'lucide-react';
import type {
  AdminOrderPageResponse,
  AdminOrderSummary,
} from '../types/adminOrderType';
import {
  formatAdminDateShort,
  formatAdminTimeShort,
  formatAdminVND,
} from '../utils/adminOrderFormatters';
import { OrderStatusBadge, PaymentStatusBadge } from './adminOrderBadges';

interface AdminOrderTableProps {
  data: AdminOrderPageResponse | undefined;
  isLoading: boolean;
  isError: boolean;
  error: Error | null;
  hasActiveFilters: boolean;
  onRetry: () => void;
  onResetFilters: () => void;
  onPageChange: (page: number) => void;
}

export const AdminOrderTable: React.FC<AdminOrderTableProps> = ({
  data,
  isLoading,
  isError,
  error,
  hasActiveFilters,
  onRetry,
  onResetFilters,
  onPageChange,
}) => {
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  const handleCopyCode = (code: string) => {
    navigator.clipboard?.writeText(code);
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 1500);
  };

  if (isLoading) {
    return (
      <div className="rounded-lg border border-[#e5e7eb] bg-surface-container-lowest p-6 shadow-sm space-y-3">
        {Array.from({ length: 6 }).map((_, idx) => (
          <div
            key={idx}
            className="h-12 animate-pulse rounded bg-surface-container"
          />
        ))}
      </div>
    );
  }

  if (isError) {
    return (
      <div className="rounded-lg border border-error/40 bg-surface-container-lowest p-8 text-center shadow-sm">
        <AlertCircle className="mx-auto h-8 w-8 text-error" />
        <p className="mt-3 font-headline-sm text-on-surface uppercase">
          {msg('Could not load orders')}
        </p>
        <p className="mt-1 font-body-sm text-secondary">
          {localizeApiError(error, msg('Server connection failed.'))}
        </p>
        <button
          type="button"
          onClick={onRetry}
          className="mt-4 inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[#e5e7eb] bg-surface-container px-4 py-2 font-label-md uppercase text-on-surface hover:bg-surface-container-high"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          {msg('Retry')}
        </button>
      </div>
    );
  }

  const items = data?.items || [];
  if (items.length === 0) {
    return (
      <div className="rounded-lg border border-[#e5e7eb] bg-surface-container-lowest px-6 py-16 text-center shadow-sm">
        <PackageSearch className="mx-auto h-10 w-10 text-secondary opacity-70" />
        <p className="mt-4 font-headline-sm text-on-surface uppercase">
          {msg('No orders found')}
        </p>
        <p className="mt-1 font-body-sm text-secondary">
          {hasActiveFilters
            ? msg('No matching orders.')
            : msg('No orders yet.')}
        </p>
        {hasActiveFilters && (
          <button
            type="button"
            onClick={onResetFilters}
            className="mt-5 inline-flex cursor-pointer items-center rounded-lg bg-primary px-4 py-2 font-label-md uppercase text-on-primary transition hover:bg-neutral-800"
          >
            {msg('Clear all filters')}
          </button>
        )}
      </div>
    );
  }

  const page = data?.page ?? 0;
  const size = data?.size ?? 20;
  const totalElements = data?.totalElements ?? items.length;
  const totalPages = Math.max(1, data?.totalPages ?? 1);
  const startRow = page * size + 1;
  const endRow = Math.min(totalElements, page * size + items.length);

  return (
    <div className="overflow-hidden rounded-lg border border-[#e5e7eb] bg-surface-container-lowest shadow-sm">
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="border-b border-[#e5e7eb] bg-surface-container-low font-label-sm uppercase text-secondary">
              <th className="px-2.5 py-3 whitespace-nowrap">
                {msg('Order code')}
              </th>
              <th className="px-2 py-3 whitespace-nowrap">
                {msg('Order date')}
              </th>
              <th className="px-2 py-3">{msg('Customer')}</th>
              <th className="px-2 py-3 whitespace-nowrap">{msg('Payment')}</th>
              <th className="px-2 py-3 whitespace-nowrap">{msg('Status')}</th>
              <th className="px-2 py-3 text-center whitespace-nowrap">
                {msg('Qty')}
              </th>
              <th className="px-2 py-3 text-right whitespace-nowrap">
                {msg('Total')}
              </th>
              <th className="px-2.5 py-3 text-right whitespace-nowrap">
                {msg('Actions')}
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#e5e7eb] font-body-sm">
            {items.map((order: AdminOrderSummary) => (
              <tr
                key={order.id}
                className="transition-colors hover:bg-surface-container-low/60"
              >
                <td className="px-2.5 py-3 align-middle whitespace-nowrap">
                  <div className="flex items-center gap-1">
                    <Link
                      to={`/admin/orders/${order.id}`}
                      className="font-mono text-[11px] font-semibold text-on-surface hover:underline"
                    >
                      #{order.orderCode}
                    </Link>
                    <button
                      type="button"
                      onClick={() => handleCopyCode(order.orderCode)}
                      title={msg('Copy order code')}
                      className="cursor-pointer rounded p-0.5 text-secondary hover:bg-surface-container hover:text-on-surface"
                    >
                      {copiedCode === order.orderCode ? (
                        <Check className="h-3 w-3 text-emerald-700" />
                      ) : (
                        <Copy className="h-3 w-3" />
                      )}
                    </button>
                  </div>
                </td>

                <td className="px-2 py-3 align-middle whitespace-nowrap text-secondary">
                  <div className="flex flex-col leading-tight">
                    <span className="font-mono text-[11px] text-on-surface">
                      {formatAdminDateShort(order.placedAt)}
                    </span>
                    <span className="font-mono text-[10px] text-secondary">
                      {formatAdminTimeShort(order.placedAt)}
                    </span>
                  </div>
                </td>

                <td className="max-w-[140px] px-2 py-3 align-middle">
                  <div className="flex flex-col">
                    <span className="truncate font-medium text-on-surface">
                      {order.recipientName}
                    </span>
                    <span className="truncate text-[11px] text-secondary">
                      {order.recipientPhone}
                      {order.guestEmail ? ` • ${order.guestEmail}` : ''}
                    </span>
                    <span className="mt-1 inline-block w-fit rounded bg-surface-container px-1.5 py-0.5 text-[9px] font-semibold uppercase text-secondary">
                      {order.customerId ? msg('Member') : msg('Guest')}
                    </span>
                  </div>
                </td>

                <td className="px-2 py-3 align-middle whitespace-nowrap">
                  <PaymentStatusBadge paymentStatus={order.paymentStatus} />
                </td>

                <td className="px-2 py-3 align-middle whitespace-nowrap">
                  <OrderStatusBadge status={order.status} />
                </td>

                <td className="px-2 py-3 text-center align-middle font-mono text-on-surface">
                  {order.totalItems}
                </td>

                <td className="px-2 py-3 text-right align-middle font-mono text-xs font-semibold whitespace-nowrap text-on-surface">
                  {formatAdminVND(order.grandTotal)}
                </td>

                <td className="px-2.5 py-3 text-right align-middle whitespace-nowrap">
                  <Link
                    to={`/admin/orders/${order.id}`}
                    className="inline-flex items-center gap-1 rounded-md bg-primary px-2.5 py-1.5 font-label-sm uppercase tracking-wider text-on-primary transition hover:bg-neutral-800"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    {msg('Details')}
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Pagination Footer */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#e5e7eb] bg-surface-container-low px-4 py-3">
        <p className="font-body-sm text-secondary">
          {msg('Show')}{' '}
          <span className="font-semibold text-on-surface">
            {startRow}–{endRow}
          </span>{' '}
          {msg('of')}{' '}
          <span className="font-semibold text-on-surface">{totalElements}</span>{' '}
          {msg('orders')}
        </p>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={page <= 0}
            onClick={() => onPageChange(page - 1)}
            className="inline-flex h-8 cursor-pointer items-center gap-1 rounded border border-[#e5e7eb] bg-surface-container-lowest px-2.5 font-label-sm uppercase text-on-surface transition hover:bg-surface-container disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
            {msg('Previous')}
          </button>

          <span className="font-label-sm uppercase text-secondary">
            {msg('Page')} {page + 1} / {totalPages}
          </span>

          <button
            type="button"
            disabled={page + 1 >= totalPages}
            onClick={() => onPageChange(page + 1)}
            className="inline-flex h-8 cursor-pointer items-center gap-1 rounded border border-[#e5e7eb] bg-surface-container-lowest px-2.5 font-label-sm uppercase text-on-surface transition hover:bg-surface-container disabled:cursor-not-allowed disabled:opacity-40"
          >
            {msg('Next')}
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
