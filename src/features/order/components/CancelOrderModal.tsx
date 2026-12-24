import { msg } from '../../../shared/i18n/language.ts';
import React, { useState } from 'react';
import { Dialog } from '../../../shared/components/Dialog';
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
    <Dialog
      title={
        <>
          {msg('Cancel order #')}
          {orderCode}
        </>
      }
      onClose={onClose}
      busy={isSubmitting}
      closeOnBackdrop={false}
    >
      <p className="shop-sub -mt-3">{msg('You cannot undo this.')}</p>
      <form onSubmit={handleSubmit} noValidate>
        {isPaid && (
          <p className="shop-note mt-4 text-sm leading-5">
            {msg(
              'This order is paid. Cancelling will release stock and create a refund request.',
            )}
          </p>
        )}

        <p id="cancel-order-suggestions" className="pt-5 text-sm leading-5">
          {msg('Common reasons:')}
        </p>
        <div
          role="group"
          aria-labelledby="cancel-order-suggestions"
          className="flex flex-wrap gap-2 pt-2 pb-5"
        >
          {SUGGESTED_REASONS.map((item) => (
            <button
              key={item}
              type="button"
              aria-pressed={reason === item}
              onClick={() => {
                setReason(item);
                setValidationError(null);
              }}
              className="min-h-11 cursor-pointer rounded-full border border-field px-4 py-1.5 text-left text-sm leading-5 hover:border-ink aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-white"
            >
              {item}
            </button>
          ))}
        </div>

        <label htmlFor="cancel-order-reason" className="shop-label">
          {msg('Cancellation reason *')}
        </label>
        <textarea
          id="cancel-order-reason"
          rows={3}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          placeholder={msg('Enter a reason (up to 500 characters)...')}
          aria-invalid={validationError ? true : undefined}
          aria-describedby={
            validationError ? 'cancel-order-reason-error' : undefined
          }
          className="shop-input"
        />
        {validationError && (
          <p id="cancel-order-reason-error" role="alert" className="shop-error">
            {validationError}
          </p>
        )}

        {errorMessage && (
          <p
            role="alert"
            className="shop-note shop-note-alert mt-3 text-sm leading-5 font-semibold"
          >
            {errorMessage}
          </p>
        )}

        <div className="flex justify-end gap-2 pt-6 max-sm:flex-col-reverse">
          <button
            type="button"
            disabled={isSubmitting}
            onClick={onClose}
            className="shop-btn shop-btn-outline"
          >
            {msg('Close')}
          </button>
          <button type="submit" disabled={isSubmitting} className="shop-btn">
            {isSubmitting ? msg('Cancelling...') : msg('Confirm cancellation')}
          </button>
        </div>
      </form>
    </Dialog>
  );
};
