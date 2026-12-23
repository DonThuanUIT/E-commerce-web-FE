import { msg } from '../../../shared/i18n/language.ts';
import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Send, X } from 'lucide-react';
import { Can } from '../../staffAuth/components/can';
import { useStaffAuthStore } from '../../staffAuth/stores/useStaffAuthStore';
import { MessageThread } from '../../support/components/messageThread';
import { SupportStatusBadge } from '../../support/components/supportStatusBadge';
import {
  getSupportError,
  MESSAGE_MAX_LENGTH,
} from '../../support/utils/supportForm';
import {
  useAdminSupportTicket,
  useProcessSupportTicket,
  useSupportAssignees,
} from '../hooks/useAdminSupport';
import type {
  AdminSupportAction,
  AdminSupportTicket,
  StaffSupportStatus,
} from '../types/adminSupportType';

const CONTROL_CLASS =
  'rounded-lg border border-[#e5e7eb] bg-surface-container-lowest px-3 py-2 font-body-sm text-on-surface focus:border-primary focus:outline-none disabled:opacity-50';
const SECONDARY_CLASS =
  'cursor-pointer rounded-lg border border-[#e5e7eb] px-3 py-2 font-label-md text-on-surface hover:bg-surface-container disabled:cursor-not-allowed disabled:opacity-50';

interface TicketPanelProps {
  ticketId: string;
  onClose: () => void;
}

/** Conversation, contact details and staff actions of one ticket. */
export const TicketPanel: React.FC<TicketPanelProps> = ({
  ticketId,
  onClose,
}) => {
  const { data, isLoading, isError, error, refetch } =
    useAdminSupportTicket(ticketId);
  const processTicket = useProcessSupportTicket();
  const ticket = data?.ticket;
  const run = (action: AdminSupportAction, onSuccess?: () => void) =>
    processTicket.mutate({ ticketId, ...action }, { onSuccess });

  return (
    <section
      aria-label={msg('Ticket details')}
      className="min-w-0 space-y-5 rounded-lg border border-[#e5e7eb] bg-surface-container-lowest p-4"
    >
      <header className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          {ticket && (
            <>
              <h2 className="font-headline-sm break-words text-on-surface">
                {ticket.subject}
              </h2>
              <p className="mt-1 flex flex-wrap items-center gap-2 font-label-sm text-secondary">
                {ticket.ticketCode}
                <SupportStatusBadge status={ticket.status} />
              </p>
            </>
          )}
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label={msg('Close details')}
          className="cursor-pointer rounded p-1 text-secondary hover:bg-surface-container hover:text-on-surface"
        >
          <X aria-hidden="true" className="h-4 w-4" />
        </button>
      </header>

      {isLoading && (
        <div
          role="status"
          aria-label={msg('Loading details')}
          className="h-64 animate-pulse rounded-lg bg-surface-container"
        />
      )}
      {isError && !data && (
        <p role="alert" className="font-body-sm text-error">
          {getSupportError(error)}{' '}
          <button
            type="button"
            onClick={() => refetch()}
            className="cursor-pointer underline"
          >
            {msg('Retry')}
          </button>
        </p>
      )}

      {data && ticket && (
        <>
          <ContactCard ticket={ticket} />
          {ticket.status !== 'CLOSED' && (
            <Can perform="support:write">
              <AssigneeField
                ticket={ticket}
                pending={processTicket.isPending}
                run={run}
              />
            </Can>
          )}
          <MessageThread
            messages={data.messages}
            viewer="staff"
            authorOf={(message) =>
              message.fromStaff
                ? (message.staffName ?? msg('Staff'))
                : ticket.contactName
            }
          />
          {processTicket.isError && (
            <p
              role="alert"
              className="rounded-lg border border-error/40 bg-error-container/30 px-3 py-2 font-body-sm text-error"
            >
              {getSupportError(processTicket.error)}
            </p>
          )}
          {ticket.status === 'CLOSED' ? (
            <p className="rounded-lg bg-surface-container-low p-3 font-body-sm text-secondary">
              {msg('Closed tickets cannot receive replies.')}
            </p>
          ) : (
            <Can perform="support:write">
              <ReplyForm
                ticket={ticket}
                pending={processTicket.isPending}
                run={run}
              />
            </Can>
          )}
        </>
      )}
    </section>
  );
};

