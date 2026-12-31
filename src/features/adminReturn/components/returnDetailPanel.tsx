import { variantLabel } from '../../../shared/i18n/labels.ts';
import { msg } from '../../../shared/i18n/language.ts';
import React from 'react';
import { Link } from 'react-router-dom';
import { X } from 'lucide-react';
import { formatDateTime, formatVND } from '../../../shared/utils/formatters';
import {
  RETURN_CONDITION_LABELS,
  RETURN_REASON_LABELS,
  RETURN_REFUND_STATUS_LABELS,
  getReturnStatusMeta,
  type ReturnItemDetail,
  type ReturnRequestDetail,
} from '../../returns/types/returnType';
import { Can } from '../../staffAuth/components/can';
import { useAdminReturn } from '../hooks/useAdminReturns';
import {
  formatReturnCode,
  getReturnActionError,
} from '../utils/returnProcessing';
import { ReturnActions } from './returnActions';
import { ReturnAmount } from './returnAmount';

interface ReturnDetailPanelProps {
  returnId: string;
  onClose: () => void;
}

/** Customer, goods, proofs, settlement and available actions of one return. */
export const ReturnDetailPanel: React.FC<ReturnDetailPanelProps> = ({
  returnId,
  onClose,
}) => {
  const { data, isLoading, isError, error, refetch } = useAdminReturn(returnId);
  const request = data?.request;
  const status = request && getReturnStatusMeta(request.status);

  return (
    <aside
      aria-label={msg('Return details')}
      className="min-w-0 space-y-5 rounded-lg border border-[#e5e7eb] bg-surface-container-lowest p-4"
    >
      <header className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h2 className="flex flex-wrap items-center gap-2 font-headline-sm text-on-surface">
            #{formatReturnCode(returnId)}
            {status && (
              <span
                className={`rounded border px-1.5 py-0.5 font-label-sm ${status.badgeClass}`}
              >
                {status.label}
              </span>
            )}
          </h2>
          {request && (
            <p className="mt-1 font-label-sm break-words text-secondary">
              {msg('Order')}{' '}
              <Can
                perform={['order:read', 'order:write']}
                fallback={request.orderCode}
              >
                <Link
                  to={`/admin/orders/${request.orderId}`}
                  className="text-on-surface underline underline-offset-2"
                >
                  {request.orderCode}
                </Link>
              </Can>
            </p>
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
      {isError && (
        <div role="alert" className="font-body-sm text-error">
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

      {data && request && (
        <>
          <div className="rounded-lg bg-surface-container-low p-3 font-body-sm">
            <p className="font-medium text-on-surface">{data.customerName}</p>
            <p className="text-secondary">{data.customerPhone}</p>
          </div>

          <Section title={msg('Returned items')}>
            {request.items.map((item) => (
              <ReturnedItem
                key={item.id}
                item={item}
                inspected={['RECEIVED', 'COMPLETED'].includes(request.status)}
                restocked={data.restockedItemIds.includes(item.id)}
              />
            ))}
          </Section>

          <Section title={msg('Customer reason')}>
            <div className="rounded-lg bg-surface-container-low p-3 font-body-sm">
              <p className="font-medium text-on-surface">
                {RETURN_REASON_LABELS[request.reasonCategory] ??
                  request.reasonCategory}
              </p>
              <p className="text-secondary">
                {msg('Submitted')} {formatDateTime(request.createdAt)}
              </p>
              {request.customerNote && (
                <p className="mt-2 break-words text-on-surface italic">
                  “{request.customerNote}”
                </p>
              )}
            </div>
          </Section>

          <Section title={msg('Evidence ({0})', request.imageUrls.length)}>
            <div className="grid grid-cols-2 gap-2">
              {request.imageUrls.map((url, index) => (
                <a
                  key={`${index}-${url}`}
                  href={url}
                  target="_blank"
                  rel="noreferrer"
                >
                  <img
                    src={url}
                    alt={msg('Evidence photo {0}', index + 1)}
                    className="h-28 w-full rounded-lg bg-surface-container object-cover"
                  />
                </a>
              ))}
            </div>
          </Section>

          <Settlement request={request} />

          {request.staffNote && (
            <Section title={msg('Staff notes')}>
              <p className="font-body-sm break-words text-on-surface">
                {request.staffNote}
              </p>
            </Section>
          )}

          <Can
            perform={[
              'return:write',
              'return:approve',
              'return:receive',
              'return:refund',
            ]}
          >
            <ReturnActions
              key={`${request.id}-${request.status}`}
              detail={data}
            />
          </Can>
        </>
      )}
    </aside>
  );
};

const Section: React.FC<{ title: string; children: React.ReactNode }> = ({
  title,
  children,
}) => (
  <section className="space-y-2">
    <h3 className="font-label-sm tracking-wider text-secondary uppercase">
      {title}
    </h3>
    {children}
  </section>
);

interface ReturnedItemProps {
  item: ReturnItemDetail;
  inspected: boolean;
  restocked: boolean;
}

const ReturnedItem: React.FC<ReturnedItemProps> = ({
  item,
  inspected,
  restocked,
}) => (
  <div className="flex gap-3 rounded-lg bg-surface-container-low p-3 font-body-sm">
    {item.imageUrl && (
      <img
        src={item.imageUrl}
        alt=""
        className="h-16 w-14 shrink-0 rounded object-cover"
      />
    )}
    <div className="min-w-0">
      <p className="font-medium text-on-surface">
        {item.productName} × {item.quantity}
      </p>
      <p className="font-label-sm break-words text-secondary">
        {[
          item.sku,
          item.attributesSummary && variantLabel(item.attributesSummary),
        ]
          .filter(Boolean)
          .join(' · ')}
      </p>
      <p className="text-on-surface">{formatVND(item.unitPrice)}</p>
      <p className="text-secondary">
        {inspected ? msg('Inspection') : msg('Customer report')}:{' '}
        {RETURN_CONDITION_LABELS[item.itemCondition] ?? item.itemCondition}
        {inspected &&
          (restocked ? msg(' · Restocked') : msg(' · Not restocked'))}
      </p>
      {item.exchangeVariantId && (
        <p className="text-on-surface">
          {msg('Exchange for:')}{' '}
          {item.exchangeVariantAttributesSummary ||
            item.exchangeVariantSku ||
            msg('another variant')}
        </p>
      )}
    </div>
  </div>
);

const Settlement: React.FC<{ request: ReturnRequestDetail }> = ({
  request,
}) => (
  <Section title={msg('Payment')}>
    <div className="rounded-lg bg-surface-container-low p-3 font-body-sm">
      <p className="flex flex-wrap justify-between gap-2 font-medium text-on-surface">
        <span>
          {request.type === 'EXCHANGE' ? msg('Exchange') : msg('Refund')}
        </span>
        <ReturnAmount
          refundAmount={request.refundAmount}
          surchargeAmount={request.surchargeAmount}
        />
      </p>
      {request.refundStatus && (
        <p className="text-secondary">
          {RETURN_REFUND_STATUS_LABELS[request.refundStatus] ??
            request.refundStatus}
        </p>
      )}
      {request.refundAmount > 0 && request.bankAccountNumber && (
        <p className="mt-2 break-words text-on-surface">
          {request.bankName} · {request.bankAccountNumber}
          <br />
          {request.bankAccountHolder}
        </p>
      )}
    </div>
  </Section>
);
