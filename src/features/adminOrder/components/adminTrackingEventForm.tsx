import { msg } from '../../../shared/i18n/language.ts';
import { useState, type FormEvent } from 'react';
import { CheckCircle2, PlusCircle } from 'lucide-react';
import { useAddAdminTrackingEvent } from '../hooks/useAdminShipments';
import {
  MANUAL_TRACKING_STATUS_OPTIONS,
  type AdminShipment,
  type AdminShipmentTrackingEvent,
  type ShipmentEventStatusCode,
} from '../types/adminShipmentType';
import {
  getShipmentErrorMessage,
  getSuggestedNextTrackingStatus,
  toIsoFromDateTimeLocal,
  validateTrackingEventForm,
  type TrackingEventFormErrors,
} from '../utils/adminShipmentHelpers';

interface AdminTrackingEventFormProps {
  orderId: string;
  shipment: AdminShipment;
  onSuccess?: (event: AdminShipmentTrackingEvent) => void;
}

export function AdminTrackingEventForm({
  orderId,
  shipment,
  onSuccess,
}: AdminTrackingEventFormProps) {
  const addTrackingEvent = useAddAdminTrackingEvent();
  const [status, setStatus] = useState<ShipmentEventStatusCode>(() =>
    getSuggestedNextTrackingStatus(shipment.statusName),
  );
  const [location, setLocation] = useState('');
  const [description, setDescription] = useState('');
  const [occurredAtLocal, setOccurredAtLocal] = useState('');
  const [errors, setErrors] = useState<TrackingEventFormErrors>({});

  const selectedOption = MANUAL_TRACKING_STATUS_OPTIONS.find(
    (opt) => opt.code === status,
  );

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const validationErrors = validateTrackingEventForm({
      status,
      location,
      description,
      occurredAtLocal,
    });
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) {
      return;
    }

    const occurredAtIso = toIsoFromDateTimeLocal(occurredAtLocal);
    addTrackingEvent.mutate(
      {
        orderId,
        shipmentId: shipment.id,
        trackingCode: shipment.trackingCode,
        payload: {
          status,
          location: location.trim(),
          description: description.trim() ? description.trim() : null,
          occurredAt: occurredAtIso ?? null,
        },
      },
      {
        onSuccess: (createdEvent) => {
          setLocation('');
          setDescription('');
          setOccurredAtLocal('');
          setErrors({});
          onSuccess?.(createdEvent);
        },
      },
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-4 rounded-md border border-[#e5e7eb] bg-surface-container-low/60 p-4"
      noValidate
    >
      <div className="flex items-start gap-2.5">
        <PlusCircle className="mt-0.5 h-4 w-4 shrink-0 text-on-surface" />
        <div>
          <h3 className="text-sm font-semibold text-on-surface">
            {msg('Update tracking manually')}
          </h3>
          <p className="mt-0.5 text-xs text-secondary">
            {msg('Record an event or issue for shipment')}{' '}
            <span className="font-mono font-medium text-on-surface">
              #{shipment.trackingCode}
            </span>
            .
          </p>
        </div>
      </div>

      {addTrackingEvent.isError && (
        <div
          role="alert"
          className="rounded-md border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800"
        >
          {getShipmentErrorMessage(
            addTrackingEvent.error,
            msg('Could not update tracking.'),
          )}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor="tracking-event-status"
            className="block font-label-sm uppercase text-secondary"
          >
            {msg('New status *')}
          </label>
          <select
            id="tracking-event-status"
            data-testid="tracking-event-status"
            value={status}
            onChange={(e) => {
              setStatus(e.target.value as ShipmentEventStatusCode);
              setErrors((prev) => ({ ...prev, status: undefined }));
            }}
            className="mt-1.5 w-full rounded-md border border-[#d1d5db] bg-white px-3 py-2 text-sm text-on-surface focus:border-primary focus:outline-none"
          >
            {MANUAL_TRACKING_STATUS_OPTIONS.map((option) => (
              <option key={option.code} value={option.code}>
                {option.label}
              </option>
            ))}
          </select>
          {selectedOption && (
            <p className="mt-1 text-[11px] text-secondary">
              {selectedOption.hint}
            </p>
          )}
          {errors.status && (
            <p className="mt-1 text-xs text-error">{errors.status}</p>
          )}
        </div>

        <div>
          <label
            htmlFor="tracking-event-occurred-at"
            className="block font-label-sm uppercase text-secondary"
          >
            {msg('Event time (optional)')}
          </label>
          <input
            id="tracking-event-occurred-at"
            data-testid="tracking-event-occurred-at"
            type="datetime-local"
            value={occurredAtLocal}
            onChange={(e) => {
              setOccurredAtLocal(e.target.value);
              setErrors((prev) => ({ ...prev, occurredAtLocal: undefined }));
            }}
            className="mt-1.5 w-full rounded-md border border-[#d1d5db] bg-white px-3 py-2 text-sm text-on-surface focus:border-primary focus:outline-none"
          />
          <p className="mt-1 text-[11px] text-secondary">
            {msg('Leave blank to use current time.')}
          </p>
          {errors.occurredAtLocal && (
            <p className="mt-1 text-xs text-error">{errors.occurredAtLocal}</p>
          )}
        </div>

        <div className="sm:col-span-2">
          <label
            htmlFor="tracking-event-location"
            className="block font-label-sm uppercase text-secondary"
          >
            {msg('Location / Post office *')}
          </label>
          <input
            id="tracking-event-location"
            data-testid="tracking-event-location"
            type="text"
            value={location}
            onChange={(e) => {
              setLocation(e.target.value);
              setErrors((prev) => ({ ...prev, location: undefined }));
            }}
            placeholder={msg('e.g. GHN District 1, Ho Chi Minh City')}
            className="mt-1.5 w-full rounded-md border border-[#d1d5db] bg-white px-3 py-2 text-sm text-on-surface focus:border-primary focus:outline-none"
          />
          {errors.location && (
            <p className="mt-1 text-xs text-error">{errors.location}</p>
          )}
        </div>

        <div className="sm:col-span-2">
          <label
            htmlFor="tracking-event-description"
            className="block font-label-sm uppercase text-secondary"
          >
            {msg('Notes (optional)')}
          </label>
          <textarea
            id="tracking-event-description"
            data-testid="tracking-event-description"
            rows={2}
            value={description}
            onChange={(e) => {
              setDescription(e.target.value);
              setErrors((prev) => ({ ...prev, description: undefined }));
            }}
            placeholder={msg(
              'e.g. Customer requested redelivery tomorrow morning',
            )}
            className="mt-1.5 w-full rounded-md border border-[#d1d5db] bg-white px-3 py-2 text-sm text-on-surface focus:border-primary focus:outline-none"
          />
          {errors.description && (
            <p className="mt-1 text-xs text-error">{errors.description}</p>
          )}
        </div>
      </div>

      {status === 'DELIVERED' && (
        <div className="flex items-start gap-2 rounded-md border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-900">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
          <p>
            {msg('Recording')} <strong>{msg('DELIVERED')}</strong>
            {msg(' automatically sets order status to')}{' '}
            <strong>{msg('DELIVERED')}</strong>{' '}
            {msg('and locks further shipment updates.')}
          </p>
        </div>
      )}

      <div className="flex justify-end">
        <button
          type="submit"
          data-testid="submit-tracking-event"
          disabled={addTrackingEvent.isPending}
          className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-primary px-4 py-2 font-label-sm uppercase text-on-primary transition hover:bg-neutral-800 disabled:opacity-50"
        >
          <PlusCircle className="h-3.5 w-3.5" />
          {addTrackingEvent.isPending ? msg('Updating…') : msg('Save event')}
        </button>
      </div>
    </form>
  );
}
