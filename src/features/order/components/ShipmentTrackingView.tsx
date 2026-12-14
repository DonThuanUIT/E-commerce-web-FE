import React, { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Search, Truck } from 'lucide-react';
import { useShipmentTracking } from '../hooks/useOrders';
import { ShipmentTimelinePanel } from './ShipmentTimelinePanel';

const SAMPLE_TRACKING_CODE = 'GHN-20261101-0002';

/**
 * Public Shipment Tracking page implementing US-22 (`GET /api/v1/shipments/track/{trackingCode}`).
 */
export const ShipmentTrackingView: React.FC = () => {
  const { trackingCode: paramCode } = useParams<{ trackingCode?: string }>();
  const navigate = useNavigate();

  const [prevParamCode, setPrevParamCode] = useState(paramCode);
  const [inputCode, setInputCode] = useState(paramCode || '');
  if (paramCode !== prevParamCode) {
    setPrevParamCode(paramCode);
    setInputCode(paramCode || '');
  }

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
              placeholder={`Ví dụ: ${SAMPLE_TRACKING_CODE}...`}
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
          <div className="mt-5 flex flex-wrap items-center justify-center gap-2 text-xs text-[#71717a]">
            <span>Mã vận đơn mẫu:</span>
            <button
              type="button"
              onClick={() =>
                navigate(
                  `/track-order/${encodeURIComponent(SAMPLE_TRACKING_CODE)}`,
                )
              }
              className="cursor-pointer rounded border border-[#eaeaea] bg-[#fafafa] px-2.5 py-1 font-mono font-semibold text-black transition hover:border-black"
            >
              {SAMPLE_TRACKING_CODE}
            </button>
          </div>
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
        <ShipmentTimelinePanel timeline={timeline} showExternalCarrierLink />
      )}
    </main>
  );
};
