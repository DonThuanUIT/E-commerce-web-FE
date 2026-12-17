import React, { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowLeft, MessageSquare, Plus, RefreshCw } from 'lucide-react';
import { formatDateTime } from '../../../shared/utils/formatters';
import {
  useMySupportTicket,
  useMySupportTickets,
  useSendSupportMessage,
} from '../hooks/useSupport';
import { getSupportError, MESSAGE_MAX_LENGTH } from '../utils/supportForm';
import { MessageThread } from './messageThread';
import { SupportStatusBadge } from './supportStatusBadge';

/** Customer's own support tickets; `?id=` opens one conversation (US-27). */
export const SupportTicketsView: React.FC = () => {
  const [searchParams] = useSearchParams();
  const ticketId = searchParams.get('id');
  return ticketId ? (
    <TicketConversation key={ticketId} ticketId={ticketId} />
  ) : (
    <TicketList />
  );
};

const TicketList: React.FC = () => {
  const [page, setPage] = useState(0);
  const { data, isLoading, isError, error, refetch } =
    useMySupportTickets(page);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#eaeaea] pb-5">
        <div>
          <h1 className="text-2xl font-medium tracking-tight text-black">
            Yêu cầu hỗ trợ
          </h1>
          <p className="mt-1 text-xs text-[#71717a]">
            Theo dõi câu hỏi, khiếu nại và phản hồi từ cửa hàng.
          </p>
        </div>
        <Link
          to="/support"
          className="inline-flex h-10 items-center gap-2 rounded-md bg-black px-5 text-xs font-medium text-white hover:bg-[#222222]"
        >
          <Plus aria-hidden="true" className="h-3.5 w-3.5" />
          Gửi yêu cầu mới
        </Link>
      </div>

      {isLoading && (
        <div
          role="status"
          aria-label="Đang tải yêu cầu hỗ trợ"
          className="h-40 animate-pulse rounded-md bg-[#fafafa]"
        />
      )}
      {isError && <LoadError error={error} onRetry={() => refetch()} />}
      {data?.items.length === 0 && (
        <div className="rounded-md border border-[#eaeaea] bg-[#fafafa] px-6 py-16 text-center">
          <MessageSquare
            aria-hidden="true"
            className="mx-auto h-9 w-9 text-[#a1a1aa]"
          />
          <p className="mt-4 text-sm font-medium text-black">
            Bạn chưa gửi yêu cầu hỗ trợ nào
          </p>
        </div>
      )}
      {data && data.items.length > 0 && (
        <ul className="divide-y divide-[#eaeaea] rounded-md border border-[#eaeaea] bg-white">
          {data.items.map((ticket) => (
            <li key={ticket.id}>
              <Link
                to={`/account/support?id=${ticket.id}`}
                className="flex items-start justify-between gap-3 p-4 hover:bg-[#fafafa]"
              >
                <span className="min-w-0">
                  <span className="block text-sm font-medium break-words text-black">
                    {ticket.subject}
                  </span>
                  <span className="mt-1 block text-xs text-[#71717a]">
                    {ticket.ticketCode}
                    {ticket.orderCode && ` · Đơn ${ticket.orderCode}`} · Cập
                    nhật {formatDateTime(ticket.lastMessageAt)}
                  </span>
                </span>
                <SupportStatusBadge status={ticket.status} />
              </Link>
            </li>
          ))}
        </ul>
      )}
      {data && data.totalPages > 1 && (
        <nav
          aria-label="Phân trang"
          className="flex items-center justify-between text-xs"
        >
          <button
            type="button"
            disabled={data.first}
            onClick={() => setPage(page - 1)}
            className="cursor-pointer rounded-md border border-[#eaeaea] px-3 py-2 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Trang trước
          </button>
          <span className="text-[#71717a]">
            Trang {data.page + 1} / {data.totalPages}
          </span>
          <button
            type="button"
            disabled={data.last}
            onClick={() => setPage(page + 1)}
            className="cursor-pointer rounded-md border border-[#eaeaea] px-3 py-2 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Trang sau
          </button>
        </nav>
      )}
    </div>
  );
};

