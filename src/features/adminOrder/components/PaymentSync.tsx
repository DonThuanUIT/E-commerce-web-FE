import { useState, useEffect } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { RefreshCw } from 'lucide-react';
import { ApiRequestError } from '../../../shared/api/apiRequestError';
import { staffAxios } from '../../staffAuth/services/staffAxios';
import { useStaffAuthStore } from '../../staffAuth/stores/useStaffAuthStore';
import { adminOrderKeys } from '../hooks/useAdminOrders';
import type { AdminOrderDetail } from '../types/adminOrderType';
import type { ApiResponse } from '../../../shared/types/apiType';

export function PaymentSync({ order }: { order: AdminOrderDetail }) {
  const staff = useStaffAuthStore((s) => s.staff);
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 10000);
    return () => window.clearInterval(timer);
  }, []);
  const cache = useQueryClient();
  const sync = useMutation({
    retry: false,
    mutationFn: async () => {
      const { data } = await staffAxios.post<
        ApiResponse<{ paymentStatus: string }>
      >('/v1/admin/orders/' + order.id + '/payments/sync');
      if (!data.success || !data.data) throw new Error();
      return data.data.paymentStatus;
    },
    onSettled: () => cache.invalidateQueries({ queryKey: adminOrderKeys.all }),
  });
  if (!staff?.permissions.includes('order:write')) return null;
  if (order.paymentStatus.code === 'PAID' && sync.isSuccess)
    return (
      <p role="status" className="text-emerald-700">
        Đã xác nhận thanh toán từ SePay.
      </p>
    );
  const payment = order.payments.find(
    (p) =>
      p.provider === 'SEPAY_SANDBOX' &&
      p.methodCode === 'BANK_TRANSFER' &&
      p.statusCode === 'PENDING',
  );
  if (
    !payment?.expiresAt ||
    order.paymentStatus.code !== 'UNPAID' ||
    !['PENDING', 'CANCELLED'].includes(order.status.code)
  )
    return null;
  const closed =
    order.status.code === 'CANCELLED' || Date.parse(payment.expiresAt) <= now;
  const latePayment =
    sync.error instanceof ApiRequestError &&
    sync.error.code === 'PAID_AFTER_ORDER_CLOSED';
  return (
    <div className="space-y-2">
      <button
        type="button"
        disabled={sync.isPending}
        onClick={() => sync.mutate()}
        className="flex min-h-11 items-center justify-center gap-2 rounded bg-on-surface px-4 text-sm font-medium text-surface disabled:opacity-60"
      >
        <RefreshCw size={16} className={sync.isPending ? 'animate-spin' : ''} />
        {sync.isPending
          ? 'Đang đối soát…'
          : closed
            ? 'Kiểm tra giao dịch'
            : 'Đồng bộ thanh toán'}
      </button>
      <p
        role="status"
        className={sync.isError ? 'text-red-700' : 'text-secondary'}
      >
        {latePayment
          ? 'SePay đã nhận tiền nhưng đơn không thể xác nhận. Kiểm tra giao dịch để xử lý hoàn tiền. Không yêu cầu khách thanh toán lần nữa.'
          : sync.isError && closed
            ? 'Chưa xác minh được giao dịch. Hãy kiểm tra trực tiếp trên SePay trước khi xử lý.'
            : sync.isError
              ? 'Không thể đối soát. Kiểm tra cấu hình và hạn giữ chỗ trước khi thử lại.'
              : sync.isSuccess
                ? sync.data === 'PAID'
                  ? 'Đã xác nhận. Tải lại để xem trạng thái mới.'
                  : 'SePay chưa xác nhận đã nhận tiền.'
                : closed
                  ? 'Đơn đã hủy hoặc hết hạn. Kiểm tra xem SePay có nhận tiền sau khi đóng đơn.'
                  : 'Chỉ cập nhật khi SePay Sandbox xác nhận đúng giao dịch.'}
      </p>
    </div>
  );
}
