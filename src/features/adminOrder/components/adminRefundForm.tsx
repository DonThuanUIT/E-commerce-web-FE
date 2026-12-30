import React, { useId, useState } from 'react';
import { Check } from 'lucide-react';
import { msg } from '../../../shared/i18n/language.ts';
import { formatAdminVND } from '../utils/adminOrderFormatters';

interface AdminRefundFormProps {
  amount: number;
  isPending: boolean;
  onConfirm: (transactionRef: string) => void;
}

/**
 * Form to record completion of a cancellation refund after staff transfer the money out of band.
 */
export const AdminRefundForm: React.FC<AdminRefundFormProps> = ({
  amount,
  isPending,
  onConfirm,
}) => {
  const fieldId = useId();
  const [transactionRef, setTransactionRef] = useState('');

  return (
    <form
      className="mt-2 space-y-2 border-t border-[#e5e7eb] pt-2.5"
      onSubmit={(event) => {
        event.preventDefault();
        const trimmed = transactionRef.trim();
        if (!trimmed) return;
        onConfirm(trimmed);
      }}
    >
      <div>
        <label
          htmlFor={`${fieldId}-ref`}
          className="font-label-sm uppercase text-secondary"
        >
          {msg('Refund transaction ID')}
        </label>
        <input
          id={`${fieldId}-ref`}
          value={transactionRef}
          onChange={(event) => setTransactionRef(event.target.value)}
          maxLength={100}
          className="mt-1 w-full rounded-lg border border-[#e5e7eb] bg-surface-container-lowest px-3 py-2 font-body-sm text-on-surface focus:border-primary focus:outline-none"
        />
        <p className="mt-1 font-body-sm text-secondary">
          {msg('Transfer the refund first, then enter the bank reference.')}
        </p>
      </div>
      <button
        type="submit"
        disabled={isPending || !transactionRef.trim()}
        className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2 font-label-md text-on-primary disabled:cursor-not-allowed disabled:opacity-50"
      >
        <Check aria-hidden="true" className="h-4 w-4" />
        {isPending
          ? msg('Processing…')
          : msg('Confirm refund of {0}', formatAdminVND(amount))}
      </button>
    </form>
  );
};
