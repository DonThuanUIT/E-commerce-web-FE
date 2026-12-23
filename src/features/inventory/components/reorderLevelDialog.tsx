import { variantLabel } from '../../../shared/i18n/labels.ts';
import { msg } from '../../../shared/i18n/language.ts';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { BellRing, X } from 'lucide-react';
import { staffAxios } from '../../staffAuth/services/staffAxios';
import {
  createReorderLevelService,
  type InventoryLevel,
} from '../services/reorderLevelService';
import {
  MAX_REORDER_LEVEL,
  getReorderLevelErrorMessage,
  parseReorderLevel,
} from '../utils/reorderLevel';

const reorderLevelService = createReorderLevelService(staffAxios);

/** Fields shared by inventory rows and low-stock rows. */
export interface ReorderLevelTarget {
  variantId: string;
  sku: string;
  productName: string;
  options: string | null;
  onHand: number;
  reorderLevel: number;
}

interface Props {
  item: ReorderLevelTarget;
  close: () => void;
  finish: (result: InventoryLevel) => void;
}

/**
 * Sets the minimum stock level that triggers a low-stock alert for one variant (US-34).
 */
export function ReorderLevelDialog({ item, close, finish }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [amount, setAmount] = useState(String(item.reorderLevel));
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const parsed = parseReorderLevel(amount);
  const nextLevel = 'value' in parsed ? parsed.value : null;
  const unchanged = nextLevel === item.reorderLevel;

  useEffect(() => {
    const node = dialog.current;
    node?.showModal();
    // showModal focuses the first control (the close button); start on the value instead.
    input.current?.focus();
    input.current?.select();
    return () => node?.close();
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending || nextLevel === null || unchanged) return;
    setPending(true);
    setError('');
    try {
      finish(
        await reorderLevelService.updateReorderLevel(item.variantId, nextLevel),
      );
    } catch (e) {
      setError(getReorderLevelErrorMessage(e));
    } finally {
      setPending(false);
    }
  }

  return (
    <dialog
      ref={dialog}
      aria-labelledby="reorder-level-title"
      onCancel={(e) => {
        e.preventDefault();
        if (!pending) close();
      }}
      className="fixed inset-0 m-auto max-h-[94dvh] w-[min(94vw,460px)] rounded-xl bg-white p-5 font-storefront text-sm text-slate-900 shadow-xl backdrop:bg-slate-950/45 sm:p-7"
    >
      <div className="flex items-center justify-between">
        <h2 id="reorder-level-title" className="text-xl font-semibold">
          {msg('Minimum stock threshold')}
        </h2>
        <button
          aria-label={msg('Close')}
          disabled={pending}
          className="p-2"
          onClick={close}
        >
          <X size={18} />
        </button>
      </div>
      <p className="mt-3 break-words font-medium">{item.productName}</p>
      <p className="mt-1 break-all font-mono text-xs text-slate-600">
        {item.sku}
        {item.options && ' · ' + variantLabel(item.options)}
      </p>
      <form className="mt-5 space-y-4" onSubmit={submit}>
        <fieldset className="space-y-4" disabled={pending}>
          <label className="block font-medium">
            {msg('Alert when stock falls below')}
            <input
              name="reorderLevel"
              type="number"
              inputMode="numeric"
              required
              min={0}
              max={MAX_REORDER_LEVEL}
              step={1}
              ref={input}
              value={amount}
              onChange={(e) => {
                setAmount(e.target.value);
                setError('');
              }}
              className="mt-2 w-full rounded-md border border-slate-300 px-3 py-2.5 text-base"
            />
          </label>
          {'error' in parsed && amount !== '' && (
            <p role="alert" className="text-rose-700">
              {parsed.error}
            </p>
          )}
          <div className="space-y-2 rounded-md bg-slate-50 p-3">
            <div className="flex justify-between">
              <span>{msg('On hand')}</span>
              <strong className="font-mono">{item.onHand}</strong>
            </div>
            <div className="flex justify-between">
              <span>{msg('Current threshold')}</span>
              <strong className="font-mono">
                {item.reorderLevel}
                {nextLevel !== null && !unchanged ? ' → ' + nextLevel : ''}
              </strong>
            </div>
          </div>
          {nextLevel !== null && (
            <p
              className={
                'flex items-start gap-2 ' +
                (item.onHand < nextLevel ? 'text-amber-800' : 'text-slate-600')
              }
            >
              <BellRing size={15} className="mt-0.5 shrink-0" />
              {nextLevel === 0
                ? msg('Zero disables alerts.')
                : item.onHand < nextLevel
                  ? msg(
                      'This variant will appear under low stock (short by {0}).',
                      nextLevel - item.onHand,
                    )
                  : msg('Alerts start when stock falls below this threshold.')}
            </p>
          )}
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
            {msg('Cancel')}
          </button>
          <button
            type="submit"
            disabled={pending || nextLevel === null || unchanged}
            className="rounded-md bg-black px-5 py-3 font-semibold text-white disabled:opacity-40"
          >
            {pending ? msg('Saving…') : msg('Save threshold')}
          </button>
        </div>
      </form>
    </dialog>
  );
}
