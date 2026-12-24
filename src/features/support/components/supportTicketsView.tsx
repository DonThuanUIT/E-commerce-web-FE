import { msg } from '../../../shared/i18n/language.ts';
import React, { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { formatDateTime } from '../../../shared/utils/formatters';
import {
  useMySupportTicket,
  useMySupportTickets,
  useSendSupportMessage,
} from '../hooks/useSupport';
import { getSupportError, MESSAGE_MAX_LENGTH } from '../utils/supportForm';
import { MessageThread } from './messageThread';
import {
  SUPPORT_STATUS_META,
  type SupportTicketStatus,
} from '../types/supportType';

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

/** Storefront tag with the same label as the admin status badge. */
const StatusTag: React.FC<{ status: SupportTicketStatus }> = ({ status }) => (
  <span
    className={`shop-tag flex-none ${
      status === 'RESOLVED'
        ? 'shop-tag-ok'
        : status === 'CLOSED'
          ? 'shop-tag-mute'
          : ''
    }`}
  >
    {SUPPORT_STATUS_META[status].label}
  </span>
);

const TicketList: React.FC = () => {
  const [page, setPage] = useState(0);
  const { data, isLoading, isError, error, refetch } =
    useMySupportTickets(page);

  return (
    <div>
      <div className="shop-title flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="shop-h1">{msg('Support requests')}</h1>
          <p className="shop-sub pt-1">
            {msg('Track questions, complaints and replies.')}
          </p>
        </div>
        <Link to="/support" className="shop-btn shop-btn-sm max-sm:w-full">
          {msg('New request')}
        </Link>
      </div>

      {isLoading && (
        <div role="status" aria-label={msg('Loading requests')}>
          {[1, 2].map((item) => (
            <div key={item} className="border-b border-line py-6">
              <div className="shop-skeleton mb-2.5 h-4 w-45" />
              <div className="shop-skeleton h-4 w-80 max-w-full" />
            </div>
          ))}
        </div>
      )}
      {isError && <LoadError error={error} onRetry={() => refetch()} />}
      {data?.items.length === 0 && (
        <p className="pt-8">{msg('No requests yet.')}</p>
      )}
      {data && data.items.length > 0 && (
        <ul>
          {data.items.map((ticket) => (
            <li key={ticket.id} className="border-b border-line">
              <Link
                to={`/account/support?id=${ticket.id}`}
                className="flex items-center gap-4 py-5 hover:bg-ground"
              >
                <span className="min-w-0 flex-1 wrap-anywhere">
                  <span className="block font-semibold">{ticket.subject}</span>
                  <span className="shop-sub block">
                    {ticket.ticketCode}
                    {ticket.orderCode &&
                      msg(' · Order {0}', ticket.orderCode)}{' '}
                    {msg('· Updated')} {formatDateTime(ticket.lastMessageAt)}
                  </span>
                </span>
                <StatusTag status={ticket.status} />
                <ChevronRight
                  className="size-4 flex-none"
                  strokeWidth={1.6}
                  aria-hidden
                />
              </Link>
            </li>
          ))}
        </ul>
      )}
      {data && data.totalPages > 1 && (
        <nav
          aria-label={msg('Pagination')}
          className="flex items-center justify-between gap-2 pt-6"
        >
          <button
            type="button"
            disabled={data.first}
            onClick={() => setPage(page - 1)}
            className="shop-btn shop-btn-outline shop-btn-sm max-sm:px-4"
          >
            {msg('Previous page')}
          </button>
          <span className="shop-sub">
            {msg('Page')} {data.page + 1} / {data.totalPages}
          </span>
          <button
            type="button"
            disabled={data.last}
            onClick={() => setPage(page + 1)}
            className="shop-btn shop-btn-outline shop-btn-sm max-sm:px-4"
          >
            {msg('Next page')}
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
    <div>
      <Link to="/account/support" className="shop-link">
        <ChevronLeft className="size-4" strokeWidth={1.6} aria-hidden />
        {msg('All requests')}
      </Link>
      {isLoading && (
        <div
          role="status"
          aria-label={msg('Loading conversation')}
          className="shop-skeleton h-64"
        />
      )}
      {isError && !data && (
        <LoadError error={error} onRetry={() => refetch()} />
      )}
      {data && ticket && (
        <>
          <header className="shop-title">
            <h1 className="shop-h1 wrap-anywhere">{ticket.subject}</h1>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-2">
              <StatusTag status={ticket.status} />
              <p className="shop-sub">
                {ticket.ticketCode} {msg('· Sent')}{' '}
                {formatDateTime(ticket.createdAt)}
                {ticket.orderId && (
                  <>
                    {' '}
                    {msg('· Order')}{' '}
                    <Link
                      to={`/account/orders/${ticket.orderId}`}
                      className="text-link underline underline-offset-2"
                    >
                      {ticket.orderCode}
                    </Link>
                  </>
                )}
              </p>
            </div>
          </header>
          <MessageThread
            storefront
            messages={data.messages}
            viewer="customer"
            authorOf={(message) =>
              message.fromStaff ? msg('Support staff') : msg('You')
            }
          />
          {ticket.status === 'CLOSED' ? (
            <p className="shop-note mt-6 max-w-170">
              {msg('This request is closed.')}{' '}
              <Link to="/support" className="text-link underline">
                {msg('New request')}
              </Link>{' '}
              {msg('if you need more help.')}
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
      className="grid max-w-170 gap-3 pt-6"
      onSubmit={(event) => {
        event.preventDefault();
        sendMessage.mutate(
          { ticketId, message: message.trim() },
          { onSuccess: () => setMessage('') },
        );
      }}
    >
      {isResolved && (
        <p className="shop-note">
          {msg('Marked resolved. Send another message to reopen the request.')}
        </p>
      )}
      <textarea
        aria-label={msg('Message')}
        placeholder={msg('Type a message')}
        rows={4}
        value={message}
        maxLength={MESSAGE_MAX_LENGTH}
        onChange={(event) => setMessage(event.target.value)}
        className="shop-input"
      />
      {sendMessage.isError && (
        <p role="alert" className="shop-error">
          {getSupportError(sendMessage.error)}
        </p>
      )}
      <button
        type="submit"
        disabled={sendMessage.isPending || !message.trim()}
        className="shop-btn shop-btn-sm justify-self-end max-sm:w-full"
      >
        {sendMessage.isPending ? msg('Sending…') : msg('Send message')}
      </button>
    </form>
  );
};

const LoadError: React.FC<{ error: unknown; onRetry: () => void }> = ({
  error,
  onRetry,
}) => (
  <div className="grid justify-items-start gap-3 pt-8">
    <p role="alert">{getSupportError(error)}</p>
    <button type="button" onClick={onRetry} className="shop-btn">
      {msg('Retry')}
    </button>
  </div>
);
