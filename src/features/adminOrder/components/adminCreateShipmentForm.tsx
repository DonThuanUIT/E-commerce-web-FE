import { useState, type FormEvent } from 'react';
import { RefreshCw, Send, Truck } from 'lucide-react';
import {
  useCreateAdminShipment,
  useShippingCarriers,
} from '../hooks/useAdminShipments';
import type { AdminShipment } from '../types/adminShipmentType';
import {
  generateTrackingCode,
  getShipmentErrorMessage,
  validateCreateShipmentForm,
  type CreateShipmentFormErrors,
} from '../utils/adminShipmentHelpers';

interface AdminCreateShipmentFormProps {
  orderId: string;
  defaultShippingFee?: number | null;
  onCreated?: (shipment: AdminShipment) => void;
}

export function AdminCreateShipmentForm({
  orderId,
  defaultShippingFee,
  onCreated,
}: AdminCreateShipmentFormProps) {
  const carriersQuery = useShippingCarriers(true);
  const createShipment = useCreateAdminShipment();

  const carriers = carriersQuery.data ?? [];
  const [selectedCarrierId, setSelectedCarrierId] = useState('');
  const [trackingCode, setTrackingCode] = useState('');
  const [shippingFeeActual, setShippingFeeActual] = useState(() =>
    defaultShippingFee != null ? String(defaultShippingFee) : '',
  );
  const [errors, setErrors] = useState<CreateShipmentFormErrors>({});

  const effectiveCarrierId = selectedCarrierId || carriers[0]?.id || '';
  const activeCarrier = carriers.find((c) => c.id === effectiveCarrierId);

  function handleGenerateTrackingCode() {
    const generated = generateTrackingCode(activeCarrier?.code);
    setTrackingCode(generated);
    setErrors((prev) => ({ ...prev, trackingCode: undefined }));
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const validationErrors = validateCreateShipmentForm({
      carrierId: effectiveCarrierId,
      trackingCode,
      shippingFeeActual,
    });
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) {
      return;
    }

    const trimmedFee = shippingFeeActual.trim();
    createShipment.mutate(
      {
        orderId,
        payload: {
          carrierId: effectiveCarrierId,
          trackingCode: trackingCode.trim(),
          shippingFeeActual: trimmedFee === '' ? null : Number(trimmedFee),
        },
      },
      {
        onSuccess: (shipment) => {
          onCreated?.(shipment);
        },
      },
    );
  }

  if (carriersQuery.isLoading) {
    return (
      <div className="rounded-md border border-[#e5e7eb] bg-surface-container-low p-4 text-xs text-secondary">
        Đang tải danh sách đơn vị vận chuyển...
      </div>
    );
  }

  if (carriersQuery.isError) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-rose-200 bg-rose-50 p-4 text-xs text-rose-800">
        <span>Không thể tải danh sách đơn vị vận chuyển.</span>
        <button
          type="button"
          onClick={() => carriersQuery.refetch()}
          className="inline-flex cursor-pointer items-center gap-1 rounded border border-rose-300 bg-white px-2.5 py-1 font-medium text-rose-800 hover:bg-rose-100"
        >
          <RefreshCw className="h-3 w-3" />
          Thử lại
        </button>
      </div>
    );
  }

  if (carriers.length === 0) {
    return (
      <div className="rounded-md border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
        Hệ thống chưa có đơn vị vận chuyển nào khả dụng để tạo vận đơn.
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-4 rounded-md border border-blue-200 bg-blue-50/40 p-4"
      noValidate
    >
      <div className="flex items-start gap-2.5">
        <Truck className="mt-0.5 h-4 w-4 shrink-0 text-blue-700" />
        <div>
          <h3 className="text-sm font-semibold text-on-surface">
            Tạo vận đơn &amp; Bàn giao ĐVVC
          </h3>
          <p className="mt-0.5 text-xs text-secondary">
            Đơn hàng đang ở trạng thái <strong>Đang đóng gói</strong>. Tạo vận
            đơn sẽ tự động chuyển đơn sang <strong>Đang giao hàng</strong> và
            ghi mốc <code>Sẵn sàng bàn giao</code>.
          </p>
        </div>
      </div>

      {createShipment.isError && (
        <div
          role="alert"
          className="rounded-md border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800"
        >
          {getShipmentErrorMessage(
            createShipment.error,
            'Không thể tạo vận đơn cho đơn hàng.',
          )}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label
            htmlFor="shipment-carrier"
            className="block font-label-sm uppercase text-secondary"
          >
            Đơn vị vận chuyển *
          </label>
          <select
            id="shipment-carrier"
            data-testid="create-shipment-carrier"
            value={effectiveCarrierId}
            onChange={(e) => {
              setSelectedCarrierId(e.target.value);
              setErrors((prev) => ({ ...prev, carrierId: undefined }));
            }}
            className="mt-1.5 w-full rounded-md border border-[#d1d5db] bg-white px-3 py-2 text-sm text-on-surface focus:border-primary focus:outline-none"
          >
            {carriers.map((carrier) => (
              <option key={carrier.id} value={carrier.id}>
                {carrier.name} ({carrier.code})
              </option>
            ))}
          </select>
          {errors.carrierId && (
            <p className="mt-1 text-xs text-error">{errors.carrierId}</p>
          )}
        </div>

        <div>
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="shipment-tracking-code"
              className="block font-label-sm uppercase text-secondary"
            >
              Mã vận đơn *
            </label>
            <button
              type="button"
              onClick={handleGenerateTrackingCode}
              className="cursor-pointer text-[11px] font-medium text-blue-700 underline underline-offset-2 hover:text-blue-900"
            >
              Tạo mã nhanh
            </button>
          </div>
          <input
            id="shipment-tracking-code"
            data-testid="create-shipment-tracking-code"
            type="text"
            value={trackingCode}
            onChange={(e) => {
              setTrackingCode(e.target.value);
              setErrors((prev) => ({ ...prev, trackingCode: undefined }));
            }}
            placeholder="VD: GHN-20261222-ABCD"
            className="mt-1.5 w-full rounded-md border border-[#d1d5db] bg-white px-3 py-2 font-mono text-sm text-on-surface focus:border-primary focus:outline-none"
          />
          {errors.trackingCode && (
            <p className="mt-1 text-xs text-error">{errors.trackingCode}</p>
          )}
        </div>

        <div>
          <label
            htmlFor="shipment-fee-actual"
            className="block font-label-sm uppercase text-secondary"
          >
            Phí vận chuyển thực tế (VND)
          </label>
          <input
            id="shipment-fee-actual"
            data-testid="create-shipment-fee"
            type="number"
            min={0}
            step={1}
            value={shippingFeeActual}
            onChange={(e) => {
              setShippingFeeActual(e.target.value);
              setErrors((prev) => ({ ...prev, shippingFeeActual: undefined }));
            }}
            placeholder="Để trống nếu chưa chốt phí"
            className="mt-1.5 w-full rounded-md border border-[#d1d5db] bg-white px-3 py-2 font-mono text-sm text-on-surface focus:border-primary focus:outline-none"
          />
          {errors.shippingFeeActual && (
            <p className="mt-1 text-xs text-error">
              {errors.shippingFeeActual}
            </p>
          )}
        </div>
      </div>

      <div className="flex justify-end">
        <button
          type="submit"
          data-testid="submit-create-shipment"
          disabled={createShipment.isPending}
          className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-primary px-4 py-2 font-label-sm uppercase text-on-primary transition hover:bg-neutral-800 disabled:opacity-50"
        >
          <Send className="h-3.5 w-3.5" />
          {createShipment.isPending
            ? 'Đang tạo vận đơn…'
            : 'Tạo vận đơn & Bàn giao'}
        </button>
      </div>
    </form>
  );
}
