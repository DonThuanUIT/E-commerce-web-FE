import { msg } from '../../../shared/i18n/language.ts';
import { localizeApiError } from '../../../shared/api/localizeApiError.ts';
import React from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Eye,
  RefreshCw,
  UserSearch,
} from 'lucide-react';
import type {
  AdminCustomerPageResponse,
  AdminCustomerSummary,
} from '../types/adminCustomerType';
import {
  formatCustomerDate,
  formatCustomerVND,
  getCustomerInitials,
} from '../utils/adminCustomerFormatters';
import { CustomerStatusBadge, EmailVerifiedBadge } from './adminCustomerBadges';

interface AdminCustomerTableProps {
  data: AdminCustomerPageResponse | undefined;
  isLoading: boolean;
  isError: boolean;
  error: Error | null;
  hasActiveFilters: boolean;
  onRetry: () => void;
  onResetFilters: () => void;
  onPageChange: (page: number) => void;
}

export const AdminCustomerTable: React.FC<AdminCustomerTableProps> = ({
  data,
  isLoading,
  isError,
  error,
  hasActiveFilters,
  onRetry,
  onResetFilters,
  onPageChange,
}) => {
  if (isLoading) {
    return (
      <div className="space-y-3 rounded-lg border border-[#e5e7eb] bg-surface-container-lowest p-6 shadow-sm">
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
          {msg('Could not load customers')}
        </p>
        <p className="mt-1 font-body-sm text-secondary">
          {localizeApiError(error, msg('Server connection failed.'))}
        </p>
        <button
          type="button"
          onClick={onRetry}
          className="mt-4 inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[#e5e7eb] bg-surface-container px-4 py-2 font-label-md text-on-surface uppercase hover:bg-surface-container-high"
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
        <UserSearch className="mx-auto h-10 w-10 text-secondary opacity-70" />
        <p className="mt-4 font-headline-sm text-on-surface uppercase">
          {msg('No customers found')}
        </p>
        <p className="mt-1 font-body-sm text-secondary">
          {hasActiveFilters
            ? msg('No customers match your filters.')
            : msg('No customers yet.')}
        </p>
        {hasActiveFilters && (
          <button
            type="button"
            onClick={onResetFilters}
            className="mt-5 inline-flex cursor-pointer items-center rounded-lg bg-primary px-4 py-2 font-label-md text-on-primary uppercase transition hover:bg-neutral-800"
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
            <tr className="border-b border-[#e5e7eb] bg-surface-container-low font-label-sm text-secondary uppercase">
              <th className="px-3 py-3 whitespace-nowrap">{msg('Customer')}</th>
              <th className="px-2.5 py-3 whitespace-nowrap">Email</th>
              <th className="px-2.5 py-3 whitespace-nowrap">
                {msg('Phone number')}
              </th>
              <th className="px-2.5 py-3 text-center whitespace-nowrap">
                {msg('Orders / Returns')}
              </th>
              <th className="px-2.5 py-3 text-right whitespace-nowrap">
                {msg('Total spent')}
              </th>
              <th className="px-2.5 py-3 whitespace-nowrap">{msg('Status')}</th>
              <th className="px-3 py-3 text-right whitespace-nowrap">
                {msg('Actions')}
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#e5e7eb] font-body-sm">
            {items.map((customer: AdminCustomerSummary) => (
              <tr
                key={customer.id}
                className="transition-colors hover:bg-surface-container-low/60"
              >
                <td className="max-w-[200px] px-3 py-3 align-middle">
                  <div className="flex items-center gap-2.5">
                    {customer.avatarUrl ? (
                      <img
                        src={customer.avatarUrl}
                        alt={customer.fullName}
                        className="h-8 w-8 shrink-0 rounded-full border border-[#e5e7eb] object-cover"
                      />
                    ) : (
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#111827] font-mono text-[11px] font-semibold text-white">
                        {getCustomerInitials(customer.fullName)}
                      </div>
                    )}
                    <div className="min-w-0">
                      <Link
                        to={`/admin/customers/${customer.id}`}
                        className="block truncate font-medium text-on-surface hover:underline"
                      >
                        {customer.fullName}
                      </Link>
                      <span className="block font-mono text-[10px] text-secondary">
                        {msg('ID:')} {customer.id.slice(0, 8)} •{' '}
                        {formatCustomerDate(customer.createdAt)}
                      </span>
                    </div>
                  </div>
                </td>

                <td className="max-w-[210px] px-2.5 py-3 align-middle">
                  <div className="flex flex-col items-start gap-1">
                    <span className="max-w-full truncate font-mono text-xs text-on-surface">
                      {customer.email}
                    </span>
                    <EmailVerifiedBadge verified={customer.emailVerified} />
                  </div>
                </td>

                <td className="px-2.5 py-3 align-middle font-mono text-xs whitespace-nowrap text-on-surface">
                  {customer.phone || (
                    <span className="text-secondary">
                      {msg('— Not provided —')}
                    </span>
                  )}
                </td>

                <td className="px-2.5 py-3 text-center align-middle whitespace-nowrap tabular-nums">
                  <span className="font-mono text-xs font-semibold text-on-surface">
                    {customer.totalOrders} {msg('orders')}
                  </span>
                  <span className="block font-mono text-[10px] text-secondary">
                    {customer.totalReturnRequests} {msg('returns')}
                  </span>
                </td>

                <td className="px-2.5 py-3 text-right align-middle font-mono text-xs font-semibold whitespace-nowrap text-on-surface tabular-nums">
                  {formatCustomerVND(customer.lifetimeValue)}
                </td>

                <td className="px-2.5 py-3 align-middle whitespace-nowrap">
                  <CustomerStatusBadge status={customer.status} />
                </td>

                <td className="px-3 py-3 text-right align-middle whitespace-nowrap">
                  <Link
                    to={`/admin/customers/${customer.id}`}
                    className="inline-flex items-center gap-1 rounded-md bg-primary px-2.5 py-1.5 font-label-sm tracking-wider text-on-primary uppercase transition hover:bg-neutral-800"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    {msg('Profile')}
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
          {msg('customers')}
        </p>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={page <= 0}
            onClick={() => onPageChange(page - 1)}
            className="inline-flex h-8 cursor-pointer items-center gap-1 rounded border border-[#e5e7eb] bg-surface-container-lowest px-2.5 font-label-sm text-on-surface uppercase transition hover:bg-surface-container disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
            {msg('Previous')}
          </button>

          <span className="font-label-sm text-secondary uppercase">
            {msg('Page')} {page + 1} / {totalPages}
          </span>

          <button
            type="button"
            disabled={page + 1 >= totalPages}
            onClick={() => onPageChange(page + 1)}
            className="inline-flex h-8 cursor-pointer items-center gap-1 rounded border border-[#e5e7eb] bg-surface-container-lowest px-2.5 font-label-sm text-on-surface uppercase transition hover:bg-surface-container disabled:cursor-not-allowed disabled:opacity-40"
          >
            {msg('Next')}
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
