import { variantLabel } from '../../../shared/i18n/labels.ts';
import { msg } from '../../../shared/i18n/language.ts';
import React, { useMemo, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { CheckCircle2, Eye, Plus, RefreshCw, RotateCcw, X } from 'lucide-react';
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

const FALLBACK_IMAGE =
  'https://images.unsplash.com/photo-1581655353564-df123a1eb820?auto=format&fit=crop&w=400&q=80';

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
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#eaeaea] pb-5">
        <div>
          <p className="text-[11px] font-semibold tracking-[0.08em] text-[#71717a] uppercase">
            {msg('AFTER-SALES SUPPORT')}
          </p>
          <h1 className="mt-1 text-2xl font-medium tracking-tight text-black">
            {msg('Returns & refunds')}
          </h1>
          <p className="mt-1 text-xs text-[#71717a]">
            {msg('Track exchanges, returns and refunds.')}
          </p>
        </div>

        <Link
          to="/account/returns/new"
          className="inline-flex h-10 items-center gap-2 rounded-md bg-black px-5 text-xs font-medium tracking-[0.06em] text-white uppercase transition hover:bg-[#222222]"
        >
          <Plus className="h-3.5 w-3.5" />
          {msg('New return request')}
        </Link>
      </div>

      {/* Created Feedback Banner */}
      {routeState?.createdMessage && (
        <div className="flex items-start gap-2.5 rounded-md border border-emerald-200 bg-emerald-50 p-4 text-xs text-emerald-900">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
          <div>
            <p className="font-semibold">{routeState.createdMessage}</p>
            <p className="mt-1 text-[11px] text-emerald-800">
              {msg('Check the status below for updates.')}
            </p>
          </div>
        </div>
      )}

      {/* Filter Tabs */}
      <div className="flex flex-wrap gap-2">
        {TYPE_TABS.map((tab) => {
          const active = typeFilter === tab.code;
          return (
            <button
              key={tab.code}
              type="button"
              onClick={() => setTypeFilter(tab.code)}
              className={`rounded-md border px-3.5 py-2 text-xs font-medium transition ${
                active
                  ? 'border-black bg-black text-white'
                  : 'border-[#eaeaea] bg-white text-[#52525b] hover:border-black hover:text-black'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Loading */}
      {isLoading && (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, idx) => (
            <div
              key={idx}
              className="h-28 animate-pulse rounded-md border border-[#eaeaea] bg-[#fafafa]"
            />
          ))}
        </div>
      )}

      {/* Error */}
      {isError && (
        <div className="rounded-md border border-rose-200 bg-rose-50 p-6 text-center">
          <p className="text-sm font-medium text-rose-700">
            {error instanceof Error
              ? error.message
              : msg('Could not load returns.')}
          </p>
          <button
            type="button"
            onClick={() => refetch()}
            className="mt-4 inline-flex items-center gap-2 rounded-md border border-black bg-white px-4 py-2 text-xs font-medium text-black hover:bg-[#fafafa]"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            {msg('Retry')}
          </button>
        </div>
      )}

      {/* Empty State */}
      {!isLoading && !isError && filteredRequests.length === 0 && (
        <div className="rounded-md border border-[#eaeaea] bg-[#fafafa] px-6 py-16 text-center">
          <RotateCcw className="mx-auto h-9 w-9 text-[#a1a1aa]" />
          <p className="mt-4 text-sm font-medium text-black">
            {requests.length === 0
              ? msg('No returns yet')
              : msg('No matching requests.')}
          </p>
          <p className="mt-1 text-xs text-[#71717a]">
            {msg(
              'If dissatisfied or the item is defective, submit a request within',
            )}{' '}
            {returnWindowDays} {msg('days of delivery.')}
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link
              to="/account/returns/new"
              className="inline-flex h-10 items-center rounded-md bg-black px-5 text-xs font-medium tracking-[0.06em] text-white uppercase hover:bg-[#222222]"
            >
              {msg('Submit return')}
            </Link>
            <Link
              to="/account/orders"
              className="inline-flex h-10 items-center rounded-md border border-[#eaeaea] bg-white px-5 text-xs font-medium text-black hover:border-black"
            >
              {msg('View orders')}
            </Link>
          </div>
        </div>
      )}

      {/* Requests List */}
      {!isLoading && !isError && filteredRequests.length > 0 && (
        <div className="space-y-3">
          {filteredRequests.map((item: ReturnRequestSummary) => {
            const statusMeta = getReturnStatusMeta(item.status);
            const isExchange = item.type.toUpperCase() === 'EXCHANGE';

            return (
              <div
                key={item.id}
                className="flex flex-col justify-between gap-4 rounded-md border border-[#eaeaea] bg-white p-5 sm:flex-row sm:items-center"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded border border-[#eaeaea] bg-[#fafafa] px-2 py-0.5 text-[11px] font-semibold text-black uppercase">
                      {isExchange ? msg('Exchange') : msg('Refund')}
                    </span>
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${statusMeta.badgeClass}`}
                    >
                      {statusMeta.label}
                    </span>
                    <span className="text-xs text-[#71717a]">
                      • {formatDateTime(item.createdAt)}
                    </span>
                  </div>

                  <p className="text-sm font-medium text-black">
                    {msg('Order:')}{' '}
                    <Link
                      to={`/account/orders/${item.orderId}`}
                      className="underline underline-offset-4 hover:text-[#52525b]"
                    >
                      {item.orderCode}
                    </Link>
                  </p>

                  <p className="text-xs text-[#52525b]">
                    {msg('Reason:')}{' '}
                    <span className="font-medium text-black">
                      {RETURN_REASON_LABELS[item.reasonCategory] ||
                        item.reasonCategory}
                    </span>{' '}
                    • {item.totalItems} {msg('products')}
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#eaeaea] pt-3 sm:justify-end sm:border-t-0 sm:pt-0">
                  <div className="text-left sm:text-right">
                    {item.refundAmount > 0 ? (
                      <>
                        <p className="text-[11px] text-[#71717a]">
                          {msg('Estimated refund')}
                        </p>
                        <p className="text-sm font-semibold text-emerald-700">
                          {formatVND(item.refundAmount)}
                        </p>
                      </>
                    ) : item.surchargeAmount > 0 ? (
                      <>
                        <p className="text-[11px] text-[#71717a]">
                          {msg('Exchange surcharge on delivery')}
                        </p>
                        <p className="text-sm font-semibold text-black">
                          {formatVND(item.surchargeAmount)}
                        </p>
                      </>
                    ) : (
                      <>
                        <p className="text-[11px] text-[#71717a]">
                          {msg('Value')}
                        </p>
                        <p className="text-xs font-medium text-black">
                          {isExchange ? msg('Even exchange') : formatVND(0)}
                        </p>
                      </>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => setSelectedReturnId(item.id)}
                    className="inline-flex h-9 items-center gap-1.5 rounded-md border border-[#eaeaea] bg-white px-3.5 text-xs font-medium text-black transition hover:border-black"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    {msg('View details')}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Detail Modal */}
      {selectedReturnId && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]"
        >
          <div className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-md border border-[#eaeaea] bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between gap-4 border-b border-[#eaeaea] pb-4">
              <div>
                <p className="text-[11px] font-semibold tracking-[0.08em] text-[#71717a] uppercase">
                  {msg('RETURN DETAILS')}
                </p>
                <h2 className="mt-1 text-lg font-medium text-black">
                  {detail
                    ? msg('Order {0}', detail.orderCode)
                    : msg('Loading...')}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedReturnId(null)}
                aria-label={msg('Close details')}
                className="rounded p-1 text-[#71717a] hover:bg-[#fafafa] hover:text-black"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {detailLoading && (
              <div className="space-y-3 py-6">
                <div className="h-20 animate-pulse rounded bg-[#fafafa]" />
                <div className="h-28 animate-pulse rounded bg-[#fafafa]" />
              </div>
            )}

            {detailError && (
              <div className="mt-4 rounded border border-rose-200 bg-rose-50 p-4 text-xs text-rose-700">
                {detailErrorObj instanceof Error
                  ? detailErrorObj.message
                  : msg('Could not load request.')}
              </div>
            )}

            {detail && (
              <div className="mt-5 space-y-6">
                {/* Summary Metadata */}
                <div className="grid gap-4 rounded-md border border-[#eaeaea] bg-[#fafafa] p-4 sm:grid-cols-2">
                  <div className="space-y-1.5 text-xs">
                    <p className="text-[#71717a]">
                      {msg('Status:')}{' '}
                      <span
                        className={`ml-1 inline-block rounded-full border px-2 py-0.5 text-[11px] font-medium ${
                          getReturnStatusMeta(detail.status).badgeClass
                        }`}
                      >
                        {getReturnStatusMeta(detail.status).label}
                      </span>
                    </p>
                    <p className="text-[#71717a]">
                      {msg('Method:')}{' '}
                      <span className="font-medium text-black">
                        {detail.type.toUpperCase() === 'EXCHANGE'
                          ? msg('Exchange item')
                          : msg('Return & refund')}
                      </span>
                    </p>
                    <p className="text-[#71717a]">
                      {msg('Reason:')}{' '}
                      <span className="font-medium text-black">
                        {RETURN_REASON_LABELS[detail.reasonCategory] ||
                          detail.reasonCategory}
                      </span>
                    </p>
                    <p className="text-[#71717a]">
                      {msg('Submitted:')}{' '}
                      <span className="text-black">
                        {formatDateTime(detail.createdAt)}
                      </span>
                    </p>
                  </div>

                  <div className="space-y-1.5 text-xs">
                    <p className="text-[#71717a]">
                      {msg('Refund:')}{' '}
                      <span className="font-semibold text-emerald-700">
                        {formatVND(detail.refundAmount)}
                      </span>
                    </p>
                    {detail.surchargeAmount > 0 && (
                      <p className="text-[#71717a]">
                        {msg('Exchange surcharge:')}{' '}
                        <span className="font-semibold text-black">
                          {formatVND(detail.surchargeAmount)}
                        </span>
                      </p>
                    )}
                    {detail.refundMethod && (
                      <p className="text-[#71717a]">
                        {msg('Method:')}{' '}
                        <span className="font-medium text-black">
                          {RETURN_REFUND_METHOD_LABELS[detail.refundMethod] ||
                            detail.refundMethod}
                        </span>
                      </p>
                    )}
                    {detail.refundStatus && (
                      <p className="text-[#71717a]">
                        {msg('Payment status:')}{' '}
                        <span className="font-medium text-black">
                          {RETURN_REFUND_STATUS_LABELS[detail.refundStatus] ||
                            detail.refundStatus}
                        </span>
                      </p>
                    )}
                  </div>
                </div>

                {/* Bank Info */}
                {detail.bankName && (
                  <div className="rounded-md border border-[#eaeaea] p-4 text-xs">
                    <p className="font-semibold tracking-[0.06em] text-[#71717a] uppercase">
                      {msg('Refund account details')}
                    </p>
                    <p className="mt-2 font-medium text-black">
                      {detail.bankName} — {detail.bankAccountNumber}
                    </p>
                    <p className="mt-0.5 text-[#52525b]">
                      {msg('Account holder:')} {detail.bankAccountHolder}
                    </p>
                  </div>
                )}

                {/* Notes */}
                {(detail.customerNote || detail.staffNote) && (
                  <div className="grid gap-3 sm:grid-cols-2">
                    {detail.customerNote && (
                      <div className="rounded-md border border-[#eaeaea] p-3.5 text-xs">
                        <p className="font-semibold text-black">
                          {msg('Your notes')}
                        </p>
                        <p className="mt-1 whitespace-pre-line text-[#52525b]">
                          {detail.customerNote}
                        </p>
                      </div>
                    )}
                    {detail.staffNote && (
                      <div className="rounded-md border border-blue-200 bg-blue-50/70 p-3.5 text-xs">
                        <p className="font-semibold text-blue-900">
                          {msg('Store response')}
                        </p>
                        <p className="mt-1 whitespace-pre-line text-blue-800">
                          {detail.staffNote}
                        </p>
                      </div>
                    )}
                  </div>
                )}

                {/* Return Items */}
                <div>
                  <h3 className="mb-3 text-xs font-semibold tracking-[0.06em] text-[#71717a] uppercase">
                    {msg('Requested items')}
                  </h3>
                  <div className="divide-y divide-[#eaeaea] rounded-md border border-[#eaeaea]">
                    {detail.items.map((item) => (
                      <div key={item.id} className="space-y-2 p-4">
                        <div className="flex gap-3">
                          <img
                            src={item.imageUrl || FALLBACK_IMAGE}
                            alt={item.productName}
                            className="h-14 w-12 shrink-0 rounded bg-[#fafafa] object-cover"
                          />
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-medium text-black">
                              {item.productName}
                            </p>
                            <p className="mt-0.5 text-xs text-[#71717a]">
                              SKU: {item.sku}
                              {item.attributesSummary
                                ? ` • ${variantLabel(item.attributesSummary)}`
                                : ''}
                            </p>
                            <p className="mt-1 text-xs text-[#52525b]">
                              {msg('Condition:')}{' '}
                              <span className="font-medium text-black">
                                {RETURN_CONDITION_LABELS[item.itemCondition] ||
                                  item.itemCondition}
                              </span>{' '}
                              {msg('• Qty:')} {item.quantity} ×{' '}
                              {formatVND(item.unitPrice)}
                            </p>
                          </div>
                          <div className="text-right text-sm font-medium text-black">
                            {formatVND(item.lineTotal)}
                          </div>
                        </div>

                        {item.exchangeVariantId && (
                          <div className="rounded border border-blue-200 bg-blue-50/60 px-3 py-2 text-xs text-blue-950">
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
                                  ' — New price: {0}',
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
                    <h3 className="mb-3 text-xs font-semibold tracking-[0.06em] text-[#71717a] uppercase">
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
                            className="group block overflow-hidden rounded border border-[#eaeaea] bg-[#fafafa]"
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