const TicketConversation: React.FC<{ ticketId: string }> = ({ ticketId }) => {
  const { data, isLoading, isError, error, refetch } =
    useMySupportTicket(ticketId);
  const ticket = data?.ticket;

  return (
    <div className="space-y-6">
      <Link
        to="/account/support"
        className="inline-flex items-center gap-2 text-xs text-[#71717a] hover:text-black"
      >
        <ArrowLeft aria-hidden="true" className="h-3.5 w-3.5" />
        Tất cả yêu cầu
      </Link>
      {isLoading && (
        <div
          role="status"
          aria-label="Đang tải cuộc trao đổi"
          className="h-64 animate-pulse rounded-md bg-[#fafafa]"
        />
      )}
      {isError && !data && (
        <LoadError error={error} onRetry={() => refetch()} />
      )}
      {data && ticket && (
        <>
          <header className="border-b border-[#eaeaea] pb-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <h1 className="min-w-0 text-2xl font-medium tracking-tight break-words text-black">
                {ticket.subject}
              </h1>
              <SupportStatusBadge status={ticket.status} />
            </div>
            <p className="mt-2 text-xs text-[#71717a]">
              {ticket.ticketCode} · Gửi lúc {formatDateTime(ticket.createdAt)}
              {ticket.orderId && (
                <>
                  {' '}
                  · Đơn{' '}
                  <Link
                    to={`/account/orders/${ticket.orderId}`}
                    className="text-black underline underline-offset-2"
                  >
                    {ticket.orderCode}
                  </Link>
                </>
              )}
            </p>
          </header>
          <MessageThread
            messages={data.messages}
            viewer="customer"
            authorOf={(message) =>
              message.fromStaff ? 'Nhân viên hỗ trợ' : 'Bạn'
            }
          />
          {ticket.status === 'CLOSED' ? (
            <p className="rounded-md bg-[#fafafa] px-4 py-3 text-sm text-[#71717a]">
              Yêu cầu này đã đóng.{' '}
              <Link to="/support" className="text-black underline">
                Gửi yêu cầu mới
              </Link>{' '}
              nếu bạn cần hỗ trợ thêm.
            </p>
          ) : (
            <MessageForm
              ticketId={ticketId}
              isResolved={ticket.status === 'RESOLVED'}
            />
          )}
        </>
      )}
    </div>
  );
};

const MessageForm: React.FC<{ ticketId: string; isResolved: boolean }> = ({
  ticketId,
  isResolved,
}) => {
  const [message, setMessage] = useState('');
  const sendMessage = useSendSupportMessage();

  return (
    <form
      className="space-y-3 border-t border-[#eaeaea] pt-5"
      onSubmit={(event) => {
        event.preventDefault();
        sendMessage.mutate(
          { ticketId, message: message.trim() },
          { onSuccess: () => setMessage('') },
        );
      }}
    >
      {isResolved && (
        <p className="text-xs text-[#71717a]">
          Cửa hàng đã đánh dấu giải quyết xong. Nhắn thêm nếu bạn vẫn cần hỗ
          trợ, yêu cầu sẽ được mở lại.
        </p>
      )}
      <textarea
        aria-label="Tin nhắn"
        placeholder="Nhập tin nhắn"
        rows={3}
        value={message}
        maxLength={MESSAGE_MAX_LENGTH}
        onChange={(event) => setMessage(event.target.value)}
        className="w-full rounded-md border border-[#eaeaea] px-3 py-2.5 text-sm focus:border-black focus:outline-none"
      />
      {sendMessage.isError && (
        <p role="alert" className="text-sm text-rose-700">
          {getSupportError(sendMessage.error)}
        </p>
      )}
      <button
        type="submit"
        disabled={sendMessage.isPending || !message.trim()}
        className="inline-flex h-10 cursor-pointer items-center rounded-md bg-black px-5 text-xs font-medium text-white hover:bg-[#222222] disabled:cursor-not-allowed disabled:opacity-50"
      >
        {sendMessage.isPending ? 'Đang gửi…' : 'Gửi tin nhắn'}
      </button>
    </form>
  );
};

const LoadError: React.FC<{ error: unknown; onRetry: () => void }> = ({
  error,
  onRetry,
}) => (
  <div
    role="alert"
    className="rounded-md border border-rose-200 bg-rose-50 p-6 text-center text-sm text-rose-700"
  >
    <p>{getSupportError(error)}</p>
    <button
      type="button"
      onClick={onRetry}
      className="mt-4 inline-flex cursor-pointer items-center gap-2 rounded-md border border-black bg-white px-4 py-2 text-xs font-medium text-black"
    >
      <RefreshCw aria-hidden="true" className="h-3.5 w-3.5" />
      Thử lại
    </button>
  </div>
);
