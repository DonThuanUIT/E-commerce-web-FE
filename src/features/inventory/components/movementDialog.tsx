import { useState, useRef, useEffect, type FormEvent } from 'react';
import { X } from 'lucide-react';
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
          ' · Đã ' +
          (incoming ? 'nhập ' : 'xuất ') +
          quantity +
          ' sản phẩm. Tồn thực tế: ' +
          result.onHand +
          '. Khả dụng: ' +
          result.available +
          '.',
      );
    } catch (e) {
      const status = e instanceof ApiRequestError ? e.status : 0;
      if (status === 400) {
        setError('Kiểm tra số lượng và lý do.');
        return;
      }
      setBlocked(true);
      setError(
        status === 409
          ? 'Tồn kho đã thay đổi hoặc không đủ. Đóng để tải lại trước khi điều chỉnh.'
          : status === 403
            ? 'Bạn không có quyền điều chỉnh kho.'
            : 'Chưa xác nhận được kết quả. Đóng và kiểm tra lại tồn kho trước khi gửi thêm.',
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
      className="fixed inset-0 m-auto max-h-[94dvh] w-[min(94vw,460px)] rounded-xl bg-white p-5 font-storefront text-sm text-slate-900 shadow-xl backdrop:bg-slate-950/45 sm:p-7"
    >
      <div className="flex items-center justify-between">
        <h2 id="movement-title" className="text-xl font-semibold">
          Điều chỉnh tồn kho
        </h2>
        <button
          aria-label="Đóng"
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
        {item.options && ' · ' + item.options}
      </p>
      <form className="mt-5 space-y-4" onSubmit={submit}>
        <fieldset className="space-y-4" disabled={pending || blocked}>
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
                className="rounded-md py-2.5 font-medium aria-pressed:bg-black aria-pressed:text-white"
              >
                {d === 'IN' ? 'Nhập kho' : 'Xuất kho'}
              </button>
            ))}
          </div>
          <label className="block font-medium">
            Số lượng
            <input
              name="quantity"
              type="number"
              inputMode="numeric"
              required
              min={1}
              step={1}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="mt-2 w-full rounded-md border border-slate-300 px-3 py-2.5 text-base"
            />
          </label>
          <div className="flex justify-between rounded-md bg-slate-50 p-3 text-sm">
            <span>Khả dụng</span>
            <strong>
              {item.available}{' '}
              {valid && !overflow && remaining >= 0 ? '→ ' + remaining : ''}
            </strong>
          </div>
          {amount && (!valid || remaining < 0 || overflow) && (
            <p role="alert" className="text-rose-700">
              {!valid
                ? 'Nhập số nguyên dương.'
                : overflow
                  ? 'Số lượng vượt giới hạn tồn kho.'
                  : 'Không thể xuất quá số lượng khả dụng.'}
            </p>
          )}
          <label className="block font-medium">
            Lý do {incoming ? 'nhập' : 'xuất'} kho
            <textarea
              name="reason"
              required
              maxLength={500}
              rows={3}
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
            {blocked ? 'Đóng' : 'Hủy'}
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
            className="rounded-md bg-black px-5 py-3 font-semibold text-white disabled:opacity-40"
          >
            {pending
              ? 'Đang lưu…'
              : incoming
                ? 'Xác nhận nhập'
                : 'Xác nhận xuất'}
          </button>
        </div>
      </form>
    </dialog>
  );
}
