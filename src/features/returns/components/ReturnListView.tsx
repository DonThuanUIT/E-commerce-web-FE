import { msg } from '../../../shared/i18n/language.ts';
import { localizeApiError } from '../../../shared/api/localizeApiError.ts';
import React, { useMemo, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { formatDateTime, formatVND } from '../../../shared/utils/formatters';
import { useMyReturnRequests } from '../hooks/useReturns';
import {
  getReturnStatusMeta,
  RETURN_REASON_LABELS,
  type ReturnRequestSummary,
} from '../types/returnType';
import { useStoreSettings } from '../../systemSettings';
import { ReturnDetailDialog } from './returnDetailDialog';
import { returnStatusTag } from './returnStatusTag';

interface ReturnLocationState {
  createdReturnId?: string;
  createdMessage?: string;
}

const TYPE_TABS = [
  { code: 'ALL', label: msg('All') },
  { code: 'REFUND', label: msg('Refund') },
  { code: 'EXCHANGE', label: msg('Exchange') },
];

/**
 * Customer Returns & Refunds list view (US-24).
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

  const filteredRequests = useMemo(() => {
    if (typeFilter === 'ALL') return requests;
    return requests.filter((req) => req.type.toUpperCase() === typeFilter);
  }, [requests, typeFilter]);

  return (
    <div>
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 pb-4">
        <div>
          <h1 className="shop-h1">{msg('Returns & refunds')}</h1>
          <p className="shop-sub pt-1">
            {msg('Track exchanges, returns and refunds.')}
          </p>
        </div>
        <Link
          to="/account/returns/new"
          className="shop-btn shop-btn-sm max-sm:w-full"
        >
          {msg('New return request')}
        </Link>
      </div>

      {/* Created Feedback Banner */}
      {routeState?.createdMessage && (
        <div role="status" className="shop-note mb-4">
          <p className="font-semibold">{routeState.createdMessage}</p>
          <p>{msg('Check the status below for updates.')}</p>
        </div>
      )}

      {/* Filter Tabs */}
      <div className="shop-tabs">
        {TYPE_TABS.map((tab) => (
          <button
            key={tab.code}
            type="button"
            aria-pressed={typeFilter === tab.code}
            onClick={() => setTypeFilter(tab.code)}
            className="shop-tab min-w-11"
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Loading */}
      {isLoading && (
        <div>
          {Array.from({ length: 3 }).map((_, idx) => (
            <div key={idx} className="border-b border-line py-6">
              <div className="shop-skeleton mb-2.5 h-4 w-45" />
              <div className="shop-skeleton mb-2.5 h-4 w-80 max-w-full" />
              <div className="shop-skeleton h-4 w-80 max-w-full" />
            </div>
          ))}
        </div>
      )}

      {/* Error */}
      {isError && (
        <div className="grid justify-items-start gap-3 pt-8">
          <p role="alert">
            {localizeApiError(error, msg('Could not load returns.'))}
          </p>
          <button type="button" onClick={() => refetch()} className="shop-btn">
            {msg('Retry')}
          </button>
        </div>
      )}

      {/* Empty State */}
      {!isLoading && !isError && filteredRequests.length === 0 && (
        <div className="grid max-w-130 justify-items-start gap-3 pt-8">
          <p className="font-semibold">
            {requests.length === 0
              ? msg('No returns yet')
              : msg('No matching requests.')}
          </p>
          <p>
            {msg(
              'If dissatisfied or the item is defective, submit a request within',
            )}{' '}
            {returnWindowDays} {msg('days of delivery.')}
          </p>
          <Link to="/account/returns/new" className="shop-btn">
            {msg('Submit return')}
          </Link>
          <Link to="/account/orders" className="shop-link">
            {msg('View orders')}
          </Link>
        </div>
      )}

      {/* Requests List */}
      {!isLoading && !isError && filteredRequests.length > 0 && (
        <ul>
          {filteredRequests.map((item: ReturnRequestSummary) => {
            const statusMeta = getReturnStatusMeta(item.status);
            const isExchange = item.type.toUpperCase() === 'EXCHANGE';

            return (
              <li
                key={item.id}
                className="flex flex-col justify-between gap-2 border-b border-line py-6 sm:flex-row sm:gap-6"
              >
                <div className="min-w-0">
                  <p className="flex flex-wrap items-center gap-3">
                    <span className={returnStatusTag(item.status)}>
                      {statusMeta.label}
                    </span>
                    <span className="font-semibold">
                      {isExchange ? msg('Exchange') : msg('Refund')}
                    </span>
                  </p>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {msg('Order:')}
                    <Link
                      to={`/account/orders/${item.orderId}`}
                      className="shop-link text-[15px]"
                    >
                      {item.orderCode}
                    </Link>
                  </div>
                  <p className="shop-sub">
                    {formatDateTime(item.createdAt)} · {item.totalItems}{' '}
                    {msg('products')}
                  </p>
                  <p className="shop-sub">
                    {msg('Reason:')}{' '}
                    {RETURN_REASON_LABELS[item.reasonCategory] ||
                      item.reasonCategory}
                  </p>
                </div>

                <div className="flex flex-none flex-col items-stretch gap-0.5 sm:items-end">
                  {item.refundAmount > 0 ? (
                    <>
                      <p className="shop-sub">
                        {item.status === 'COMPLETED'
                          ? msg('Refunded amount')
                          : msg('Estimated refund')}
                      </p>
                      <p className="shop-price text-ok">
                        {formatVND(item.refundAmount)}
                      </p>
                    </>
                  ) : item.surchargeAmount > 0 ? (
                    <>
                      <p className="shop-sub">
                        {msg('Exchange surcharge on delivery')}
                      </p>
                      <p className="shop-price">
                        {formatVND(item.surchargeAmount)}
                      </p>
                    </>
                  ) : (
                    <>
                      <p className="shop-sub">{msg('Value')}</p>
                      <p>{isExchange ? msg('Even exchange') : formatVND(0)}</p>
                    </>
                  )}
                  <button
                    type="button"
                    onClick={() => setSelectedReturnId(item.id)}
                    className="shop-btn shop-btn-outline shop-btn-sm mt-3"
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
        <ReturnDetailDialog
          returnId={selectedReturnId}
          onClose={() => setSelectedReturnId(null)}
        />
      )}
    </div>
  );
};
