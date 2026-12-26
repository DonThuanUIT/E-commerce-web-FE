import { variantLabel } from '../../../shared/i18n/labels.ts';
import { msg } from '../../../shared/i18n/language.ts';
import { useState, useRef, useEffect, type FormEvent } from 'react';
import { X, Plus, Minus, ArrowDownToLine, ArrowUpFromLine } from 'lucide-react';
import { ApiRequestError } from '../../../shared/api/apiRequestError';
import {
  recordMovement,
  type Movement,
  type Variant,
} from '../services/inventoryService';

interface Props {
  item: Variant;
  close: () => void;
  finish: (message: string) => void;
}
export function MovementDialog({ item, close, finish }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [direction, setDirection] = useState<Movement['direction']>('IN');
  const [amount, setAmount] = useState('');
  const [reason, setReason] = useState('');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const [blocked, setBlocked] = useState(false);
  const incoming = direction === 'IN';
  const quantity = Number(amount);
  const valid = Number.isInteger(quantity) && quantity > 0;
  const remaining = item.available + (incoming ? quantity : -quantity);
  const overflow = quantity > 2147483647 - item.onHand && incoming;
  const canPreview = valid && !overflow && remaining >= 0;
  const limit = incoming ? 2147483647 - item.onHand : item.available;
  const stepButton =
    'grid size-11 shrink-0 place-items-center rounded-md bg-slate-100 hover:bg-slate-200 disabled:opacity-40';
  useEffect(() => {
    const node = dialog.current;
    node?.showModal();
    return () => node?.close();
  }, []);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (
      pending ||
      blocked ||
      !valid ||
      remaining < 0 ||
      overflow ||
      !reason.trim()
    )
      return;
    setPending(true);
    setError('');
    try {
      const result = await recordMovement(item.variantId, {
        direction,
        quantity,
        reason: reason.trim(),
      });
      finish(
        item.sku +
          msg(' · ') +
          (incoming ? msg('received ') : msg('issued ')) +
          quantity +
          msg(' items. Stock: ') +
          result.onHand +
          msg('. Available: ') +
          result.available +
          '.',
      );
    } catch (e) {
      const status = e instanceof ApiRequestError ? e.status : 0;
      if (status === 400) {
        setError(msg('Check quantity and reason.'));
        return;
      }
      setBlocked(true);
      setError(
        status === 409
          ? msg(
              'Stock changed or is insufficient. Close and check quantities before continuing.',
            )
          : status === 403
            ? msg('You cannot adjust stock.')
            : msg(
                'Update not confirmed. Close and check stock before submitting again.',
              ),
      );
    } finally {
      setPending(false);
    }
  }
  return (
    <dialog
      ref={dialog}
      aria-labelledby="movement-title"
      onCancel={(e) => {
        e.preventDefault();
        if (!pending) close();
      }}
      className="fixed inset-0 m-auto max-h-[94dvh] w-[min(94vw,500px)] overscroll-contain rounded-xl bg-white p-5 font-storefront text-sm text-slate-900 shadow-xl backdrop:bg-slate-950/45 sm:p-7"
    >
      <div className="flex items-center justify-between">
        <h2 id="movement-title" className="text-xl font-semibold">
          {msg('Adjust stock')}
        </h2>
        <button
          aria-label={msg('Close')}
          disabled={pending}
          className="grid size-11 place-items-center"
          onClick={close}
        >
          <X size={18} />
        </button>
      </div>
      <p className="mt-2 font-semibold [overflow-wrap:anywhere]">
        {item.productName}
      </p>
      <p className="mt-1 text-sm [overflow-wrap:anywhere]">
        <span className="font-mono text-slate-600 select-all">{item.sku}</span>
        {item.options && ' · ' + variantLabel(item.options)}
      </p>
      <dl className="my-4 grid grid-cols-3 divide-x divide-slate-200 rounded-lg bg-slate-50 py-3 text-center">
        {(
          [
            [msg('On hand'), item.onHand],
            [msg('Reserved'), item.reserved],
            [msg('Available'), item.available],
          ] as const
        ).map(([label, count]) => (
          <div key={label} className="min-w-0 px-1">
            <dt className="flex min-h-8 items-end justify-center text-xs text-slate-600">
              {label}
            </dt>
            <dd className="mt-1 font-mono text-base font-semibold break-all tabular-nums">
              {count}
            </dd>
          </div>
        ))}
      </dl>
      <form className="space-y-4" onSubmit={submit}>
        <fieldset className="min-w-0 space-y-4" disabled={pending || blocked}>
          <div className="grid grid-cols-2 rounded-lg bg-slate-100 p-1">
            {(['IN', 'OUT'] as const).map((d) => (
              <button
                type="button"
                key={d}
                aria-pressed={direction === d}
                onClick={() => {
                  setDirection(d);
                  setError('');
                }}
                className={
                  'flex min-h-11 items-center justify-center gap-2 rounded-md font-semibold aria-pressed:text-white ' +
                  (d === 'IN'
                    ? 'aria-pressed:bg-emerald-800'
                    : 'aria-pressed:bg-rose-800')
                }
              >
                {d === 'IN' ? (
                  <ArrowDownToLine size={17} />
                ) : (
                  <ArrowUpFromLine size={17} />
                )}
                {d === 'IN' ? msg('Stock in') : msg('Stock out')}
              </button>
            ))}
          </div>
          <div>
            <label htmlFor="movement-quantity" className="block font-medium">
              {msg('Quantity')}
            </label>
            <div className="mt-2 flex items-center gap-2">
              <button
                type="button"
                aria-label={msg('Decrease quantity')}
                className={stepButton}
                disabled={!valid || quantity <= 1}
                onClick={() => setAmount(String(quantity - 1))}
              >
                <Minus size={18} />
              </button>
              <input
                id="movement-quantity"
                name="quantity"
                type="number"
                inputMode="numeric"
                required
                min={1}
                step={1}
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="h-11 min-w-0 flex-1 rounded-md border border-slate-300 px-2 text-center text-base font-medium tabular-nums"
              />
              <button
                type="button"
                aria-label={msg('Increase quantity')}
                className={stepButton}
                disabled={(!!amount && !valid) || quantity >= limit}
                onClick={() => setAmount(String(quantity + 1))}
              >
                <Plus size={18} />
              </button>
            </div>
          </div>
          <div
            aria-live="polite"
            className={
              'space-y-1 rounded-lg p-3 text-sm ' +
              (canPreview
                ? incoming
                  ? 'bg-emerald-50 text-emerald-950'
                  : 'bg-rose-50 text-rose-950'
                : 'bg-slate-50 text-slate-600')
            }
          >
            {canPreview ? (
              <>
                <p className="flex flex-wrap justify-between gap-x-2">
                  <span>{msg('On hand')}</span>
                  <strong className="tabular-nums">
                    {item.onHand} →{' '}
                    {item.onHand + (incoming ? quantity : -quantity)}
                  </strong>
                </p>
                <p className="flex flex-wrap justify-between gap-x-2">
                  <span>{msg('Available')}</span>
                  <strong className="tabular-nums">
                    {item.available} → {remaining}
                  </strong>
                </p>
              </>
            ) : (
              <p>{msg('Reserved for existing orders.')}</p>
            )}
          </div>
          {amount && (!valid || remaining < 0 || overflow) && (
            <p role="alert" className="text-rose-700">
              {!valid
                ? msg('Enter a whole number starting at 1.')
                : overflow
                  ? msg('Stock limit exceeded.')
                  : item.available <= 0
                    ? msg('No stock available to issue.')
                    : msg('You can issue up to {0} items.', item.available)}
            </p>
          )}
          <label className="block font-medium">
            {msg('Reason')} {incoming ? msg('incoming') : msg('outgoing')}{' '}
            {msg('stock')}
            <textarea
              name="reason"
              required
              maxLength={500}
              rows={2}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="mt-2 w-full rounded-md border border-slate-300 p-3 text-base font-normal"
            />
          </label>
        </fieldset>
        {error && (
          <p role="alert" className="text-rose-700">
            {error}
          </p>
        )}
        <div className="flex justify-end gap-3">
          <button
            type="button"
            disabled={pending}
            className="px-3"
            onClick={close}
          >
            {blocked ? msg('Close') : msg('Cancel')}
          </button>
          <button
            type="submit"
            disabled={
              pending ||
              blocked ||
              !valid ||
              overflow ||
              remaining < 0 ||
              !reason.trim()
            }
            className={
              'min-h-11 rounded-md px-5 py-3 font-semibold text-white disabled:opacity-40 ' +
              (incoming ? 'bg-emerald-800' : 'bg-rose-800')
            }
          >
            {pending
              ? msg('Saving…')
              : incoming
                ? msg('Confirm stock receipt')
                : msg('Confirm issue')}
          </button>
        </div>
      </form>
    </dialog>
  );
}
