import { msg } from '../../../shared/i18n/language.ts';
import React, { useState } from 'react';
import { AlertTriangle, X } from 'lucide-react';
import type { OrderSummary } from '../types/orderType';
import { validateCancelReason } from '../utils/orderValidation';

interface CancelOrderModalProps {
  isOpen: boolean;
  orderCode: string;
  paymentStatusCode?: string;
  grandTotal: number;
  isSubmitting: boolean;
  errorMessage?: string | null;
  onClose: () => void;
  onConfirm: (reason: string) => Promise<void>;
}

const SUGGESTED_REASONS = [
  msg('Wrong size or color'),
  msg('Change delivery address'),
  msg('No longer needed'),
  msg('Found a better option'),
];

export type CancelTargetOrder = Pick<
  OrderSummary,
  'id' | 'orderCode' | 'paymentStatus' | 'grandTotal'
>;

/**
 * Confirmation modal allowing customers to cancel PENDING or CONFIRMED orders (US-23).
 */
export const CancelOrderModal: React.FC<CancelOrderModalProps> = ({
  isOpen,
  orderCode,
  paymentStatusCode,
  isSubmitting,
  errorMessage,
  onClose,
  onConfirm,
}) => {
  const [reason, setReason] = useState('');
  const [validationError, setValidationError] = useState<string | null>(null);

  if (!isOpen) return null;

  const isPaid = paymentStatusCode?.toUpperCase() === 'PAID';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const err = validateCancelReason(reason);
    if (err) {
      setValidationError(err);
      return;
    }
    setValidationError(null);
    await onConfirm(reason.trim());
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-xs border border-line bg-white p-6 shadow-[0_16px_48px_rgb(36_18_26/0.16)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between border-b border-line pb-4">
          <div>
            <p className="text-[13px] font-semibold text-ink-soft">
              {msg('Confirm action')}
            </p>
            <h3 className="mt-0.5 text-lg font-semibold text-ink">
              {msg('Cancel order #')}
              {orderCode}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-xs p-1 text-ink-soft hover:bg-mist-light hover:text-ink"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          {isPaid && (
            <div className="flex items-start gap-2.5 rounded-xs border border-warn/40 bg-mist-light p-3 text-sm text-warn">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>
                {msg(
                  'This order is paid. Cancelling will release stock and create a refund request.',
                )}
              </span>
            </div>
          )}

          {errorMessage && (
            <div className="rounded-xs border border-danger/40 bg-mist-light p-3 text-sm text-danger">
              {errorMessage}
            </div>
          )}

          <div className="space-y-2">
            <p className="text-[13px] font-semibold text-ink-soft">
              {msg('Common reasons:')}
            </p>
            <div className="flex flex-wrap gap-2">
              {SUGGESTED_REASONS.map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => {
                    setReason(item);
                    setValidationError(null);
                  }}
                  className={`cursor-pointer rounded-xs border px-2.5 py-1 text-[13px] transition ${
                    reason === item
                      ? 'border-ink bg-wine text-white'
                      : 'border-line bg-mist-light text-ink hover:border-ink'
                  }`}
                >
                  {item}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="cancel-order-reason"
              className="block text-[13px] font-semibold text-ink-soft"
            >
              {msg('Cancellation reason *')}
            </label>
            <textarea
              id="cancel-order-reason"
              rows={3}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder={msg('Enter a reason (up to 500 characters)...')}
              className={`w-full rounded-xs border p-3 text-sm text-ink focus:outline-none ${
                validationError
                  ? 'border-danger'
                  : 'border-line focus:border-wine'
              }`}
            />
            {validationError && (
              <p className="text-sm text-danger">{validationError}</p>
            )}
          </div>

          <div className="flex justify-end gap-2 border-t border-line pt-4">
            <button
              type="button"
              disabled={isSubmitting}
              onClick={onClose}
              className="h-10 cursor-pointer rounded-xs border border-line bg-white px-4 text-sm font-medium text-ink hover:border-ink"
            >
              {msg('Close')}
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="h-10 cursor-pointer rounded-xs bg-danger px-5 text-sm font-semibold text-white transition hover:bg-danger/90 disabled:opacity-60"
            >
              {isSubmitting
                ? msg('Cancelling...')
                : msg('Confirm cancellation')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
