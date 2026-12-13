import React, { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  CheckCircle2,
  ExternalLink,
  MapPin,
  PackageCheck,
  Search,
  Truck,
} from 'lucide-react';
import { formatDateTime } from '../../../shared/utils/formatters';
import { useShipmentTracking } from '../hooks/useOrders';

/**
 * Public Shipment Tracking page implementing US-22 (`GET /api/v1/shipments/track/{trackingCode}`).
 */
export const ShipmentTrackingView: React.FC = () => {
  const { trackingCode: paramCode } = useParams<{ trackingCode?: string }>();
  const navigate = useNavigate();

  const [inputCode, setInputCode] = useState(paramCode || '');
  const activeCode = paramCode?.trim() || '';

  const {
    data: timeline,
    isLoading,
    isError,
    error,
  } = useShipmentTracking(activeCode);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = inputCode.trim();
    if (!trimmed) return;
    navigate(`/track-order/${encodeURIComponent(trimmed)}`);
  };

  return (
    <main className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <div className="mb-8 border-b border-[#eaeaea] pb-6 text-center">
        <p className="text-[11px] font-semibold tracking-[0.08em] text-[#71717a] uppercase">
          ATELIER LOGISTICS TELEMETRY
        </p>
        <h1 className="mt-1 text-3xl font-medium tracking-tight text-black">
          Tra Cứu Hành Trình Vận Đơn
        </h1>
        <p className="mt-2 text-xs text-[#71717a]">
          Nhập mã vận đơn từ đơn vị vận chuyển để theo dõi trạng thái và vị trí
          đơn hàng theo thời gian thực.
        </p>

        <form
          onSubmit={handleSearch}
          className="mx-auto mt-6 flex max-w-xl gap-2"
        >
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#71717a]" />
            <input
              type="text"
              value={inputCode}
              onChange={(e) => setInputCode(e.target.value)}
              placeholder="Ví dụ: GHN-2026-0001..."
              className="h-11 w-full rounded-md border border-[#eaeaea] bg-white pr-3 pl-10 text-sm text-[#333333] focus:border-black focus:outline-none"
            />
          </div>
          <button
            type="submit"
            className="h-11 cursor-pointer rounded-md bg-black px-6 text-xs font-semibold tracking-wider text-white uppercase transition hover:bg-[#1f1f1f]"
          >
            Tra cứu
          </button>
        </form>
      </div>

      {!activeCode ? (
        <div className="rounded-md border border-dashed border-[#cfc4c5] bg-white p-12 text-center">
          <Truck className="mx-auto h-10 w-10 text-[#71717a]" />
          <p className="mt-3 text-sm font-medium text-black">
            Sẵn sàng tra cứu vận đơn
          </p>
          <p className="mt-1 text-xs text-[#71717a]">
            Bạn có thể tìm thấy mã vận đơn trong email xác nhận giao hàng hoặc
            chi tiết đơn hàng.
          </p>
        </div>
      ) : isLoading ? (
        <div className="space-y-4 rounded-md border border-[#eaeaea] bg-white p-6">
          <div className="h-6 w-48 animate-pulse rounded bg-[#eeeeee]" />
          <div className="h-32 animate-pulse rounded bg-[#eeeeee]" />
        </div>
      ) : isError || !timeline ? (
        <div className="rounded-md border border-rose-200 bg-rose-50 p-8 text-center">
          <p className="text-sm font-semibold text-rose-800">
            Không tìm thấy thông tin cho mã vận đơn &ldquo;{activeCode}&rdquo;
          </p>
          <p className="mt-1 text-xs text-rose-700">
            {error instanceof Error
              ? error.message
              : 'Vui lòng kiểm tra lại ký tự mã vận đơn và thử lại.'}
          </p>
        </div>
      ) : (
        <div className="space-y-6 rounded-md border border-[#eaeaea] bg-white p-6">
          {/* Shipment Summary Header */}
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#eaeaea] pb-5">
            <div className="space-y-1">
              <p className="text-[10px] font-semibold tracking-wider text-[#71717a] uppercase">
                Đơn vị vận chuyển: {timeline.shipment.carrierName} (
                {timeline.shipment.carrierCode})
              </p>
              <h2 className="text-xl font-bold text-black">
                Vận đơn #{timeline.shipment.trackingCode}
              </h2>
              <div className="flex flex-wrap gap-4 pt-1 text-xs text-[#71717a]">
                {timeline.shipment.packedAt && (
                  <span>
                    Đóng gói: {formatDateTime(timeline.shipment.packedAt)}
                  </span>
                )}
                {timeline.shipment.shippedAt && (
                  <span>
                    Bàn giao: {formatDateTime(timeline.shipment.shippedAt)}
                  </span>
                )}
                {timeline.shipment.deliveredAt && (
                  <span>
                    Đã giao: {formatDateTime(timeline.shipment.deliveredAt)}
                  </span>
                )}
              </div>
            </div>

            <div className="flex items-center gap-3">
              <span className="inline-flex items-center gap-1.5 rounded border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800">
                <PackageCheck className="h-3.5 w-3.5" />
                <span>{timeline.shipment.statusName}</span>
              </span>
              {timeline.shipment.trackingUrl && (
                <a
                  href={timeline.shipment.trackingUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-9 items-center gap-1.5 rounded-md border border-[#eaeaea] bg-white px-3 text-xs font-medium text-black hover:border-black"
                >
                  <span>Trang ĐVVC</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              )}
            </div>
          </div>

          {/* Vertical Tracking Events Timeline */}
          <div className="space-y-3">
            <h3 className="text-xs font-semibold tracking-[0.08em] text-[#71717a] uppercase">
              Lịch trình vận chuyển
            </h3>
            {timeline.events.length === 0 ? (
              <p className="text-xs text-[#71717a]">
                Chưa có sự kiện cập nhật mới từ đơn vị vận chuyển.
              </p>
            ) : (
              <ol className="relative ml-3 space-y-6 border-l border-[#eaeaea] pl-6">
                {timeline.events.map((event, idx) => (
                  <li key={event.id} className="relative">
                    <span
                      className={`absolute -left-[31px] flex h-4 w-4 items-center justify-center rounded-full border ${
                        idx === 0
                          ? 'border-black bg-black text-white'
                          : 'border-[#cfc4c5] bg-white text-[#71717a]'
                      }`}
                    >
                      <CheckCircle2 className="h-2.5 w-2.5" />
                    </span>

                    <div className="flex flex-col justify-between gap-1 sm:flex-row sm:items-baseline">
                      <p className="text-sm font-semibold text-black">
                        {event.statusName}
                      </p>
                      <span className="text-[11px] text-[#71717a]">
                        {formatDateTime(event.occurredAt)}
                      </span>
                    </div>

                    {event.location && (
                      <p className="mt-1 flex items-center gap-1 text-xs font-medium text-[#333333]">
                        <MapPin className="h-3 w-3 text-[#71717a]" />
                        <span>{event.location}</span>
                      </p>
                    )}

                    {event.description && (
                      <p className="mt-1 text-xs leading-relaxed text-[#71717a]">
                        {event.description}
                      </p>
                    )}
                  </li>
                ))}
              </ol>
            )}
          </div>
        </div>
      )}
    </main>
  );
};
