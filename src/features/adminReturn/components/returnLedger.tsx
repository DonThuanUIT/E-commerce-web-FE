import { msg } from '../../../shared/i18n/language.ts';
import React from 'react';
import { formatDateTime } from '../../../shared/utils/formatters';
import {
  RETURN_STATUS_META,
  getReturnStatusMeta,
} from '../../returns/types/returnType';
import { useAdminReturns } from '../hooks/useAdminReturns';
import {
  formatReturnCode,
  getReturnActionError,
} from '../utils/returnProcessing';
import { ReturnAmount } from './returnAmount';

const PAGE_SIZE = 20;

const STATUS_OPTIONS: ReadonlyArray<[code: string, label: string]> = [
  ['', msg('All')],
  ...Object.entries(RETURN_STATUS_META).map(
    ([code, meta]): [string, string] => [code, meta.label],
  ),
];

interface ReturnLedgerProps {
  search: string;
  type: string;
  status: string;
  page: number;
  selectedId: string;
  onSelect: (returnId: string) => void;
  onStatusChange: (status: string) => void;
  onPageChange: (page: number) => void;
}

/** Paginated table of all return requests, including rejected and cancelled ones. */
export const ReturnLedger: React.FC<ReturnLedgerProps> = ({
  search,
  type,
  status,
  page,
  selectedId,
  onSelect,
  onStatusChange,
  onPageChange,
}) => {
  const { data, isLoading, isError, error, refetch } = useAdminReturns({
    q: search,
    status,
    type,
    page,
    size: PAGE_SIZE,
  });

  return (
    <section className="rounded-lg border border-[#e5e7eb] bg-surface-container-lowest">
      <div className="flex flex-wrap gap-1.5 border-b border-[#e5e7eb] p-3">
        {STATUS_OPTIONS.map(([code, label]) => (
          <button
            key={code}
            type="button"
            aria-pressed={status === code}
            onClick={() => onStatusChange(code)}
            className={`cursor-pointer rounded-md border px-2.5 py-1 font-label-sm transition-colors ${
              status === code
                ? 'border-primary bg-primary text-on-primary'
                : 'border-[#e5e7eb] bg-surface-container-low text-secondary hover:text-on-surface'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {isLoading && (
        <div
          role="status"
          aria-label={msg('Loading returns')}
          className="m-3 h-48 animate-pulse rounded-lg bg-surface-container"
        />
      )}
      {isError && (
        <div role="alert" className="p-8 text-center font-body-sm text-error">
          {getReturnActionError(error)}{' '}
          <button
            type="button"
            onClick={() => refetch()}
            className="cursor-pointer underline"
          >
            {msg('Retry')}
          </button>
        </div>
      )}
      {data?.items.length === 0 && (
        <p className="p-8 text-center font-body-sm text-secondary">
          {msg('No matching returns.')}
        </p>
      )}
      {data && data.items.length > 0 && (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-left font-body-sm">
            <thead className="bg-surface-container-low font-label-sm text-secondary uppercase">
              <tr>
                <th className="px-3 py-2">{msg('Request ID')}</th>
                <th className="px-3 py-2">{msg('Order / Customer')}</th>
                <th className="px-3 py-2">{msg('Submitted')}</th>
                <th className="px-3 py-2">{msg('Status')}</th>
                <th className="px-3 py-2 text-right">{msg('Amount')}</th>
              </tr>
            </thead>
            <tbody>
              {data.items.map((item) => {
                const meta = getReturnStatusMeta(item.status);
                return (
                  <tr
                    key={item.id}
                    className={`border-t border-[#e5e7eb] ${
                      item.id === selectedId ? 'bg-surface-container' : ''
                    }`}
                  >
                    <td className="px-3 py-2.5">
                      <button
                        type="button"
                        onClick={() => onSelect(item.id)}
                        className="cursor-pointer font-label-md font-semibold text-on-surface underline underline-offset-2"
                      >
                        #{formatReturnCode(item.id)}
                      </button>
                    </td>
                    <td className="px-3 py-2.5">
                      <span className="block font-label-sm">
                        {item.orderCode}
                      </span>
                      <span className="text-secondary">
                        {item.customerName}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 text-secondary">
                      {formatDateTime(item.createdAt)}
                    </td>
                    <td className="px-3 py-2.5">
                      <span
                        className={`inline-block rounded border px-1.5 py-0.5 font-label-sm whitespace-nowrap ${meta.badgeClass}`}
                      >
                        {meta.label}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 text-right font-medium whitespace-nowrap">
                      <ReturnAmount
                        refundAmount={item.refundAmount}
                        surchargeAmount={item.surchargeAmount}
                      />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {data && data.totalPages > 1 && (
        <nav
          aria-label={msg('Pagination')}
          className="flex items-center justify-between border-t border-[#e5e7eb] p-3 font-label-sm"
        >
          <button
            type="button"
            disabled={data.first}
            onClick={() => onPageChange(page - 1)}
            className="cursor-pointer rounded border border-[#e5e7eb] px-3 py-1.5 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {msg('Previous page')}
          </button>
          <span className="text-secondary">
            {msg('Page')} {data.page + 1} / {data.totalPages}
          </span>
          <button
            type="button"
            disabled={data.last}
            onClick={() => onPageChange(page + 1)}
            className="cursor-pointer rounded border border-[#e5e7eb] px-3 py-1.5 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {msg('Next page')}
          </button>
        </nav>
      )}
    </section>
  );
};
