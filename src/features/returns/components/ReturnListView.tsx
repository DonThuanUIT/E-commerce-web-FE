import { variantLabel } from '../../../shared/i18n/labels.ts';
import { msg } from '../../../shared/i18n/language.ts';
import React, { useMemo, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { CheckCircle2, Plus, RefreshCw, X } from 'lucide-react';
import {
  StatusMark,
  type StatusTone,
} from '../../../shared/components/statusMark';
import { formatDateTime, formatVND } from '../../../shared/utils/formatters';
import {
  useMyReturnRequests,
  useReturnRequestDetail,
} from '../hooks/useReturns';
import {
  getReturnStatusMeta,
  RETURN_CONDITION_LABELS,
  RETURN_REASON_LABELS,
  RETURN_REFUND_METHOD_LABELS,
  RETURN_REFUND_STATUS_LABELS,
  type ReturnRequestSummary,
} from '../types/returnType';
import { useStoreSettings } from '../../systemSettings';
import { HTTP_URL_REGEX, isReturnEvidenceUrl } from '../utils/returnValidation';
import { ProductImage } from '../../../shared/components/ProductImage';

interface ReturnLocationState {
  createdReturnId?: string;
  createdMessage?: string;
}

const TYPE_TABS = [
  { code: 'ALL', label: msg('All') },
  { code: 'REFUND', label: msg('Refund') },
  { code: 'EXCHANGE', label: msg('Exchange') },
];

const STATUS_TONES: Record<string, StatusTone> = {
  REQUESTED: 'neutral',
  APPROVED: 'info',
  RECEIVED: 'info',
  COMPLETED: 'ok',
  REJECTED: 'danger',
  CANCELLED: 'danger',
};

function ReturnStatus({ status }: { status: string }) {
  const code = status?.toUpperCase() || '';
  return (
    <StatusMark
      tone={STATUS_TONES[code] ?? 'neutral'}
      hollow={['REQUESTED', 'REJECTED', 'CANCELLED'].includes(code)}
    >
      {getReturnStatusMeta(status).label}
    </StatusMark>
  );
}

/**
 * Customer Returns & Refunds list view + detail modal (US-24).
 */
export const ReturnListView: React.FC = () => {
  const location = useLocation();
  const routeState = (location.state as ReturnLocationState | null) ?? null;
  const returnWindowDays = useStoreSettings().data?.returnWindowDays ?? 14;

  const {
    data: requests = [],
    isLoading,
    isError,
    error,
    refetch,
  } = useMyReturnRequests();

  const [typeFilter, setTypeFilter] = useState('ALL');
  const [selectedReturnId, setSelectedReturnId] = useState<string | null>(null);

  const {
    data: detail,
    isLoading: detailLoading,
    isError: detailError,
    error: detailErrorObj,
  } = useReturnRequestDetail(selectedReturnId);

  const filteredRequests = useMemo(() => {
    if (typeFilter === 'ALL') return requests;
    return requests.filter((req) => req.type.toUpperCase() === typeFilter);
  }, [requests, typeFilter]);

  return (
    <div>
      {/* Header */}
      <div className="flex flex-col gap-4 pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="type-h1">{msg('Returns & refunds')}</h1>
          <p className="mt-2 text-ink-soft">
            {msg('Track exchanges, returns and refunds.')}
          </p>
        </div>

        <Link to="/account/returns/new" className="btn btn-primary">
          <Plus aria-hidden="true" className="size-4" />
          {msg('New return request')}
        </Link>
      </div>

      {/* Created Feedback Banner */}
      {routeState?.createdMessage && (
        <div className="notice mb-6 flex items-start gap-2.5 text-ok">
          <CheckCircle2 className="mt-0.5 size-4 shrink-0" />
          <div>
            <p className="font-semibold">{routeState.createdMessage}</p>
            <p className="mt-1 text-sm">
              {msg('Check the status below for updates.')}
            </p>
          </div>
        </div>
      )}

      {/* Filter Tabs */}
      <div
        role="group"
        aria-label={msg('Filter by request type')}
        className="flex flex-wrap gap-x-6 border-b border-ink"
      >
        {TYPE_TABS.map((tab) => {
          const active = typeFilter === tab.code;
          return (
            <button
              key={tab.code}
              type="button"
              aria-pressed={active}
              onClick={() => setTypeFilter(tab.code)}
              className="min-h-11 min-w-11 cursor-pointer border-b-3 border-transparent text-sm font-medium whitespace-nowrap text-ink-soft -outline-offset-2 hover:text-ink aria-pressed:border-wine aria-pressed:font-semibold aria-pressed:text-ink"
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Loading */}
      {isLoading && (
        <div className="space-y-4 py-6">
          {Array.from({ length: 3 }).map((_, idx) => (
            <div key={idx} className="h-24 animate-pulse bg-mist-light" />
          ))}
        </div>
      )}

      {/* Error */}
      {isError && (
        <div className="notice mt-6 text-danger">
          <p>
            {error instanceof Error
              ? error.message
              : msg('Could not load returns.')}
          </p>
          <button
            type="button"
            onClick={() => refetch()}
            className="btn-text mt-2 inline-flex cursor-pointer items-center gap-2"
          >
            <RefreshCw aria-hidden="true" className="size-4" />
            {msg('Retry')}
          </button>
        </div>
      )}

      {/* Empty State */}
      {!isLoading && !isError && filteredRequests.length === 0 && (
        <div className="py-12">
          <p className="type-h3">
            {requests.length === 0
              ? msg('No returns yet')
              : msg('No matching requests.')}
          </p>
          <p className="mt-2 text-ink-soft">
            {msg(
              'If dissatisfied or the item is defective, submit a request within',
            )}{' '}
            {returnWindowDays} {msg('days of delivery.')}
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link to="/account/returns/new" className="btn btn-primary">
              {msg('Submit return')}
            </Link>
            <Link to="/account/orders" className="btn btn-outline">
              {msg('View orders')}
            </Link>
          </div>
        </div>
      )}

      {/* Requests List */}
      {!isLoading && !isError && filteredRequests.length > 0 && (
        <ul>
          {filteredRequests.map((item: ReturnRequestSummary) => {
            const isExchange = item.type.toUpperCase() === 'EXCHANGE';

            return (
              <li
                key={item.id}
                className="grid gap-3 border-b border-line py-6 xl:grid-cols-[minmax(0,1fr)_200px_160px] xl:gap-6"
              >
                <div className="min-w-0">
                  <p className="font-semibold">
                    {msg('Order:')}{' '}
                    <Link
                      to={`/account/orders/${item.orderId}`}
                      className="type-num break-all underline underline-offset-4 hover:text-wine"
                    >
                      {item.orderCode}
                    </Link>
                  </p>
                  <p className="mt-1 text-sm text-ink-soft">
                    {formatDateTime(item.createdAt)}
                  </p>
                  <p className="mt-1 text-sm text-ink-soft">
                    {msg('Reason:')}{' '}
                    <span className="text-ink">
                      {RETURN_REASON_LABELS[item.reasonCategory] ||
                        item.reasonCategory}
                    </span>
                    , {item.totalItems} {msg('products')}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 xl:flex-col xl:items-start">
                  <ReturnStatus status={item.status} />
                  <span className="text-sm text-ink-soft">
                    {isExchange ? msg('Exchange') : msg('Refund')}
                  </span>
                </div>

                <div className="flex items-end justify-between gap-4 xl:flex-col xl:items-end xl:justify-start xl:gap-1">
                  <div className="xl:text-right">
                    {item.refundAmount > 0 ? (
                      <>
                        <p className="text-sm text-ink-soft">
                          {msg('Estimated refund')}
                        </p>
                        <p className="type-num text-lg font-semibold text-ok">
                          {formatVND(item.refundAmount)}
                        </p>
                      </>
                    ) : item.surchargeAmount > 0 ? (
                      <>
                        <p className="text-sm text-ink-soft">
                          {msg('Exchange surcharge on delivery')}
                        </p>
                        <p className="type-num text-lg font-semibold">
                          {formatVND(item.surchargeAmount)}
                        </p>
                      </>
                    ) : (
                      <>
                        <p className="text-sm text-ink-soft">{msg('Value')}</p>
                        <p className="type-num font-semibold">
                          {isExchange ? msg('Even exchange') : formatVND(0)}
                        </p>
                      </>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => setSelectedReturnId(item.id)}
                    className="btn-text cursor-pointer text-sm"
                  >
                    {msg('View details')}
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {/* Detail Modal */}
      {selectedReturnId && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="return-detail-title"
          className="dialog-scrim fixed inset-0 z-50 flex items-center justify-center p-4"
        >
          <div className="dialog-panel max-h-[90vh] w-full max-w-3xl overflow-y-auto p-5 sm:p-8">
            <div className="flex items-start justify-between gap-4 border-b border-line pb-4">
              <div className="min-w-0">
                <p className="text-sm text-ink-soft">{msg('Return details')}</p>
                <h2
                  id="return-detail-title"
                  className="type-h3 mt-1 break-words"
                >
                  {detail
                    ? msg('Order {0}', detail.orderCode)
                    : msg('Loading…')}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedReturnId(null)}
                aria-label={msg('Close details')}
                className="btn-icon"
              >
                <X aria-hidden="true" className="size-5" />
              </button>
            </div>

            {detailLoading && (
              <div className="space-y-3 py-6">
                <div className="h-20 animate-pulse bg-mist-light" />
                <div className="h-28 animate-pulse bg-mist-light" />
              </div>
            )}

            {detailError && (
              <div className="notice mt-4 text-danger">
                {detailErrorObj instanceof Error
                  ? detailErrorObj.message
                  : msg('Could not load request.')}
              </div>
            )}

            {detail && (
              <div className="mt-5 space-y-6">
                {/* Summary Metadata */}
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5 text-sm">
                    <p className="flex items-center gap-2 text-ink-soft">
                      {msg('Status:')}
                      <ReturnStatus status={detail.status} />
                    </p>
                    <p className="text-ink-soft">
                      {msg('Method:')}{' '}
                      <span className="font-medium text-ink">
                        {detail.type.toUpperCase() === 'EXCHANGE'
                          ? msg('Exchange item')
                          : msg('Return & refund')}
                      </span>
                    </p>
                    <p className="text-ink-soft">
                      {msg('Reason:')}{' '}
                      <span className="font-medium text-ink">
                        {RETURN_REASON_LABELS[detail.reasonCategory] ||
                          detail.reasonCategory}
                      </span>
                    </p>
                    <p className="text-ink-soft">
                      {msg('Submitted:')}{' '}
                      <span className="text-ink">
                        {formatDateTime(detail.createdAt)}
                      </span>
                    </p>
                  </div>

                  <div className="space-y-1.5 text-sm">
                    <p className="text-ink-soft">
                      {msg('Refund:')}{' '}
                      <span className="font-semibold text-ok">
                        {formatVND(detail.refundAmount)}
                      </span>
                    </p>
                    {detail.surchargeAmount > 0 && (
                      <p className="text-ink-soft">
                        {msg('Exchange surcharge:')}{' '}
                        <span className="font-semibold text-ink">
                          {formatVND(detail.surchargeAmount)}
                        </span>
                      </p>
                    )}
                    {detail.refundMethod && (
                      <p className="text-ink-soft">
                        {msg('Method:')}{' '}
                        <span className="font-medium text-ink">
                          {RETURN_REFUND_METHOD_LABELS[detail.refundMethod] ||
                            detail.refundMethod}
                        </span>
                      </p>
                    )}
                    {detail.refundStatus && (
                      <p className="text-ink-soft">
                        {msg('Payment status:')}{' '}
                        <span className="font-medium text-ink">
                          {RETURN_REFUND_STATUS_LABELS[detail.refundStatus] ||
                            detail.refundStatus}
                        </span>
                      </p>
                    )}
                  </div>
                </div>

                {/* Bank Info */}
                {detail.bankName && (
                  <div className="border-t border-line pt-4 text-sm">
                    <p className="font-semibold text-ink-soft">
                      {msg('Refund account details')}
                    </p>
                    <p className="mt-2 font-medium text-ink">
                      {detail.bankName}, {detail.bankAccountNumber}
                    </p>
                    <p className="mt-0.5 text-ink-soft">
                      {msg('Account holder:')} {detail.bankAccountHolder}
                    </p>
                  </div>
                )}

                {/* Notes */}
                {(detail.customerNote || detail.staffNote) && (
                  <div className="grid gap-4 border-t border-line pt-4 sm:grid-cols-2">
                    {detail.customerNote && (
                      <div className="text-sm">
                        <p className="font-semibold text-ink">
                          {msg('Your notes')}
                        </p>
                        <p className="mt-1 whitespace-pre-line text-ink-soft">
                          {detail.customerNote}
                        </p>
                      </div>
                    )}
                    {detail.staffNote && (
                      <div className="notice text-sm text-info">
                        <p className="font-semibold">{msg('Store response')}</p>
                        <p className="mt-1 whitespace-pre-line">
                          {detail.staffNote}
                        </p>
                      </div>
                    )}
                  </div>
                )}

                {/* Return Items */}
                <div>
                  <h3 className="border-t border-line pt-4 font-semibold">
                    {msg('Requested items')}
                  </h3>
                  <div className="divide-y divide-line">
                    {detail.items.map((item) => (
                      <div key={item.id} className="space-y-2 py-4">
                        <div className="flex gap-3">
                          <ProductImage
                            src={item.imageUrl}
                            alt={item.productName}
                            className="aspect-4/5 w-14 shrink-0 self-start bg-mist object-cover"
                          />
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-medium text-ink">
                              {item.productName}
                            </p>
                            <p className="mt-0.5 text-sm text-ink-soft">
                              SKU: <span className="type-num">{item.sku}</span>
                              {item.attributesSummary
                                ? `, ${variantLabel(item.attributesSummary)}`
                                : ''}
                            </p>
                            <p className="mt-1 text-sm text-ink-soft">
                              {msg('Condition:')}{' '}
                              <span className="font-medium text-ink">
                                {RETURN_CONDITION_LABELS[item.itemCondition] ||
                                  item.itemCondition}
                              </span>{' '}
                              {msg('• Qty:')} {item.quantity} ×{' '}
                              {formatVND(item.unitPrice)}
                            </p>
                          </div>
                          <div className="text-right text-sm font-medium text-ink">
                            {formatVND(item.lineTotal)}
                          </div>
                        </div>

                        {item.exchangeVariantId && (
                          <div className="text-sm text-info">
                            {msg('Replacement:')}{' '}
                            <span className="font-semibold">
                              {item.exchangeVariantSku ||
                                item.exchangeVariantId}
                            </span>
                            {item.exchangeVariantAttributesSummary
                              ? ` (${item.exchangeVariantAttributesSummary})`
                              : ''}
                            {typeof item.exchangeUnitPrice === 'number'
                              ? msg(
                                  ', new price: {0}',
                                  formatVND(item.exchangeUnitPrice),
                                )
                              : ''}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Proof Images */}
                {detail.imageUrls.length > 0 && (
                  <div>
                    <h3 className="mb-3 font-semibold">
                      {msg('Submitted photos (')}
                      {detail.imageUrls.length})
                    </h3>
                    <div className="grid grid-cols-3 gap-3 sm:grid-cols-5">
                      {detail.imageUrls
                        .filter(isReturnEvidenceUrl)
                        .map((url, idx) => (
                          <a
                            key={`${url}-${idx}`}
                            href={url}
                            target={
                              HTTP_URL_REGEX.test(url) ? '_blank' : undefined
                            }
                            download={HTTP_URL_REGEX.test(url) ? undefined : ''}
                            rel="noreferrer"
                            className="group block overflow-hidden rounded-xs bg-mist"
                          >
                            <img
                              src={url}
                              alt={msg('Evidence photo {0}', idx + 1)}
                              className="aspect-square w-full object-cover transition group-hover:scale-105"
                            />
                          </a>
                        ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
