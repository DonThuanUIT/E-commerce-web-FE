import { statusLabel } from '../../../shared/i18n/labels.ts';
import { msg } from '../../../shared/i18n/language.ts';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  ExternalLink,
  MapPin,
  RefreshCw,
  ShieldAlert,
  Truck,
} from 'lucide-react';
import {
  getShipmentStatusLabel,
  isSafeExternalUrl,
  isTerminalShipmentStatus,
  normalizeShipmentStatusCode,
  sortTrackingEventsDesc,
} from '../../order/utils/shipmentStatus';
import { useStaffPermission } from '../../staffAuth/hooks/useStaffPermission';
import {
  useAdminOrderShipment,
  useAdminShipmentTimeline,
} from '../hooks/useAdminShipments';
import type { AdminOrderDetail } from '../types/adminOrderType';
import {
  formatAdminDateTime,
  formatAdminVND,
} from '../utils/adminOrderFormatters';
import {
  canOrderHaveShipment,
  getAdminShipmentBadgeClass,
  getShipmentErrorMessage,
} from '../utils/adminShipmentHelpers';
import { AdminCreateShipmentForm } from './adminCreateShipmentForm';
import { AdminTrackingEventForm } from './adminTrackingEventForm';

interface AdminOrderShipmentSectionProps {
  order: AdminOrderDetail;
}

