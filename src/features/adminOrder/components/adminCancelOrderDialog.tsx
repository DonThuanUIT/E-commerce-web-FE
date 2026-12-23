import { msg } from '../../../shared/i18n/language.ts';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { validateCancelReason } from '../../order/utils/orderValidation';
import type { AdminOrderDetail } from '../types/adminOrderType';
import { formatAdminVND } from '../utils/adminOrderFormatters';

const SUGGESTED_REASONS = [
  msg('Customer unreachable'),
  msg('Customer requested cancellation'),
  msg('Out of stock'),
  msg('Invalid shipping details'),
];

interface Props {
  order: AdminOrderDetail;
  isPending: boolean;
  serverError: string | null;
  onClose: () => void;
  onConfirm: (reason: string) => void;
}

/** Asks staff for the reason before cancelling a PENDING or CONFIRMED order. */
export function AdminCancelOrderDialog({
  order,
  isPending,
  serverError,
  onClose,
  onConfirm,
}: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [reason, setReason] = useState('');
  const [reasonError, setReasonError] = useState<string | null>(null);

  useEffect(() => {
    const node = dialog.current;
    node?.showModal();
    return () => node?.close();
  }, []);

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const invalid = validateCancelReason(reason);
    setReasonError(invalid);
    if (!invalid) onConfirm(reason.trim());
  };

  return (
    <dialog
      ref={dialog}
      aria-labelledby="cancel-order-title"
      onCancel={(event) => {
        event.preventDefault();
        if (!isPending) onClose();
      }}
      className="fixed inset-0 m-auto max-h-[94dvh] w-[min(94vw,480px)] rounded-lg bg-surface-container-lowest p-6 text-sm text-on-surface shadow-xl backdrop:bg-black/50"
    >
      <h2
        id="cancel-order-title"
        className="text-base font-semibold break-words"
      >
        {msg('Cancel order #')}
        {order.orderCode}?
      </h2>
      <p className="mt-2 text-secondary">
        {msg('Reserved stock will be released. This action cannot be undone.')}
      </p>
      {order.paymentStatus.code === 'PAID' && (
        <p className="mt-3 rounded-md border border-amber-200 bg-amber-50 p-3 text-amber-900">
          {msg('Customer paid')} {formatAdminVND(order.pricing.grandTotal)}
          {msg(
            '. A refund request will be created. Money is not returned automatically.',
          )}
        </p>
      )}

      <form className="mt-5" onSubmit={submit}>
        <fieldset disabled={isPending}>
          <div
            role="group"
            aria-label={msg('Common reasons')}
            className="flex flex-wrap gap-2"
          >
            {SUGGESTED_REASONS.map((item) => (
              <button
                key={item}
                type="button"
                aria-pressed={reason === item}
                onClick={() => {
                  setReason(item);
                  setReasonError(null);
                }}
                className="min-h-9 cursor-pointer rounded-md border border-[#e5e7eb] px-3 text-xs hover:bg-surface-container aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-on-primary"
              >
                {item}
              </button>
            ))}
          </div>

          <label
            htmlFor="staff-cancel-reason"
            className="mt-4 block font-medium"
          >
            {msg('Cancellation reason')}
          </label>
          <textarea
            id="staff-cancel-reason"
            rows={3}
            maxLength={500}
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            aria-invalid={Boolean(reasonError)}
            aria-describedby="staff-cancel-reason-note"
            className="mt-1.5 w-full rounded-md border border-outline-variant bg-surface-container-lowest p-3 aria-invalid:border-error"
          />
          <p
            id="staff-cancel-reason-note"
            role={reasonError ? 'alert' : undefined}
            className={`mt-1 text-xs ${reasonError ? 'text-error' : 'text-secondary'}`}
          >
            {reasonError ?? msg('Registered customers will see this reason.')}
          </p>

          {serverError && (
            <p role="alert" className="mt-3 text-error">
              {serverError}
            </p>
          )}

          <div className="mt-5 flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="h-10 cursor-pointer rounded-lg border border-[#e5e7eb] px-4 font-medium hover:bg-surface-container"
            >
              {msg('Keep order')}
            </button>
            <button
              type="submit"
              className="h-10 cursor-pointer rounded-lg bg-rose-600 px-4 font-medium text-white hover:bg-rose-700 disabled:opacity-60"
            >
              {isPending ? msg('Cancelling…') : msg('Cancel order')}
            </button>
          </div>
        </fieldset>
      </form>
    </dialog>
  );
}
