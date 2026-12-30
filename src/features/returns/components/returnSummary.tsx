import { msg } from '../../../shared/i18n/language.ts';
import React from 'react';
import { formatDateTime, formatVND } from '../../../shared/utils/formatters';
import type { OrderDetail } from '../../order/types/orderType';
import type { ReturnRequestType } from '../types/returnType';
import type { ExchangeFinancialEstimate } from '../utils/returnValidation';

interface ReturnSummaryProps {
  order: OrderDetail;
  type: ReturnRequestType;
  quantity: number;
  estimatedRefundAmount: number;
  exchangeEstimate: ExchangeFinancialEstimate | null;
  submitError: string | null;
  submitting: boolean;
  disabled: boolean;
}

const amountRow =
  'flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1';

/** What is about to be sent, the estimated money either way, and the submit button. */
export const ReturnSummary: React.FC<ReturnSummaryProps> = ({
  order,
  type,
  quantity,
  estimatedRefundAmount,
  exchangeEstimate,
  submitError,
  submitting,
  disabled,
}) => (
  <aside className="grid gap-4 bg-ground px-4 py-6 sm:p-7 min-[1101px]:sticky min-[1101px]:top-24">
    <h2 className="text-[22px] leading-[30px]">{msg('Request summary')}</h2>

    <dl>
      {[
        [msg('Order number'), order.orderCode],
        [msg('Order date'), formatDateTime(order.placedAt)],
        [msg('Method'), type === 'EXCHANGE' ? msg('Exchange') : msg('Refund')],
        [msg('Selected products'), `${quantity} ${msg('items')}`],
      ].map(([label, value]) => (
        <div key={label} className="flex justify-between gap-3 py-1">
          <dt className="text-ink-soft">{label}</dt>
          <dd className="min-w-0 text-right wrap-anywhere">{value}</dd>
        </div>
      ))}
    </dl>

    <div className="border-t border-line pt-4">
      {type === 'REFUND' ? (
        <div className="space-y-1">
          <p className={amountRow}>
            <span>{msg('Estimated refund')}</span>
            <span className="shop-price text-2xl">
              {formatVND(estimatedRefundAmount)}
            </span>
          </p>
          {order.pricing.discountTotal > 0 && estimatedRefundAmount > 0 && (
            <p className="shop-sub">
              {msg('Proportional order discount has been deducted.')}
            </p>
          )}
        </div>
      ) : exchangeEstimate && exchangeEstimate.knownPricesForAllItems ? (
        <div className="space-y-2">
          {exchangeEstimate.refundAmount > 0 && (
            <p className={amountRow}>
              <span>{msg('Refund difference')}</span>
              <span className="shop-price text-2xl">
                {formatVND(exchangeEstimate.refundAmount)}
              </span>
            </p>
          )}
          {order.pricing.discountTotal > 0 &&
            exchangeEstimate.refundAmount > 0 && (
              <p className="shop-sub">
                {msg('Proportional order discount has been deducted.')}
              </p>
            )}
          {exchangeEstimate.surchargeAmount > 0 && (
            <p className={amountRow}>
              <span>{msg('Surcharge on delivery')}</span>
              <span className="shop-price text-2xl">
                {formatVND(exchangeEstimate.surchargeAmount)}
              </span>
            </p>
          )}
          {exchangeEstimate.refundAmount === 0 &&
            exchangeEstimate.surchargeAmount === 0 && (
              <p className={amountRow}>
                <span>{msg('Difference')}</span>
                <span className="font-semibold">{msg('Even exchange')}</span>
              </p>
            )}
        </div>
      ) : (
        <p className="shop-sub">
          {msg(
            'The refund or surcharge will be calculated from replacement prices at submission.',
          )}
        </p>
      )}
    </div>

    {submitError && (
      <p role="alert" className="shop-note shop-note-alert">
        {submitError}
      </p>
    )}

    <button type="submit" disabled={disabled} className="shop-btn">
      {submitting ? msg('Submitting...') : msg('Submit return')}
    </button>

    <p className="shop-sub">
      {msg(
        'Only delivered orders within the return period qualify. Do not exceed purchased quantities.',
      )}
    </p>
  </aside>
);
