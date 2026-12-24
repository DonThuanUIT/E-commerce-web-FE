import { variantLabel } from '../../../shared/i18n/labels.ts';
import { msg } from '../../../shared/i18n/language.ts';
import React from 'react';
import { Dialog } from '../../../shared/components/Dialog';
import { ProductImage } from '../../../shared/components/ProductImage';
import { formatDateTime, formatVND } from '../../../shared/utils/formatters';
import { useReturnRequestDetail } from '../hooks/useReturns';
import {
  getReturnStatusMeta,
  RETURN_CONDITION_LABELS,
  RETURN_REASON_LABELS,
  RETURN_REFUND_METHOD_LABELS,
  RETURN_REFUND_STATUS_LABELS,
} from '../types/returnType';
import { HTTP_URL_REGEX, isReturnEvidenceUrl } from '../utils/returnValidation';
import { returnStatusTag } from './returnStatusTag';

const factRow =
  'grid grid-cols-[128px_minmax(0,1fr)] gap-4 border-b border-line py-2.5 sm:grid-cols-[200px_minmax(0,1fr)]';
const heading = 'pt-6 pb-2 text-base font-semibold';

export const ReturnDetailDialog: React.FC<{
  returnId: string;
  onClose: () => void;
}> = ({ returnId, onClose }) => {
  const {
    data: detail,
    isLoading: detailLoading,
    isError: detailError,
    error: detailErrorObj,
  } = useReturnRequestDetail(returnId);

  return (
    <Dialog
      variant="wide"
      onClose={onClose}
      title={
        <>
          <span className="shop-sub block">{msg('Return details')}</span>
          {detail ? msg('Order {0}', detail.orderCode) : msg('Loading...')}
        </>
      }
    >
      {detailLoading && (
        <div className="space-y-3">
          <div className="shop-skeleton h-20" />
          <div className="shop-skeleton h-28" />
        </div>
      )}

      {detailError && (
        <p role="alert" className="shop-note shop-note-alert">
          {detailErrorObj instanceof Error
            ? detailErrorObj.message
            : msg('Could not load request.')}
        </p>
      )}

      {detail && (
        <div className="wrap-anywhere">
          {/* Summary Metadata */}
          <dl className="border-t border-line">
            <div className={factRow}>
              <dt className="text-ink-soft">{msg('Status')}</dt>
              <dd>
                <span className={returnStatusTag(detail.status)}>
                  {getReturnStatusMeta(detail.status).label}
                </span>
              </dd>
            </div>
            <div className={factRow}>
              <dt className="text-ink-soft">{msg('Method')}</dt>
              <dd>
                {detail.type.toUpperCase() === 'EXCHANGE'
                  ? msg('Exchange item')
                  : msg('Return & refund')}
              </dd>
            </div>
            <div className={factRow}>
              <dt className="text-ink-soft">{msg('Reason')}</dt>
              <dd>
                {RETURN_REASON_LABELS[detail.reasonCategory] ||
                  detail.reasonCategory}
              </dd>
            </div>
            <div className={factRow}>
              <dt className="text-ink-soft">{msg('Submitted')}</dt>
              <dd>{formatDateTime(detail.createdAt)}</dd>
            </div>
            <div className={factRow}>
              <dt className="text-ink-soft">{msg('Refund')}</dt>
              <dd className="font-semibold text-ok">
                {formatVND(detail.refundAmount)}
              </dd>
            </div>
            {detail.surchargeAmount > 0 && (
              <div className={factRow}>
                <dt className="text-ink-soft">{msg('Exchange surcharge')}</dt>
                <dd className="font-semibold">
                  {formatVND(detail.surchargeAmount)}
                </dd>
              </div>
            )}
            {detail.refundMethod && (
              <div className={factRow}>
                <dt className="text-ink-soft">{msg('Refund method')}</dt>
                <dd>
                  {RETURN_REFUND_METHOD_LABELS[detail.refundMethod] ||
                    detail.refundMethod}
                </dd>
              </div>
            )}
            {detail.refundStatus && (
              <div className={factRow}>
                <dt className="text-ink-soft">
                  {msg('Refund payment status')}
                </dt>
                <dd>
                  {RETURN_REFUND_STATUS_LABELS[detail.refundStatus] ||
                    detail.refundStatus}
                </dd>
              </div>
            )}
          </dl>

          {/* Return Items */}
          <h3 className={heading}>{msg('Requested items')}</h3>
          <ul className="space-y-4">
            {detail.items.map((item) => (
              <li key={item.id} className="flex gap-4">
                <ProductImage
                  src={item.imageUrl}
                  alt={item.productName}
                  className="h-32 w-24 flex-none bg-ground object-cover"
                />
                <div className="min-w-0">
                  <p className="font-medium">{item.productName}</p>
                  <p className="shop-sub">
                    SKU: {item.sku}
                    {item.attributesSummary
                      ? ` • ${variantLabel(item.attributesSummary)}`
                      : ''}
                  </p>
                  <p className="shop-sub">
                    {msg('Condition:')}{' '}
                    {RETURN_CONDITION_LABELS[item.itemCondition] ||
                      item.itemCondition}{' '}
                    {msg('• Qty:')} {item.quantity} ×{' '}
                    {formatVND(item.unitPrice)}
                  </p>
                  <p className="shop-price text-[17px]">
                    {formatVND(item.lineTotal)}
                  </p>
                  {item.exchangeVariantId && (
                    <p>
                      {msg('Replacement:')}{' '}
                      <span className="font-semibold">
                        {item.exchangeVariantSku || item.exchangeVariantId}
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
                    </p>
                  )}
                </div>
              </li>
            ))}
          </ul>

          {/* Bank Info */}
          {detail.bankName && (
            <>
              <h3 className={heading}>{msg('Refund account details')}</h3>
              <p>
                {detail.bankName} — {detail.bankAccountNumber}
              </p>
              <p className="shop-sub">
                {msg('Account holder:')} {detail.bankAccountHolder}
              </p>
            </>
          )}

          {/* Notes */}
          {detail.customerNote && (
            <>
              <h3 className={heading}>{msg('Your notes')}</h3>
              <p className="whitespace-pre-line">{detail.customerNote}</p>
            </>
          )}
          {detail.staffNote && (
            <>
              <h3 className={heading}>{msg('Store response')}</h3>
              <p className="shop-note whitespace-pre-line">
                {detail.staffNote}
              </p>
            </>
          )}

          {/* Proof Images */}
          {detail.imageUrls.length > 0 && (
            <>
              <h3 className={heading}>
                {msg('Submitted photos (')}
                {detail.imageUrls.length})
              </h3>
              <div className="flex flex-wrap gap-3">
                {detail.imageUrls
                  .filter(isReturnEvidenceUrl)
                  .map((url, idx) => (
                    <a
                      key={`${url}-${idx}`}
                      href={url}
                      target={HTTP_URL_REGEX.test(url) ? '_blank' : undefined}
                      download={HTTP_URL_REGEX.test(url) ? undefined : ''}
                      rel="noreferrer"
                    >
                      <img
                        src={url}
                        alt={msg('Evidence photo {0}', idx + 1)}
                        className="h-32 w-24 bg-ground object-cover"
                      />
                    </a>
                  ))}
              </div>
            </>
          )}
        </div>
      )}
    </Dialog>
  );
};
