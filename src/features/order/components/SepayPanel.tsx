import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import {
  Clock,
  CheckCircle2,
  CircleAlert,
  ExternalLink,
  RefreshCw,
  Hourglass,
  CircleX,
} from 'lucide-react';
import { formatVND } from '../../../shared/utils/formatters';
import { prepare } from '../services/sepay';
import type { PlacedOrder } from '../types/orderType';

const phases = {
  pending: {
    title: 'Chờ thanh toán',
    icon: Clock,
    color: 'bg-amber-50 text-amber-800',
  },
  loading: {
    title: 'Đang kiểm tra thanh toán',
    icon: RefreshCw,
    color: 'bg-blue-50 text-blue-800',
  },
  unknown: {
    title: 'Chưa xác minh được thanh toán',
    icon: CircleAlert,
    color: 'bg-rose-50 text-rose-800',
  },
  paid: {
    title: 'Đã thanh toán',
    icon: CheckCircle2,
    color: 'bg-emerald-50 text-emerald-800',
  },
  expired: {
    title: 'Đã hết hạn thanh toán online',
    icon: Hourglass,
    color: 'bg-neutral-100 text-neutral-700',
  },
  cancelled: {
    title: 'Đơn hàng đã hủy',
    icon: CircleX,
    color: 'bg-neutral-100 text-neutral-700',
  },
};
export function SepayPanel({
  placed,
  refresh,
  checking,
  phase,
  countdown,
}: {
  placed: PlacedOrder;
  refresh: () => void;
  checking: boolean;
  phase: keyof typeof phases;
  countdown: string;
}) {
  const checkout = useMutation({
    mutationFn: () => prepare(placed),
    retry: false,
  });
  const [opened, setOpened] = useState(false);
  const { title, icon: Icon, color } = phases[phase];
  const pending = phase === 'pending';
  const button =
    'inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-md bg-black px-4 text-sm font-semibold text-white disabled:opacity-50';
  return (
    <section
      className="overflow-hidden rounded-2xl border border-stone-200 bg-white text-center shadow-sm"
      aria-label="Thanh toán đơn hàng"
    >
      <div className="flex flex-col items-center gap-3 bg-stone-50 px-4 py-6">
        <div
          className={'grid size-12 place-items-center rounded-full ' + color}
        >
          <Icon size={26} aria-hidden />
        </div>
        <h1
          aria-live="polite"
          className="text-2xl font-semibold tracking-tight sm:text-3xl"
        >
          {pending && opened ? 'Chờ kết quả thanh toán' : title}
        </h1>
        <p className="text-sm text-neutral-600">
          Mã đơn{' '}
          <strong className="font-mono text-black">
            {placed.order.orderCode}
          </strong>
        </p>
      </div>
      <div className="mx-auto max-w-md space-y-4 p-5 sm:p-7">
        <p className="text-3xl font-semibold tracking-tight">
          {formatVND(placed.order.pricing.grandTotal)}
        </p>
        {pending && (
          <div className="flex flex-wrap justify-center gap-x-2 rounded-lg bg-amber-50 p-3 text-sm text-amber-950">
            Thời gian thanh toán còn lại{' '}
            <strong className="tabular-nums">{countdown}</strong>
          </div>
        )}
        {(pending || phase === 'expired') && (
          <p className="text-sm leading-6 text-neutral-600">
            Nếu bạn không tạo mã QR, đơn vẫn được giữ và bạn trả tiền khi nhận
            hàng. Nếu đã tạo mã QR mà không thanh toán đúng hạn, đơn sẽ tự hủy.
          </p>
        )}
        {phase === 'paid' && (
          <p className="text-sm text-emerald-800">
            SePay đã xác nhận giao dịch. Bạn không cần thanh toán thêm.
          </p>
        )}
        {phase === 'unknown' && (
          <p className="text-sm text-rose-800">
            Kiểm tra lại trạng thái trước khi tiếp tục. Nếu đã chuyển khoản,
            đừng thanh toán lần nữa.
          </p>
        )}
        {(phase === 'expired' || phase === 'cancelled') && (
          <p className="text-sm leading-6">
            Không sử dụng mã QR cũ. Nếu đã chuyển khoản, hãy liên hệ hỗ trợ và
            cung cấp mã đơn.
          </p>
        )}
        {pending && (
          <p className="text-sm leading-6 text-neutral-600">
            <strong className="block text-neutral-900">
              Thanh toán thử nghiệm · Không chuyển tiền thật
            </strong>
            Trên SePay Sandbox, chọn “Giả lập thanh toán”.
          </p>
        )}
        {pending && checkout.isError && (
          <p role="alert" className="text-sm text-rose-700">
            Chưa tạo được mã QR. Hãy kiểm tra trạng thái thanh toán rồi thử lại.
          </p>
        )}
        {pending && opened && (
          <div role="status" className="space-y-2 text-sm leading-6">
            <p>
              Trang sẽ tự cập nhật khi SePay xác nhận thanh toán.
              <strong className="block">
                Nếu đã chuyển khoản, đừng thanh toán lại.
              </strong>
            </p>
            <button
              type="button"
              disabled={checking}
              className="min-h-11 underline underline-offset-4 disabled:opacity-60"
              onClick={() => setOpened(false)}
            >
              Chưa chuyển khoản? Xem lại mã QR
            </button>
          </div>
        )}
        {pending &&
          !checkout.isError &&
          (checkout.data ? (
            <form
              action="https://pay-sandbox.sepay.vn/v1/checkout/init"
              target="_blank"
              rel="noopener noreferrer"
              method="post"
              hidden={opened}
              onSubmit={() => setOpened(true)}
            >
              {Object.entries(checkout.data.fields).map(([name, value]) => (
                <input key={name} type="hidden" name={name} value={value} />
              ))}
              <button className={button} type="submit" disabled={checking}>
                Xem mã QR trên SePay <ExternalLink size={16} />
              </button>
            </form>
          ) : (
            <button
              type="button"
              disabled={checkout.isPending || checking}
              className={button}
              onClick={() => checkout.mutate()}
            >
              {checkout.isPending ? 'Đang tạo mã QR…' : 'Tạo mã QR thanh toán'}
            </button>
          ))}
        {pending && !opened && checkout.data && (
          <p className="text-sm text-neutral-600">
            Mã QR sẽ mở trong thẻ mới. Sau khi thanh toán, quay lại đây để xem
            kết quả.
          </p>
        )}
        {phase !== 'paid' && phase !== 'loading' && (
          <button
            type="button"
            disabled={checking || checkout.isPending}
            className="inline-flex min-h-11 items-center justify-center gap-2 text-sm font-medium disabled:opacity-60"
            onClick={() => {
              if (checkout.isError) checkout.reset();
              refresh();
            }}
          >
            <RefreshCw size={16} className={checking ? 'animate-spin' : ''} />
            {checking ? 'Đang kiểm tra…' : 'Kiểm tra trạng thái'}
          </button>
        )}
      </div>
    </section>
  );
}
