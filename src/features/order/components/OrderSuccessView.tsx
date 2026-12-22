import { useQuery } from '@tanstack/react-query';
import { getPayment, useSandboxConfig } from '../services/sepay';
import { SepayPanel } from './SepayPanel';
import { matchesOrder, shouldPollPayment } from '../utils/sepayStatus';
import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  MapPin,
  Package,
  ShoppingBag,
} from 'lucide-react';
import { formatDateTime, formatVND } from '../../../shared/utils/formatters';
import { customerTokenStorage } from '../../auth/utils/customerTokenStorage';
import type { PlacedOrder } from '../types/orderType';
import { placedOrderStorage } from '../utils/placedOrderStorage';

interface LocationState {
  placedOrder?: PlacedOrder;
}

const FALLBACK_IMAGE =
  'https://images.unsplash.com/photo-1581655353564-df123a1eb820?auto=format&fit=crop&w=400&q=80';

function formatCountdown(remainingMs: number): string {
  if (remainingMs <= 0) return 'Đã hết hạn giữ kho';
  const totalSeconds = Math.ceil(remainingMs / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, '0')} phút ${String(seconds).padStart(2, '0')} giây`;
}

/**
 * Order Confirmation Page matching Stitch screen_5_order_success ([UI-08]) for US-15.
 */
export const OrderSuccessView: React.FC = () => {
  const location = useLocation();
  const state = (location.state as LocationState | null) ?? null;
  const placedOrder = state?.placedOrder ?? placedOrderStorage.read();

  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const isAuthenticated = Boolean(customerTokenStorage.getAccessToken());

  useEffect(() => {
    if (!placedOrder?.reservationExpiresAt) return;
    const timer = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(timer);
  }, [placedOrder?.reservationExpiresAt]);

  const config = useSandboxConfig();
  const sandbox = config.data === true;
  const status = useQuery({
    queryKey: ['sepay-status', placedOrder?.order.id],
    enabled: sandbox && !!placedOrder,
    queryFn: () => {
      if (!placedOrder) throw new Error('Missing order');
      return getPayment(placedOrder);
    },
    retry: false,
    gcTime: 0,
    refetchOnWindowFocus: 'always',
    refetchInterval: (query) =>
      !query.state.error &&
      placedOrder &&
      matchesOrder(query.state.data, placedOrder.order) &&
      shouldPollPayment(
        query.state.data,
        placedOrder.reservationExpiresAt,
        Date.now(),
      )
        ? 8000
        : false,
  });
  if (!placedOrder) {
    return (
      <main className="mx-auto flex min-h-[60vh] max-w-lg flex-col items-center justify-center px-4 text-center">
        <ShoppingBag className="h-10 w-10 text-[#71717a]" />
        <h1 className="mt-4 text-xl font-semibold text-black">
          Không tìm thấy thông tin đơn vừa đặt
        </h1>
        <p className="mt-2 text-xs text-[#71717a]">
          Bạn có thể kiểm tra lại danh sách đơn hàng trong tài khoản hoặc tiếp
          tục khám phá sản phẩm mới.
        </p>
        <div className="mt-6 flex gap-3">
          {isAuthenticated && (
            <Link
              to="/account/orders"
              className="rounded-md border border-[#eaeaea] bg-white px-5 py-2.5 text-xs font-semibold text-black uppercase hover:border-black"
            >
              Đơn hàng của tôi
            </Link>
          )}
          <Link
            to="/products"
            className="rounded-md bg-black px-5 py-2.5 text-xs font-semibold text-white uppercase hover:bg-[#1f1f1f]"
          >
            Mua sắm ngay
          </Link>
        </div>
      </main>
    );
  }

  const { order, reservationExpiresAt } = placedOrder;
  const expiresAtMs = new Date(reservationExpiresAt).getTime();
  const remainingMs = Math.max(0, expiresAtMs - nowMs);
  const payment = status.data;
  const matched = matchesOrder(payment, order);
  const paid = matched && payment.paymentStatus === 'PAID';
  const cancelled = matched && payment.orderStatus === 'CANCELLED';

  function paymentPhase() {
    if (cancelled) return 'cancelled';
    if (paid) return 'paid';
    if (config.isLoading || status.isLoading) return 'loading';
    if (
      !sandbox ||
      status.isError ||
      !matched ||
      payment.orderStatus !== 'PENDING' ||
      payment.paymentStatus !== 'UNPAID'
    )
      return 'unknown';
    return remainingMs > 0 ? 'pending' : 'expired';
  }

  return (
    <main className="mx-auto max-w-3xl px-4 py-6 sm:px-6 sm:py-12">
      {config.data === false ? (
        <>
          <div className="text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
              <CheckCircle2 className="h-8 w-8" />
            </div>
            <p className="mt-4 text-[11px] font-semibold tracking-[0.08em] text-[#71717a] uppercase">
              XÁC NHẬN ĐẶT HÀNG THÀNH CÔNG
            </p>
            <h1 className="mt-1 text-3xl font-medium tracking-tight text-black">
              Cảm Ơn Bạn Đã Đặt Hàng!
            </h1>
            <p className="mt-2 text-xs text-[#71717a]">
              Đơn hàng{' '}
              <strong className="text-black">#{order.orderCode}</strong> đã được
              tạo và giữ chỗ tồn kho thành công.
            </p>
          </div>

          <div className="mt-6 flex flex-col items-center justify-between gap-3 rounded-md border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900 sm:flex-row">
            <div className="flex items-center gap-2.5">
              <Clock className="h-4 w-4 shrink-0" />
              <span>
                Thời gian giữ chỗ tồn kho đến:{' '}
                <strong>{formatDateTime(reservationExpiresAt)}</strong>
              </span>
            </div>
            <span className="rounded bg-white px-2.5 py-1 font-semibold text-amber-950">
              Còn lại: {formatCountdown(remainingMs)}
            </span>
          </div>
        </>
      ) : (
        <SepayPanel
          key={order.id}
          placed={placedOrder}
          phase={paymentPhase()}
          countdown={formatCountdown(remainingMs)}
          checking={config.isFetching || status.isFetching}
          refresh={() => {
            if (sandbox) void status.refetch();
            else void config.refetch();
          }}
        />
      )}
      {/* Order Specification Card */}
      <div className="mt-6 rounded-md border border-[#eaeaea] bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#eaeaea] pb-4">
          <div>
            <p className="text-[10px] font-semibold tracking-wider text-[#71717a] uppercase">
              Mã đơn hàng
            </p>
            <p className="text-sm font-bold text-black">#{order.orderCode}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded border border-amber-200 bg-amber-50 px-2.5 py-1 text-[10px] font-semibold text-amber-800 uppercase">
              {cancelled
                ? 'Đã hủy'
                : paid
                  ? status.data?.orderStatus === 'CONFIRMED'
                    ? 'Đã xác nhận'
                    : status.data?.orderStatus
                  : order.status.name}
            </span>
            <span
              className={`rounded border px-2.5 py-1 text-[10px] font-semibold uppercase ${paid ? 'border-emerald-200 bg-emerald-50 text-emerald-800' : 'border-rose-200 bg-rose-50 text-rose-800'}`}
            >
              {paid
                ? 'Đã thanh toán'
                : config.data !== false && (!matched || status.isError)
                  ? 'Chưa xác minh'
                  : order.paymentStatus.name}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 border-b border-[#eaeaea] py-4 text-xs sm:grid-cols-2">
          <div>
            <p className="text-[10px] font-semibold tracking-wider text-[#71717a] uppercase">
              Ngày đặt hàng
            </p>
            <p className="mt-1 font-medium text-black">
              {formatDateTime(order.placedAt)}
            </p>
          </div>
          <div>
            <p className="flex items-center gap-1 text-[10px] font-semibold tracking-wider text-[#71717a] uppercase">
              <MapPin className="h-3 w-3" />
              <span>Người nhận &amp; Địa chỉ giao hàng</span>
            </p>
            <p className="mt-1 font-medium text-black">
              {order.recipient.name} • {order.recipient.phone}
            </p>
            <p className="mt-0.5 text-[#71717a]">{order.recipient.address}</p>
          </div>
        </div>

        <div className="divide-y divide-[#f3f3f3] py-2">
          {order.items.map((item) => (
            <div
              key={item.id}
              className="flex items-center justify-between gap-4 py-3 text-xs"
            >
              <div className="flex items-center gap-3">
                <img
                  src={item.imageUrl || FALLBACK_IMAGE}
                  alt={item.productName}
                  onError={(e) => {
                    if (e.currentTarget.src !== FALLBACK_IMAGE) {
                      e.currentTarget.src = FALLBACK_IMAGE;
                    }
                  }}
                  className="h-16 w-12 bg-[#f3f3f3] object-cover"
                />
                <div>
                  <p className="font-semibold text-black">{item.productName}</p>
                  <p className="text-[11px] text-[#71717a]">
                    {item.attributesSummary || item.sku} • SL: {item.quantity}
                  </p>
                </div>
              </div>
              <span className="font-semibold text-black">
                {formatVND(item.lineTotal)}
              </span>
            </div>
          ))}
        </div>

        {order.pricing.couponCode && (
          <div className="flex justify-between border-t border-[#eaeaea] pt-4 text-xs text-emerald-700">
            <span>Giảm giá ({order.pricing.couponCode})</span>
            <span>-{formatVND(order.pricing.discountTotal)}</span>
          </div>
        )}
        <div className="flex items-baseline justify-between border-t border-[#eaeaea] pt-4">
          <span className="text-xs font-semibold tracking-wider text-[#71717a] uppercase">
            Tổng tiền thanh toán
          </span>
          <span className="text-xl font-bold text-black">
            {formatVND(order.pricing.grandTotal)}
          </span>
        </div>
      </div>

      {/* CTAs */}
      <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
        {isAuthenticated ? (
          <Link
            to={`/account/orders/${order.id}`}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-md bg-black px-6 text-xs font-semibold tracking-wider text-white uppercase hover:bg-[#1f1f1f]"
          >
            <Package className="h-4 w-4" />
            <span>Xem chi tiết đơn hàng</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        ) : (
          <Link
            to="/track-order"
            className="inline-flex h-11 items-center justify-center gap-2 rounded-md bg-black px-6 text-xs font-semibold tracking-wider text-white uppercase hover:bg-[#1f1f1f]"
          >
            <Package className="h-4 w-4" />
            <span>Tra cứu vận đơn</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        )}

        <Link
          to="/products"
          className="inline-flex h-11 items-center justify-center rounded-md border border-[#eaeaea] bg-white px-6 text-xs font-semibold tracking-wider text-black uppercase hover:border-black"
        >
          Tiếp tục mua sắm
        </Link>
      </div>
    </main>
  );
};
