import { useState, type FormEvent } from 'react';
import { useCancelOrder } from '../hooks/useOrders';

export function CancelOrderPanel({ orderId }: { orderId: string }) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState('');
  const cancellation = useCancelOrder(orderId);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!reason.trim() || cancellation.isPending) return;
    cancellation.mutate(reason.trim());
  }

  if (!open) {
    return (
      <button
        type="button"
        className="border border-neutral-300 bg-white px-4 py-2 text-sm text-error"
        onClick={() => setOpen(true)}
      >
        Cancel order
      </button>
    );
  }

  return (
    <form
      className="mt-4 space-y-4 border border-neutral-200 bg-white p-5"
      onSubmit={submit}
      aria-label="Confirm order cancellation"
    >
      <h2 className="font-serif text-2xl">Cancel this order?</h2>
      <p className="text-sm text-neutral-600">
        Once submitted, this order cannot be reinstated.
      </p>
      <label className="grid max-w-lg gap-2 text-sm">
        Reason for cancellation
        <textarea
          required
          maxLength={500}
          rows={3}
          autoFocus
          value={reason}
          onChange={(event) => setReason(event.target.value)}
          disabled={cancellation.isPending}
          className="w-full border border-neutral-300 p-3"
        />
      </label>
      {cancellation.isError && (
        <p role="alert" className="text-sm text-error">
          {cancellation.error.message}
        </p>
      )}
      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          disabled={cancellation.isPending}
          onClick={() => {
            setOpen(false);
            setReason('');
            cancellation.reset();
          }}
          className="border border-neutral-300 px-4 py-2 text-sm"
        >
          Keep order
        </button>
        <button
          type="submit"
          disabled={cancellation.isPending || !reason.trim()}
          className="bg-error px-4 py-2 text-sm text-on-error disabled:opacity-50"
        >
          {cancellation.isPending ? 'Cancelling…' : 'Confirm cancellation'}
        </button>
      </div>
    </form>
  );
}