export function AdminOrderShipmentSection({
  order,
}: AdminOrderShipmentSectionProps) {
  const hasShipmentRead = useStaffPermission('shipment:read');
  const hasShipmentWrite = useStaffPermission('shipment:write');
  const canReadShipment = hasShipmentRead || hasShipmentWrite;

  const orderStatusCode = order.status.code.toUpperCase();
  const shouldFetchShipment =
    canReadShipment && canOrderHaveShipment(orderStatusCode);

  const shipmentQuery = useAdminOrderShipment(order.id, shouldFetchShipment);
  const shipment = shouldFetchShipment ? (shipmentQuery.data ?? null) : null;

  const timelineQuery = useAdminShipmentTimeline(
    shipment?.trackingCode,
    Boolean(shipment?.trackingCode),
  );

  const [copiedTracking, setCopiedTracking] = useState(false);
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);

  const handleCopyTracking = (code: string) => {
    navigator.clipboard?.writeText(code);
    setCopiedTracking(true);
    setTimeout(() => setCopiedTracking(false), 1500);
  };

  const shipmentStatusCode = shipment
    ? normalizeShipmentStatusCode(shipment.status, shipment.statusName)
    : null;
  const shipmentStatusLabel = shipment
    ? getShipmentStatusLabel(shipment.status, shipment.statusName)
    : null;
  const isTerminal = shipment
    ? isTerminalShipmentStatus(shipment.status, shipment.statusName)
    : false;

  const timelineMatchesShipment =
    Boolean(shipment) && timelineQuery.data?.shipment.id === shipment?.id;
  const sortedEvents = timelineMatchesShipment
    ? sortTrackingEventsDesc(timelineQuery.data?.events ?? [])
    : [];

  return (
    <section
      data-testid="admin-order-shipment-section"
      className="overflow-hidden rounded-lg border border-[#e5e7eb] bg-surface-container-lowest shadow-sm"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#e5e7eb] bg-surface-container-low px-5 py-3.5">
        <div className="flex items-center gap-2">
          <Truck className="h-4 w-4 text-on-surface" />
          <h2 className="font-label-md font-semibold uppercase text-on-surface">
            {msg('Shipment & tracking')}
          </h2>
        </div>

        {shipment && (
          <button
            type="button"
            onClick={() => {
              shipmentQuery.refetch();
              timelineQuery.refetch();
            }}
            disabled={shipmentQuery.isRefetching || timelineQuery.isRefetching}
            className="inline-flex cursor-pointer items-center gap-1 rounded border border-[#e5e7eb] bg-white px-2.5 py-1 font-label-sm uppercase text-secondary transition hover:text-on-surface disabled:opacity-50"
          >
            <RefreshCw
              className={`h-3 w-3 ${
                shipmentQuery.isRefetching || timelineQuery.isRefetching
                  ? 'animate-spin'
                  : ''
              }`}
            />
            {msg('Sync')}
          </button>
        )}
      </div>

      <div className="space-y-5 p-5">
        {feedbackMessage && (
          <div
            role="status"
            className="flex items-center justify-between gap-3 rounded-md border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs text-emerald-900"
          >
            <span>{feedbackMessage}</span>
            <button
              type="button"
              onClick={() => setFeedbackMessage(null)}
              className="cursor-pointer font-medium underline underline-offset-2"
            >
              {msg('Close')}
            </button>
          </div>
        )}

        {!canReadShipment ? (
          <div className="flex items-start gap-2.5 rounded-md border border-[#e5e7eb] bg-surface-container-low p-4 text-xs text-secondary">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-secondary" />
            <p>
              {msg('You need')} <code>shipment:read</code>{' '}
              {msg('to view or update shipments.')}
            </p>
          </div>
        ) : orderStatusCode === 'PENDING' || orderStatusCode === 'CONFIRMED' ? (
          <div className="rounded-md border border-[#e5e7eb] bg-surface-container-low p-4 text-xs text-secondary">
            <p className="font-medium text-on-surface">
              {msg('Cannot create shipment at status')}{' '}
              {statusLabel(order.status)}
            </p>
            <p className="mt-1">
              {msg('Confirm the order and move it to')}{' '}
              <strong>{msg('Packing')}</strong> {msg('to create a shipment.')}
            </p>
          </div>
        ) : orderStatusCode === 'PACKING' ? (
          hasShipmentWrite ? (
            <AdminCreateShipmentForm
              orderId={order.id}
              defaultShippingFee={order.pricing.shippingFee}
              onCreated={(created) => {
                setFeedbackMessage(
                  msg(
                    'Shipment #{0} ({1}) created. Order is now shipping.',
                    created.trackingCode,
                    created.carrierName,
                  ),
                );
              }}
            />
          ) : (
            <div className="rounded-md border border-[#e5e7eb] bg-surface-container-low p-4 text-xs text-secondary">
              {msg('Packing in progress. You need')} <code>shipment:write</code>{' '}
              {msg('to create a shipment.')}
            </div>
          )
        ) : shipmentQuery.isLoading ? (
          <div className="h-32 animate-pulse rounded-md bg-surface-container" />
        ) : shipmentQuery.isError ? (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-rose-200 bg-rose-50 p-4 text-xs text-rose-800">
            <span>
              {getShipmentErrorMessage(
                shipmentQuery.error,
                msg('Could not load shipment.'),
              )}
            </span>
            <button
              type="button"
              onClick={() => shipmentQuery.refetch()}
              className="inline-flex cursor-pointer items-center gap-1 rounded border border-rose-300 bg-white px-2.5 py-1 font-medium text-rose-800 hover:bg-rose-100"
            >
              <RefreshCw className="h-3 w-3" />
              {msg('Retry')}
            </button>
          </div>
        ) : !shipment ? (
          <div className="rounded-md border border-[#e5e7eb] bg-surface-container-low p-4 text-xs text-secondary">
            {orderStatusCode === 'CANCELLED'
              ? msg('Order cancelled before shipment.')
              : msg('No shipment yet.')}
          </div>
        ) : (
          <div className="space-y-5">
            {/* Shipment Summary Card */}
            <div className="rounded-md border border-[#e5e7eb] bg-surface-container-low/50 p-4">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="space-y-1">
                  <p className="font-label-sm uppercase text-secondary">
                    {shipment.carrierName} ({shipment.carrierCode})
                  </p>
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      data-testid="admin-shipment-tracking-code"
                      className="font-mono text-base font-bold text-on-surface"
                    >
                      {shipment.trackingCode}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCopyTracking(shipment.trackingCode)}
                      className="inline-flex cursor-pointer items-center gap-1 rounded border border-[#e5e7eb] bg-white px-2 py-0.5 font-label-sm uppercase text-secondary hover:text-on-surface"
                    >
                      {copiedTracking ? (
                        <Check className="h-3 w-3 text-emerald-700" />
                      ) : (
                        <Copy className="h-3 w-3" />
                      )}
                      {copiedTracking ? msg('Copied') : msg('Copy')}
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <span
                    data-testid="admin-shipment-status-badge"
                    className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${getAdminShipmentBadgeClass(
                      shipmentStatusCode,
                    )}`}
                  >
                    <span>{shipmentStatusLabel}</span>
                    <span className="font-mono text-[10px]">
                      ({shipmentStatusCode})
                    </span>
                  </span>
                </div>
              </div>

              <div className="mt-4 grid gap-3 border-t border-[#e5e7eb] pt-3 text-xs sm:grid-cols-2 lg:grid-cols-4">
                <div>
                  <span className="block text-secondary">
                    {msg('Actual fee')}
                  </span>
                  <span className="font-mono font-semibold text-on-surface">
                    {shipment.shippingFeeActual != null
                      ? formatAdminVND(shipment.shippingFeeActual)
                      : '--'}
                  </span>
                </div>
                <div>
                  <span className="block text-secondary">{msg('Packed')}</span>
                  <span className="font-mono text-on-surface">
                    {shipment.packedAt
                      ? formatAdminDateTime(shipment.packedAt)
                      : '--'}
                  </span>
                </div>
                <div>
                  <span className="block text-secondary">
                    {msg('Handed over')}
                  </span>
                  <span className="font-mono text-on-surface">
                    {shipment.shippedAt
                      ? formatAdminDateTime(shipment.shippedAt)
                      : '--'}
                  </span>
                </div>
                <div>
                  <span className="block text-secondary">
                    {msg('Delivered')}
                  </span>
                  <span className="font-mono text-on-surface">
                    {shipment.deliveredAt
                      ? formatAdminDateTime(shipment.deliveredAt)
                      : '--'}
                  </span>
                </div>
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-[#e5e7eb] pt-3">
                <Link
                  to={`/track-order/${encodeURIComponent(shipment.trackingCode)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded border border-[#e5e7eb] bg-white px-2.5 py-1 text-xs font-medium text-on-surface transition hover:border-primary"
                >
                  <Truck className="h-3.5 w-3.5" />
                  {msg('Customer tracking')}
                </Link>
                {isSafeExternalUrl(shipment.trackingUrl) && (
                  <a
                    href={shipment.trackingUrl!}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded border border-[#e5e7eb] bg-white px-2.5 py-1 text-xs font-medium text-on-surface transition hover:border-primary"
                  >
                    <span>{msg('Carrier website')}</span>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                )}
              </div>
            </div>

            {/* Incident / Terminal Status Banners */}
            {shipmentStatusCode === 'DELIVERY_FAILED' && (
              <div
                role="alert"
                data-testid="admin-shipment-incident-banner"
                className="flex items-start gap-2.5 rounded-md border border-orange-200 bg-orange-50 px-4 py-3 text-xs text-orange-900"
              >
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-orange-600" />
                <div>
                  <p className="font-semibold">
                    {msg('Delivery failed — action needed')}
                  </p>
                  <p className="mt-0.5 text-orange-800">
                    {msg('Shipment still open. Select')}{' '}
                    <strong>
                      {getShipmentStatusLabel(null, 'DELIVERING')}
                    </strong>{' '}
                    {msg('to retry,')}{' '}
                    <strong>{getShipmentStatusLabel(null, 'DELIVERED')}</strong>{' '}
                    {msg('on success or')}{' '}
                    <strong>{getShipmentStatusLabel(null, 'RETURNED')}</strong>{' '}
                    {msg('on return.')}
                  </p>
                </div>
              </div>
            )}

            {isTerminal && (
              <div
                data-testid="admin-shipment-terminal-banner"
                className={`flex items-start gap-2.5 rounded-md border px-4 py-3 text-xs ${
                  shipmentStatusCode === 'DELIVERED'
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                    : 'border-rose-200 bg-rose-50 text-rose-900'
                }`}
              >
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                <p>
                  {msg('Final shipment status (')}
                  <strong>{shipmentStatusLabel}</strong>
                  {msg('). Further changes are disabled.')}
                </p>
              </div>
            )}

            {/* Manual Tracking Event Update Form */}
            {!isTerminal &&
              (hasShipmentWrite ? (
                <AdminTrackingEventForm
                  key={`${shipment.id}-${shipmentStatusCode}`}
                  orderId={order.id}
                  shipment={shipment}
                  onSuccess={(createdEvent) => {
                    const eventStatusLabel = getShipmentStatusLabel(
                      createdEvent.status,
                      createdEvent.statusName,
                    );
                    setFeedbackMessage(
                      createdEvent.statusName.toUpperCase() === 'DELIVERED'
                        ? msg('Shipment and order marked delivered.')
                        : msg(
                            'Added event {0} at {1}.',
                            eventStatusLabel,
                            createdEvent.location || msg('post office'),
                          ),
                    );
                  }}
                />
              ) : (
                <div className="rounded-md border border-[#e5e7eb] bg-surface-container-low p-3 text-xs text-secondary">
                  {msg('Read only. You need')} <code>shipment:write</code>{' '}
                  {msg('to add tracking events.')}
                </div>
              ))}

            {/* Tracking Events Vertical Timeline */}
            <div className="space-y-3 border-t border-[#e5e7eb] pt-4">
              <div className="flex items-center justify-between">
                <h3 className="font-label-sm font-semibold uppercase text-secondary">
                  {msg('Tracking events (')}
                  {sortedEvents.length})
                </h3>
                <span className="text-[11px] text-secondary">
                  {msg('Latest first')}
                </span>
              </div>

              {timelineQuery.isLoading ? (
                <div className="h-20 animate-pulse rounded bg-surface-container" />
              ) : timelineQuery.isError ? (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">
                  <span>{msg('Could not load tracking events.')}</span>
                  <button
                    type="button"
                    onClick={() => timelineQuery.refetch()}
                    className="cursor-pointer rounded border border-rose-300 bg-white px-2 py-0.5 font-medium"
                  >
                    {msg('Retry')}
                  </button>
                </div>
              ) : sortedEvents.length === 0 ? (
                <p className="text-xs text-secondary">
                  {msg('No tracking events yet.')}
                </p>
              ) : (
                <ol
                  data-testid="admin-shipment-events-list"
                  className="relative ml-2.5 space-y-4 border-l-2 border-[#e5e7eb] pl-5"
                >
                  {sortedEvents.map((ev, idx) => {
                    const evCode = normalizeShipmentStatusCode(
                      ev.status,
                      ev.statusName,
                    );
                    const evLabel = getShipmentStatusLabel(
                      ev.status,
                      ev.statusName,
                    );
                    return (
                      <li key={ev.id} className="relative">
                        <span
                          className={`absolute top-1 -left-[27px] h-3 w-3 rounded-full border-2 border-white ${
                            idx === 0 ? 'bg-primary' : 'bg-outline-variant'
                          }`}
                        />
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-xs font-semibold text-on-surface">
                              {evLabel}
                            </span>
                            <span
                              className={`rounded-full border px-2 py-0.5 font-mono text-[10px] font-semibold ${getAdminShipmentBadgeClass(
                                evCode,
                              )}`}
                            >
                              {evCode}
                            </span>
                          </div>
                          <span className="inline-flex items-center gap-1 font-mono text-[11px] text-secondary">
                            <Clock className="h-3 w-3" />
                            {formatAdminDateTime(ev.occurredAt)}
                          </span>
                        </div>
                        {ev.location && (
                          <p className="mt-1 flex items-center gap-1 text-xs text-on-surface">
                            <MapPin className="h-3 w-3 shrink-0 text-secondary" />
                            <span>{ev.location}</span>
                          </p>
                        )}
                        {ev.description && (
                          <p className="mt-0.5 text-xs text-secondary">
                            {ev.description}
                          </p>
                        )}
                      </li>
                    );
                  })}
                </ol>
              )}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