const ContactCard: React.FC<{ ticket: AdminSupportTicket }> = ({ ticket }) => (
  <div className="space-y-1 rounded-lg bg-surface-container-low p-3 font-body-sm">
    <p className="font-medium text-on-surface">
      {ticket.customerId ? (
        <Can perform="customer:read" fallback={ticket.contactName}>
          <Link
            to={`/admin/customers/${ticket.customerId}`}
            className="underline underline-offset-2"
          >
            {ticket.contactName}
          </Link>
        </Can>
      ) : (
        ticket.contactName
      )}
    </p>
    <p className="break-words text-secondary">{ticket.contactEmail}</p>
    {!ticket.customerId && (
      <p className="text-amber-800">{msg('Guest email not verified.')}</p>
    )}
    {ticket.orderId && (
      <p className="text-secondary">
        {msg('Order')}{' '}
        <Can
          perform={['order:read', 'order:write']}
          fallback={ticket.orderCode}
        >
          <Link
            to={`/admin/orders/${ticket.orderId}`}
            className="text-on-surface underline underline-offset-2"
          >
            {ticket.orderCode}
          </Link>
        </Can>
      </p>
    )}
  </div>
);

interface ActionProps {
  ticket: AdminSupportTicket;
  pending: boolean;
  run: (action: AdminSupportAction, onSuccess?: () => void) => void;
}

const AssigneeField: React.FC<ActionProps> = ({ ticket, pending, run }) => {
  const { data: assignees = [], isError } = useSupportAssignees();
  const ownId = useStaffAuthStore((state) => state.staff?.id);
  const isListed = assignees.some(({ id }) => id === ticket.assignedStaffId);
  const assign = (staffId: string) =>
    run({ action: 'assign', body: { staffId } });

  return (
    <div className="flex flex-wrap items-end gap-2">
      <label className="min-w-0 flex-1 font-label-sm text-secondary">
        {msg('Assigned to')}
        <select
          value={ticket.assignedStaffId ?? ''}
          disabled={pending}
          onChange={(event) => assign(event.target.value)}
          className={`mt-1 w-full cursor-pointer ${CONTROL_CLASS}`}
        >
          {!ticket.assignedStaffId && (
            <option value="" disabled>
              {msg('Unassigned')}
            </option>
          )}
          {ticket.assignedStaffId && !isListed && (
            <option value={ticket.assignedStaffId} disabled>
              {ticket.assignedStaffName}
            </option>
          )}
          {assignees.map((assignee) => (
            <option key={assignee.id} value={assignee.id}>
              {assignee.fullName}
            </option>
          ))}
        </select>
      </label>
      {ownId && ownId !== ticket.assignedStaffId && (
        <button
          type="button"
          disabled={pending}
          onClick={() => assign(ownId)}
          className={SECONDARY_CLASS}
        >
          {msg('Assign to me')}
        </button>
      )}
      {isError && (
        <p role="alert" className="w-full font-body-sm text-error">
          {msg('Could not load staff.')}
        </p>
      )}
    </div>
  );
};

const ReplyForm: React.FC<ActionProps> = ({ ticket, pending, run }) => {
  const [message, setMessage] = useState('');
  const [status, setStatus] = useState<StaffSupportStatus>('IN_PROGRESS');

  return (
    <form
      className="space-y-3 border-t border-[#e5e7eb] pt-4"
      onSubmit={(event) => {
        event.preventDefault();
        run(
          { action: 'reply', body: { message: message.trim(), status } },
          () => {
            setMessage('');
            setStatus('IN_PROGRESS');
          },
        );
      }}
    >
      <label className="block font-label-sm text-secondary">
        {msg('Reply to customer by email')}
        <textarea
          rows={4}
          value={message}
          maxLength={MESSAGE_MAX_LENGTH}
          onChange={(event) => setMessage(event.target.value)}
          className={`mt-1 w-full ${CONTROL_CLASS}`}
        />
      </label>
      <div className="flex flex-wrap items-center gap-2">
        <select
          aria-label={msg('Status after reply')}
          value={status}
          onChange={(event) =>
            setStatus(event.target.value as StaffSupportStatus)
          }
          className={`cursor-pointer ${CONTROL_CLASS}`}
        >
          <option value="IN_PROGRESS">{msg('In progress')}</option>
          <option value="RESOLVED">{msg('Resolved')}</option>
          <option value="CLOSED">{msg('Close ticket')}</option>
        </select>
        <button
          type="submit"
          disabled={pending || !message.trim()}
          className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-primary px-4 py-2 font-label-md text-on-primary disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Send aria-hidden="true" className="h-4 w-4" />
          {pending ? msg('Processing…') : msg('Send reply')}
        </button>
      </div>
      <div className="flex flex-wrap gap-2">
        {ticket.status !== 'RESOLVED' && (
          <button
            type="button"
            disabled={pending}
            onClick={() =>
              run({ action: 'status', body: { status: 'RESOLVED' } })
            }
            className={SECONDARY_CLASS}
          >
            {msg('Mark resolved')}
          </button>
        )}
        <button
          type="button"
          disabled={pending}
          onClick={() => {
            if (
              window.confirm(
                msg('Close ticket? Neither side can reply once closed.'),
              )
            ) {
              run({ action: 'status', body: { status: 'CLOSED' } });
            }
          }}
          className={SECONDARY_CLASS}
        >
          {msg('Close without replying')}
        </button>
      </div>
    </form>
  );
};
