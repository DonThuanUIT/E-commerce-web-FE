import { PurchaseReview } from './purchaseReview';
import React, { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  MapPin,
  MessageSquare,
  RefreshCw,
  RotateCcw,
  Truck,
  XCircle,
} from 'lucide-react';
import { formatDateTime, formatVND } from '../../../shared/utils/formatters';
import {
  useCancelOrder,
  useOrderDetail,
  useOrderTracking,
} from '../hooks/useOrders';
import { canRequestOrderReturn } from '../utils/orderValidation';
import { CancelOrderModal } from './CancelOrderModal';
import { ShipmentTimelinePanel } from './ShipmentTimelinePanel';

const FALLBACK_IMAGE =
  'https://images.unsplash.com/photo-1581655353564-df123a1eb820?auto=format&fit=crop&w=400&q=80';

/**
 * Customer Order Detail View implementing US-21 and inline US-23 cancellation.
 */
export const OrderDetailView: React.FC = () => {
  const { orderId } = useParams<{ orderId: string }>();
  const {
    data: order,
    isLoading,
    isError,
    error,
    refetch,
  } = useOrderDetail(orderId);
  const {
    data: tracking,
    isLoading: isTrackingLoading,
    isError: isTrackingError,
    refetch: refetchTracking,
  } = useOrderTracking(orderId, Boolean(order));
  const cancelMutation = useCancelOrder();

  const [isCancelOpen, setIsCancelOpen] = useState(false);
  const [cancelError, setCancelError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  if (isLoading) {
    return (
      <div className="space-y-4 rounded-md border border-[#eaeaea] bg-white p-6">
        <div className="h-7 w-48 animate-pulse rounded bg-[#eeeeee]" />
        <div className="h-44 animate-pulse rounded bg-[#eeeeee]" />
      </div>
    );
  }

  if (isError || !order) {
    return (
      <div className="rounded-md border border-rose-200 bg-rose-50 p-8 text-center">
        <p className="text-sm font-medium text-rose-800">
          {error instanceof Error
            ? error.message
            : 'Không tìm thấy thông tin đơn hàng.'}
        </p>
        <div className="mt-4 flex justify-center gap-3">
          <button
            type="button"
            onClick={() => refetch()}
            className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-rose-300 bg-white px-4 py-2 text-xs font-semibold text-rose-700"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Thử lại</span>
          </button>
          <Link
            to="/account/orders"
            className="rounded-md bg-black px-4 py-2 text-xs font-semibold text-white"
          >
            Về danh sách đơn
          </Link>
        </div>
      </div>
    );
  }

  const statusCode = order.status?.code?.toUpperCase() || '';
  const canCancel = statusCode === 'PENDING' || statusCode === 'CONFIRMED';
  const canReturn = canRequestOrderReturn(statusCode);
  const isCompletedOrder = statusCode === 'COMPLETED';

  const handleConfirmCancel = async (reason: string) => {
    setCancelError(null);
    try {
      await cancelMutation.mutateAsync({
        orderId: order.id,
        payload: { reason },
      });
      setIsCancelOpen(false);
      setNotice(`Đơn hàng #${order.orderCode} đã được huỷ thành công.`);
    } catch (err) {
      setCancelError(
        err instanceof Error ? err.message : 'Không thể huỷ đơn hàng.',
      );
    }
  };

  return (
    <div className="space-y-6 rounded-md border border-[#eaeaea] bg-white p-6">
      <div className="flex flex-col gap-4 border-b border-[#eaeaea] pb-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <Link
            to="/account/orders"
            className="mb-2 inline-flex items-center gap-1.5 text-xs text-[#71717a] hover:text-black"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Quay lại lịch sử đơn hàng</span>
          </Link>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-medium text-black">
              Đơn Hàng #{order.orderCode}
            </h1>
            <span className="rounded border border-[#eaeaea] bg-[#fafafa] px-2.5 py-0.5 text-[11px] font-semibold text-black uppercase">
              {order.status?.name || order.status?.code}
            </span>
            <span className="rounded border border-[#eaeaea] bg-[#fafafa] px-2.5 py-0.5 text-[11px] font-semibold text-[#333333] uppercase">
              {order.paymentStatus?.name || order.paymentStatus?.code}
            </span>
          </div>
          <p className="mt-1 text-xs text-[#71717a]">
            Đặt lúc: {formatDateTime(order.placedAt)}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            to={
              tracking?.shipment.trackingCode
                ? `/track-order/${encodeURIComponent(tracking.shipment.trackingCode)}`
                : '/track-order'
            }
            className="inline-flex h-9 items-center gap-1.5 rounded-md border border-[#eaeaea] bg-white px-3 text-xs font-medium text-[#333333] hover:border-black"
          >
            <Truck className="h-3.5 w-3.5" />
            <span>
              {tracking?.shipment.trackingCode
                ? `Tra cứu #${tracking.shipment.trackingCode}`
                : 'Tra cứu vận đơn'}
            </span>
          </Link>

          <Link
            to={`/support?order=${encodeURIComponent(order.orderCode)}`}
            className="inline-flex h-9 items-center gap-1.5 rounded-md border border-[#eaeaea] bg-white px-3 text-xs font-medium text-[#333333] hover:border-black"
          >
            <MessageSquare className="h-3.5 w-3.5" />
            <span>Cần hỗ trợ</span>
          </Link>

          {canReturn && (
            <Link
              to={`/account/orders/${order.id}/return`}
              className="inline-flex h-9 items-center gap-1.5 rounded-md bg-black px-4 text-xs font-medium text-white hover:bg-[#1f1f1f]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Yêu cầu đổi/trả</span>
            </Link>
          )}

          {canCancel && (
            <button
              type="button"
              onClick={() => {
                setCancelError(null);
                setIsCancelOpen(true);
              }}
              className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-md border border-rose-200 bg-rose-50 px-3.5 text-xs font-medium text-rose-700 hover:bg-rose-100"
            >
              <XCircle className="h-3.5 w-3.5" />
              <span>Huỷ đơn hàng</span>
            </button>
          )}
        </div>
      </div>

      {notice && (
        <div className="rounded-md border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-800">
          {notice}
        </div>
      )}

      {order.cancelledAt && (
        <div className="rounded-md border border-rose-200 bg-rose-50 p-4 text-xs text-rose-900">
          <p className="font-semibold">
            Đơn hàng đã bị huỷ lúc {formatDateTime(order.cancelledAt)}
          </p>
          {order.cancelReason && (
            <p className="mt-1 text-rose-800">Lý do: {order.cancelReason}</p>
          )}
        </div>
      )}

      {isCompletedOrder && (
        <div className="flex items-start gap-2.5 rounded-md border border-emerald-200 bg-emerald-50 p-4 text-xs text-emerald-900">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
          <div>
            <p className="font-semibold">
              Đơn hàng đã hoàn tất vòng đời giao dịch
            </p>
            <p className="mt-0.5 text-emerald-800">
              Thời hạn đổi/trả cho đơn hàng này đã kết thúc và không còn khả
              dụng.
            </p>
          </div>
        </div>
      )}

      {/* Embedded Shipment Tracking Timeline (US-22) */}
      <section aria-label="Hành trình vận chuyển" className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-semibold tracking-[0.08em] text-[#71717a] uppercase">
            Hành trình vận chuyển &amp; vị trí đơn hàng
          </h2>
        </div>

        {isTrackingLoading ? (
          <div className="space-y-3 rounded-md border border-[#eaeaea] bg-[#fafafa] p-5">
            <div className="h-5 w-44 animate-pulse rounded bg-[#eeeeee]" />
            <div className="h-24 animate-pulse rounded bg-[#eeeeee]" />
          </div>
        ) : isTrackingError ? (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
            <span>
              Không thể tải dữ liệu hành trình vận chuyển vào lúc này.
            </span>
            <button
              type="button"
              onClick={() => refetchTracking()}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded border border-amber-300 bg-white px-3 py-1 font-medium text-amber-900 hover:bg-amber-100"
            >
              <RefreshCw className="h-3 w-3" />
              <span>Tải lại</span>
            </button>
          </div>
        ) : tracking ? (
          <ShipmentTimelinePanel
            timeline={tracking}
            compact
            showExternalCarrierLink
            detailLinkToTrackingPage
          />
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-dashed border-[#d4d4d8] bg-[#fafafa] p-4 text-xs text-[#52525b]">
            <div className="flex items-center gap-2.5">
              <Truck className="h-4 w-4 shrink-0 text-[#71717a]" />
              <span>
                {order.cancelledAt
                  ? 'Đơn hàng đã bị hủy nên không phát sinh mã vận đơn.'
                  : 'Đơn hàng chưa có mã vận đơn. Lịch trình chi tiết sẽ hiển thị ngay khi đơn được bàn giao cho đơn vị vận chuyển.'}
              </span>
            </div>
            <Link
              to="/track-order"
              className="font-semibold text-black underline underline-offset-4 hover:text-[#52525b]"
            >
              Tra cứu theo mã khác
            </Link>
          </div>
        )}
      </section>

      {/* Recipient & Pricing Info */}
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <div className="rounded-md border border-[#eaeaea] bg-[#fafafa] p-4 text-xs">
          <p className="flex items-center gap-1.5 text-[10px] font-semibold tracking-wider text-[#71717a] uppercase">
            <MapPin className="h-3.5 w-3.5" />
            <span>Thông tin nhận hàng</span>
          </p>
          <p className="mt-2 text-sm font-semibold text-black">
            {order.recipient.name}
          </p>
          <p className="mt-1 text-[#333333]">SĐT: {order.recipient.phone}</p>
          <p className="mt-1 text-[#333333]">{order.recipient.address}</p>
          {order.recipient.note && (
            <p className="mt-2 border-t border-[#eaeaea] pt-2 text-[#71717a]">
              Ghi chú: {order.recipient.note}
            </p>
          )}
        </div>

        <div className="rounded-md border border-[#eaeaea] bg-[#fafafa] p-4 text-xs">
          <p className="text-[10px] font-semibold tracking-wider text-[#71717a] uppercase">
            Chi tiết thanh toán
          </p>
          <div className="mt-2 space-y-1.5">
            <div className="flex justify-between text-[#71717a]">
              <span>Tạm tính</span>
              <span className="font-medium text-black">
                {formatVND(order.pricing.subtotal)}
              </span>
            </div>
            <div className="flex justify-between text-[#71717a]">
              <span>Giảm giá</span>
              <span className="font-medium text-black">
                -{formatVND(order.pricing.discountTotal)}
              </span>
            </div>
            <div className="flex justify-between text-[#71717a]">
              <span>Phí vận chuyển</span>
              <span className="font-medium text-black">
                {formatVND(order.pricing.shippingFee)}
              </span>
            </div>
            <div className="flex justify-between border-t border-[#eaeaea] pt-2 text-sm font-bold text-black">
              <span>Tổng cộng</span>
              <span>{formatVND(order.pricing.grandTotal)}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Purchased Items List */}
      <div className="space-y-3">
        <h2 className="text-xs font-semibold tracking-[0.08em] text-[#71717a] uppercase">
          Sản phẩm đã đặt ({order.items.length})
        </h2>
        {statusCode !== 'DELIVERED' && (
          <p className="mb-3 text-xs text-neutral-600">
            Chỉ có thể đánh giá sản phẩm khi đơn ở trạng thái Đã giao.
          </p>
        )}
        <div className="divide-y divide-[#eaeaea] rounded-md border border-[#eaeaea]">
          {order.items.map((item) => (
            <div key={item.id} className="min-w-0 space-y-3 p-4 text-xs">
              <div className="flex items-center justify-between gap-4 text-xs">
                <div className="flex items-center gap-3.5">
                  <img
                    src={item.imageUrl || FALLBACK_IMAGE}
                    alt={item.productName}
                    onError={(e) => {
                      if (e.currentTarget.src !== FALLBACK_IMAGE) {
                        e.currentTarget.src = FALLBACK_IMAGE;
                      }
                    }}
                    className="h-16 w-12 shrink-0 bg-[#f3f3f3] object-cover"
                  />
                  <div>
                    <p className="text-sm font-semibold text-black">
                      {item.productName}
                    </p>
                    <p className="mt-0.5 text-[#71717a]">
                      SKU: {item.sku}{' '}
                      {item.attributesSummary
                        ? `• ${item.attributesSummary}`
                        : ''}
                    </p>
                    <p className="mt-0.5 text-[#333333]">
                      {formatVND(item.unitPrice)} × {item.quantity}
                    </p>
                  </div>
                </div>
                <span className="text-sm font-bold text-black">
                  {formatVND(item.lineTotal)}
                </span>
              </div>
              {statusCode === 'DELIVERED' && (
                <PurchaseReview
                  orderId={order.id}
                  itemId={item.id}
                  name={item.productName}
                />
              )}
            </div>
          ))}
        </div>
      </div>

      {isCancelOpen && (
        <CancelOrderModal
          key={order.id}
          isOpen
          orderCode={order.orderCode}
          paymentStatusCode={order.paymentStatus?.code}
          grandTotal={order.pricing.grandTotal}
          isSubmitting={cancelMutation.isPending}
          errorMessage={cancelError}
          onClose={() => setIsCancelOpen(false)}
          onConfirm={handleConfirmCancel}
        />
      )}
    </div>
  );
};
