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
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-md border border-[#eaeaea] bg-white p-6 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between border-b border-[#eaeaea] pb-4">
          <div>
            <p className="text-[10px] font-semibold tracking-wider text-[#71717a] uppercase">
              {msg('Confirm action')}
            </p>
            <h3 className="mt-0.5 text-lg font-semibold text-black">
              {msg('Cancel order #')}
              {orderCode}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-md p-1 text-[#71717a] hover:bg-[#fafafa] hover:text-black"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          {isPaid && (
            <div className="flex items-start gap-2.5 rounded-md border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>
                {msg(
                  'This order is paid. Cancelling will release stock and create a refund request.',
                )}
              </span>
            </div>
          )}

          {errorMessage && (
            <div className="rounded-md border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">
              {errorMessage}
            </div>
          )}

          <div className="space-y-2">
            <p className="text-[11px] font-semibold tracking-wider text-[#71717a] uppercase">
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
                  className={`cursor-pointer rounded-md border px-2.5 py-1 text-[11px] transition ${
                    reason === item
                      ? 'border-black bg-black text-white'
                      : 'border-[#eaeaea] bg-[#fafafa] text-[#333333] hover:border-black'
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
              className="block text-[11px] font-semibold tracking-wider text-[#71717a] uppercase"
            >
              {msg('Cancellation reason *')}
            </label>
            <textarea
              id="cancel-order-reason"
              rows={3}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder={msg('Enter a reason (up to 500 characters)...')}
              className={`w-full rounded-md border p-3 text-xs text-[#333333] focus:outline-none ${
                validationError
                  ? 'border-[#ef4444]'
                  : 'border-[#eaeaea] focus:border-black'
              }`}
            />
            {validationError && (
              <p className="text-xs text-[#ef4444]">{validationError}</p>
            )}
          </div>

          <div className="flex justify-end gap-2 border-t border-[#eaeaea] pt-4">
            <button
              type="button"
              disabled={isSubmitting}
              onClick={onClose}
              className="h-10 cursor-pointer rounded-md border border-[#eaeaea] bg-white px-4 text-xs font-medium text-[#333333] hover:border-black"
            >
              {msg('Close')}
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="h-10 cursor-pointer rounded-md bg-rose-600 px-5 text-xs font-semibold text-white uppercase transition hover:bg-rose-700 disabled:opacity-60"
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
