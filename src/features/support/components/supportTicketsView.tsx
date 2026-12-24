import { msg } from '../../../shared/i18n/language.ts';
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
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-line pb-5">
        <div>
          <h1 className="text-2xl font-medium text-ink">
            {msg('Support requests')}
          </h1>
          <p className="mt-1 text-sm text-ink-soft">
            {msg('Track questions, complaints and replies.')}
          </p>
        </div>
        <Link
          to="/support"
          className="inline-flex h-10 items-center gap-2 rounded-xs bg-wine px-5 text-sm font-medium text-white hover:bg-wine-deep"
        >
          <Plus aria-hidden="true" className="h-3.5 w-3.5" />
          {msg('New request')}
        </Link>
      </div>

      {isLoading && (
        <div
          role="status"
          aria-label={msg('Loading requests')}
          className="h-40 animate-pulse rounded-xs bg-mist-light"
        />
      )}
      {isError && <LoadError error={error} onRetry={() => refetch()} />}
      {data?.items.length === 0 && (
        <div className="rounded-xs border border-line bg-mist-light px-6 py-16 text-center">
          <MessageSquare
            aria-hidden="true"
            className="mx-auto h-9 w-9 text-ink-soft"
          />
          <p className="mt-4 text-sm font-medium text-ink">
            {msg('No requests yet.')}
          </p>
        </div>
      )}
      {data && data.items.length > 0 && (
        <ul className="divide-y divide-line rounded-xs border border-line bg-white">
          {data.items.map((ticket) => (
            <li key={ticket.id}>
              <Link
                to={`/account/support?id=${ticket.id}`}
                className="flex items-start justify-between gap-3 p-4 hover:bg-mist-light"
              >
                <span className="min-w-0">
                  <span className="block text-sm font-medium break-words text-ink">
                    {ticket.subject}
                  </span>
                  <span className="mt-1 block text-sm text-ink-soft">
                    {ticket.ticketCode}
                    {ticket.orderCode &&
                      msg(' · Order {0}', ticket.orderCode)}{' '}
                    {msg('· Updated')} {formatDateTime(ticket.lastMessageAt)}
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
          aria-label={msg('Pagination')}
          className="flex items-center justify-between text-sm"
        >
          <button
            type="button"
            disabled={data.first}
            onClick={() => setPage(page - 1)}
            className="cursor-pointer rounded-xs border border-line px-3 py-2 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {msg('Previous page')}
          </button>
          <span className="text-ink-soft">
            {msg('Page')} {data.page + 1} / {data.totalPages}
          </span>
          <button
            type="button"
            disabled={data.last}
            onClick={() => setPage(page + 1)}
            className="cursor-pointer rounded-xs border border-line px-3 py-2 disabled:cursor-not-allowed disabled:opacity-40"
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
    <div className="space-y-6">
      <Link
        to="/account/support"
        className="inline-flex items-center gap-2 text-sm text-ink-soft hover:text-ink"
      >
        <ArrowLeft aria-hidden="true" className="h-3.5 w-3.5" />
        {msg('All requests')}
      </Link>
      {isLoading && (
        <div
          role="status"
          aria-label={msg('Loading conversation')}
          className="h-64 animate-pulse rounded-xs bg-mist-light"
        />
      )}
      {isError && !data && (
        <LoadError error={error} onRetry={() => refetch()} />
      )}
      {data && ticket && (
        <>
          <header className="border-b border-line pb-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <h1 className="min-w-0 text-2xl font-medium break-words text-ink">
                {ticket.subject}
              </h1>
              <SupportStatusBadge status={ticket.status} />
            </div>
            <p className="mt-2 text-sm text-ink-soft">
              {ticket.ticketCode} {msg('· Sent')}{' '}
              {formatDateTime(ticket.createdAt)}
              {ticket.orderId && (
                <>
                  {' '}
                  {msg('· Order')}{' '}
                  <Link
                    to={`/account/orders/${ticket.orderId}`}
                    className="text-ink underline underline-offset-2"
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
              message.fromStaff ? msg('Support staff') : msg('You')
            }
          />
          {ticket.status === 'CLOSED' ? (
            <p className="rounded-xs bg-mist-light px-4 py-3 text-sm text-ink-soft">
              {msg('This request is closed.')}{' '}
              <Link to="/support" className="text-ink underline">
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
      className="space-y-3 border-t border-line pt-5"
      onSubmit={(event) => {
        event.preventDefault();
        sendMessage.mutate(
          { ticketId, message: message.trim() },
          { onSuccess: () => setMessage('') },
        );
      }}
    >
      {isResolved && (
        <p className="text-sm text-ink-soft">
          {msg('Marked resolved. Send another message to reopen the request.')}
        </p>
      )}
      <textarea
        aria-label={msg('Message')}
        placeholder={msg('Type a message')}
        rows={3}
        value={message}
        maxLength={MESSAGE_MAX_LENGTH}
        onChange={(event) => setMessage(event.target.value)}
        className="w-full rounded-xs border border-line px-3 py-2.5 text-sm focus:border-wine focus:outline-none"
      />
      {sendMessage.isError && (
        <p role="alert" className="text-sm text-danger">
          {getSupportError(sendMessage.error)}
        </p>
      )}
      <button
        type="submit"
        disabled={sendMessage.isPending || !message.trim()}
        className="inline-flex h-10 cursor-pointer items-center rounded-xs bg-wine px-5 text-sm font-medium text-white hover:bg-wine-deep disabled:cursor-not-allowed disabled:opacity-50"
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
  <div
    role="alert"
    className="rounded-xs border border-danger/40 bg-mist-light p-6 text-center text-sm text-danger"
  >
    <p>{getSupportError(error)}</p>
    <button
      type="button"
      onClick={onRetry}
      className="mt-4 inline-flex cursor-pointer items-center gap-2 rounded-xs border border-ink bg-white px-4 py-2 text-sm font-medium text-ink"
    >
      <RefreshCw aria-hidden="true" className="h-3.5 w-3.5" />
      {msg('Retry')}
    </button>
  </div>
);
