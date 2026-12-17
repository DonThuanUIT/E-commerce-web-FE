import React from 'react';
import { formatDateTime } from '../../../shared/utils/formatters';
import { SupportStatusBadge } from '../../support/components/supportStatusBadge';
import { getSupportError } from '../../support/utils/supportForm';
import { useAdminSupportTickets } from '../hooks/useAdminSupport';
import type { AdminSupportQuery } from '../types/adminSupportType';

const PAGER_CLASS =
  'cursor-pointer rounded border border-[#e5e7eb] px-3 py-1.5 disabled:cursor-not-allowed disabled:opacity-40';

interface TicketListProps {
  query: AdminSupportQuery;
  selectedId: string;
  onSelect: (ticketId: string) => void;
  onPageChange: (page: number) => void;
}

/** Tickets matching the filters, latest activity first. */
export const TicketList: React.FC<TicketListProps> = ({
  query,
  selectedId,
  onSelect,
  onPageChange,
}) => {
  const { data, isLoading, isError, error, refetch } =
    useAdminSupportTickets(query);

  return (
    <section
      aria-label="Danh sách yêu cầu hỗ trợ"
      className="rounded-lg border border-[#e5e7eb] bg-surface-container-lowest"
    >
      {isLoading && (
        <div
          role="status"
          aria-label="Đang tải danh sách"
          className="m-3 h-48 animate-pulse rounded-lg bg-surface-container"
        />
      )}
      {isError && (
        <p role="alert" className="p-8 text-center font-body-sm text-error">
          {getSupportError(error)}{' '}
          <button
            type="button"
            onClick={() => refetch()}
            className="cursor-pointer underline"
          >
            Thử lại
          </button>
        </p>
      )}
      {data?.items.length === 0 && (
        <p className="p-8 text-center font-body-sm text-secondary">
          {query.scope === 'MINE' && !query.q && !query.status
            ? 'Bạn chưa được giao yêu cầu nào. Xem mục "Chưa giao" để nhận xử lý.'
            : 'Không có yêu cầu nào khớp bộ lọc.'}
        </p>
      )}
      <ul className="divide-y divide-[#e5e7eb]">
        {data?.items.map((ticket) => (
          <li key={ticket.id}>
            <button
              type="button"
              aria-pressed={ticket.id === selectedId}
              onClick={() => onSelect(ticket.id)}
              className={`block w-full cursor-pointer p-3 text-left hover:bg-surface-container-low ${
                ticket.id === selectedId ? 'bg-surface-container' : ''
              }`}
            >
              <span className="flex items-start justify-between gap-2">
                <span className="min-w-0 font-body-sm font-medium break-words text-on-surface">
                  {ticket.subject}
                </span>
                <SupportStatusBadge status={ticket.status} />
              </span>
              <span className="mt-1 block font-label-sm break-words text-secondary">
                {ticket.ticketCode} · {ticket.contactName}
                {ticket.orderCode && ` · Đơn ${ticket.orderCode}`}
              </span>
              <span className="mt-1 flex flex-wrap justify-between gap-2 font-label-sm text-secondary">
                <span>
                  {ticket.assignedStaffName ?? 'Chưa giao'} ·{' '}
                  {formatDateTime(ticket.lastMessageAt)}
                </span>
                {ticket.awaitingReply && ticket.status !== 'CLOSED' && (
                  <span className="font-medium text-amber-700">
                    Khách chờ trả lời
                  </span>
                )}
              </span>
            </button>
          </li>
        ))}
      </ul>
      {data && data.totalPages > 1 && (
        <nav
          aria-label="Phân trang"
          className="flex items-center justify-between border-t border-[#e5e7eb] p-3 font-label-sm"
        >
          <button
            type="button"
            disabled={data.first}
            onClick={() => onPageChange(query.page - 1)}
            className={PAGER_CLASS}
          >
            Trang trước
          </button>
          <span className="text-secondary">
            Trang {data.page + 1} / {data.totalPages}
          </span>
          <button
            type="button"
            disabled={data.last}
            onClick={() => onPageChange(query.page + 1)}
            className={PAGER_CLASS}
          >
            Trang sau
          </button>
        </nav>
      )}
    </section>
  );
};
