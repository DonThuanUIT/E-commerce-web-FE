import { msg } from '../../../shared/i18n/language.ts';
import React, { useState } from 'react';
import { X } from 'lucide-react';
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
      className="dialog-scrim fixed inset-0 z-50 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="cancel-order-title"
        className="dialog-panel max-h-full w-full max-w-lg overflow-y-auto p-5 sm:p-8"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <h3 id="cancel-order-title" className="type-h3 wrap-anywhere">
              {msg('Cancel order #')}
              {orderCode}
            </h3>
            <p className="pt-1 text-ink-soft">
              {msg('This cannot be undone.')}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={msg('Close dialog')}
            className="btn-icon -mt-2 -mr-2"
          >
            <X aria-hidden="true" className="size-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="grid gap-5 pt-5">
          {isPaid && (
            <p className="notice text-warn">
              {msg(
                'This order is paid. Cancelling will release stock and create a refund request.',
              )}
            </p>
          )}

          {errorMessage && (
            <p role="alert" className="notice text-danger">
              {errorMessage}
            </p>
          )}

          <div>
            <p className="pb-2 text-sm font-semibold">
              {msg('Common reasons:')}
            </p>
            <div className="flex flex-wrap gap-2">
              {SUGGESTED_REASONS.map((item) => (
                <button
                  key={item}
                  type="button"
                  aria-pressed={reason === item}
                  onClick={() => {
                    setReason(item);
                    setValidationError(null);
                  }}
                  className="min-h-11 cursor-pointer rounded-xs border border-field px-3.5 text-left text-sm hover:bg-mist-light aria-pressed:border-wine aria-pressed:bg-wine aria-pressed:text-white"
                >
                  {item}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label htmlFor="cancel-order-reason" className="field-label">
              {msg('Cancellation reason *')}
            </label>
            <textarea
              id="cancel-order-reason"
              rows={3}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder={msg('Enter a reason (up to 500 characters)...')}
              aria-invalid={Boolean(validationError)}
              aria-describedby="cancel-order-reason-error"
              className="field"
            />
            <p
              id="cancel-order-reason-error"
              role="alert"
              className="field-error empty:hidden"
            >
              {validationError}
            </p>
          </div>

          <div className="flex flex-wrap justify-end gap-3">
            <button
              type="button"
              disabled={isSubmitting}
              onClick={onClose}
              className="btn btn-outline"
            >
              {msg('Close')}
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="btn btn-danger"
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
