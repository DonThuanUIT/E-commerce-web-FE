import { useMutation } from '@tanstack/react-query';
import { QrCode, ExternalLink, RefreshCw } from 'lucide-react';
import { formatVND } from '../../../shared/utils/formatters';
import { prepare } from '../services/sepay';
import type { PlacedOrder } from '../types/orderType';

export function SepayPanel({
  placed,
  refresh,
  checking,
  unavailable,
}: {
  placed: PlacedOrder;
  refresh: () => void;
  checking: boolean;
  unavailable: boolean;
}) {
  const checkout = useMutation({
    mutationFn: () => prepare(placed),
    retry: false,
  });
  const button =
    'inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-md bg-black px-4 text-sm font-semibold text-white disabled:opacity-50 sm:w-auto';
  return (
    <section
      className="mt-6 rounded-lg border border-zinc-200 bg-white p-5 sm:p-6"
      aria-label="SePay Sandbox"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 font-semibold">
          <QrCode size={19} />
          Thanh toán QR
        </h2>
        <span className="rounded bg-zinc-100 px-2 py-1 font-mono text-xs">
          SePay Sandbox
        </span>
      </div>
      <p className="mt-3 text-2xl font-semibold">
        {formatVND(placed.order.pricing.grandTotal)}
      </p>
      <p className="my-3 text-sm leading-6 text-zinc-600">
        Mã đơn {placed.order.orderCode} · Chỉ dùng mô phỏng trên SePay. Không
        chuyển tiền thật.
      </p>
      {unavailable || checkout.isError ? (
        <p role="alert" className="mb-3 text-sm text-rose-700">
          Không thể xác nhận yêu cầu. Hãy kiểm tra lại trạng thái đơn.
        </p>
      ) : null}
      <div className="flex flex-wrap items-center gap-3">
        {!unavailable &&
          (checkout.data ? (
            <form
              action="https://pay-sandbox.sepay.vn/v1/checkout/init"
              target="_blank"
              rel="noopener noreferrer"
              method="post"
            >
              {Object.entries(checkout.data.fields).map(([name, value]) => (
                <input key={name} type="hidden" name={name} value={value} />
              ))}
              <button className={button} type="submit">
                Mở QR trên SePay <ExternalLink size={16} />
              </button>
            </form>
          ) : (
            <button
              type="button"
              disabled={checkout.isPending}
              className={button}
              onClick={() => checkout.mutate()}
            >
              {checkout.isPending ? 'Đang tạo…' : 'Tạo yêu cầu QR'}
            </button>
          ))}
        <button
          type="button"
          disabled={checking}
          className="inline-flex min-h-11 items-center gap-2 text-sm font-medium"
          onClick={() => {
            checkout.reset();
            refresh();
          }}
        >
          <RefreshCw size={14} />
          Kiểm tra trạng thái
        </button>
      </div>
    </section>
  );
}
