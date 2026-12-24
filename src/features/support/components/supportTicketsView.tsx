import { msg } from '../../../shared/i18n/language.ts';
import React, { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Plus, RefreshCw } from 'lucide-react';
import { formatDateTime } from '../../../shared/utils/formatters';
import {
  useMySupportTicket,
  useMySupportTickets,
  useSendSupportMessage,
} from '../hooks/useSupport';
import { getSupportError, MESSAGE_MAX_LENGTH } from '../utils/supportForm';
import { MessageThread } from './messageThread';
import {
  StatusMark,
  type StatusTone,
} from '../../../shared/components/statusMark';
import {
  SUPPORT_STATUS_META,
  type SupportTicketStatus,
} from '../types/supportType';

const STATUS_TONES: Record<SupportTicketStatus, StatusTone> = {
  OPEN: 'warn',
  IN_PROGRESS: 'info',
  RESOLVED: 'ok',
  CLOSED: 'neutral',
};

function TicketStatus({ status }: { status: SupportTicketStatus }) {
  return (
    <StatusMark
      tone={STATUS_TONES[status]}
      hollow={status === 'OPEN' || status === 'CLOSED'}
    >
      {SUPPORT_STATUS_META[status].label}
    </StatusMark>
  );
}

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
    <div>
      <div className="flex flex-col gap-4 border-b border-line pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="type-h1">{msg('Support requests')}</h1>
          <p className="mt-2 text-ink-soft">
            {msg('Track questions, complaints and replies.')}
          </p>
        </div>
        <Link to="/support" className="btn btn-primary">
          <Plus aria-hidden="true" className="size-4" />
          {msg('New request')}
        </Link>
      </div>

      {isLoading && (
        <div
          role="status"
          aria-label={msg('Loading requests')}
          className="mt-6 h-40 animate-pulse bg-mist-light"
        />
      )}
      {isError && <LoadError error={error} onRetry={() => refetch()} />}
      {data?.items.length === 0 && (
        <p className="py-12 text-ink-soft">{msg('No requests yet.')}</p>
      )}
      {data && data.items.length > 0 && (
        <ul>
          {data.items.map((ticket) => (
            <li key={ticket.id} className="border-b border-line">
              <Link
                to={`/account/support?id=${ticket.id}`}
                className="flex flex-col gap-2 py-5 hover:bg-mist-light sm:flex-row sm:items-start sm:justify-between sm:gap-6"
              >
                <span className="min-w-0">
                  <span className="block font-semibold break-words">
                    {ticket.subject}
                  </span>
                  <span className="mt-1 block text-sm text-ink-soft">
                    {ticket.ticketCode}
                    {ticket.orderCode &&
                      msg(' · Order {0}', ticket.orderCode)}{' '}
                    {msg('· Updated')} {formatDateTime(ticket.lastMessageAt)}
                  </span>
                </span>
                <TicketStatus status={ticket.status} />
              </Link>
            </li>
          ))}
        </ul>
      )}
      {data && data.totalPages > 1 && (
        <nav
          aria-label={msg('Pagination')}
          className="flex items-center justify-between pt-4 text-sm"
        >
          <button
            type="button"
            disabled={data.first}
            onClick={() => setPage(page - 1)}
            className="btn-text cursor-pointer disabled:cursor-not-allowed"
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
            className="btn-text cursor-pointer disabled:cursor-not-allowed"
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
        className="btn-text inline-flex items-center gap-2 text-sm"
      >
        <ArrowLeft aria-hidden="true" className="size-4" />
        {msg('All requests')}
      </Link>
      {isLoading && (
        <div
          role="status"
          aria-label={msg('Loading conversation')}
          className="h-64 animate-pulse bg-mist-light"
        />
      )}
      {isError && !data && (
        <LoadError error={error} onRetry={() => refetch()} />
      )}
      {data && ticket && (
        <>
          <header className="border-b border-line pb-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <h1 className="type-h2 min-w-0 break-words">{ticket.subject}</h1>
              <TicketStatus status={ticket.status} />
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
                    className="text-ink underline underline-offset-4"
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
            <p className="notice text-ink-soft">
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
        className="field"
      />
      {sendMessage.isError && (
        <p role="alert" className="field-error">
          {getSupportError(sendMessage.error)}
        </p>
      )}
      <button
        type="submit"
        disabled={sendMessage.isPending || !message.trim()}
        className="btn btn-primary"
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
  <div role="alert" className="notice mt-6 text-danger">
    <p>{getSupportError(error)}</p>
    <button
      type="button"
      onClick={onRetry}
      className="btn-text mt-2 inline-flex cursor-pointer items-center gap-2"
    >
      <RefreshCw aria-hidden="true" className="size-4" />
      {msg('Retry')}
    </button>
  </div>
);
