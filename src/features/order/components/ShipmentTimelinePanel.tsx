import { msg } from '../../../shared/i18n/language.ts';
import React from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  ExternalLink,
  MapPin,
  PackageCheck,
  RotateCcw,
  Truck,
  XCircle,
} from 'lucide-react';
import { formatDateTime } from '../../../shared/utils/formatters';
import type { ShipmentTrackingTimeline } from '../types/orderType';
import {
  SHIPMENT_TIMELINE_MILESTONES,
  getShipmentStatusLabel,
  getShipmentStepIndex,
  isSafeExternalUrl,
  isTerminalNegativeShipmentStatus,
  normalizeShipmentStatusCode,
  sortTrackingEventsDesc,
} from '../utils/shipmentStatus';

interface ShipmentTimelinePanelProps {
  timeline: ShipmentTrackingTimeline;
  compact?: boolean;
  showExternalCarrierLink?: boolean;
  detailLinkToTrackingPage?: boolean;
}

function getStatusToneClasses(statusCode: string): string {
  switch (statusCode) {
    case 'DELIVERED':
      return 'border-ok/40 bg-mist-light text-ok';
    case 'DELIVERY_FAILED':
      return 'border-warn/40 bg-mist-light text-warn';
    case 'IN_TRANSIT':
    case 'DELIVERING':
    case 'PICKED_UP':
      return 'border-warn/40 bg-mist-light text-warn';
    case 'CANCELLED':
      return 'border-danger/40 bg-mist-light text-danger';
    case 'RETURNED':
      return 'border-info/40 bg-mist-light text-info';
    default:
      return 'border-line bg-mist-light text-ink';
  }
}

export const ShipmentTimelinePanel: React.FC<ShipmentTimelinePanelProps> = ({
  timeline,
  compact = false,
  showExternalCarrierLink = true,
  detailLinkToTrackingPage = false,
}) => {
  const { shipment } = timeline;
  const sortedEvents = sortTrackingEventsDesc(timeline.events);
  const latestEvent = sortedEvents[0] ?? null;

  const shipmentStatusCode = normalizeShipmentStatusCode(
    shipment.status,
    shipment.statusName,
  );
  const shipmentStatusLabel = getShipmentStatusLabel(
    shipment.status,
    shipment.statusName,
  );
  const activeStepIndex = getShipmentStepIndex(
    shipment.status,
    shipment.statusName,
  );
  const isNegativeTerminal = isTerminalNegativeShipmentStatus(
    shipment.status,
    shipment.statusName,
  );

  return (
    <div
      className={`space-y-6 rounded-xs border border-line bg-white ${
        compact ? 'p-5' : 'p-6'
      }`}
    >
      {/* Shipment Summary Header */}
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-line pb-5">
        <div className="space-y-1">
          <p className="text-[13px] font-semibold text-ink-soft">
            {msg('Carrier:')} {shipment.carrierName} ({shipment.carrierCode})
          </p>
          <h2
            className={`${compact ? 'text-lg' : 'text-xl'} font-bold text-ink`}
          >
            {msg('Shipment #')}
            {shipment.trackingCode}
          </h2>
          <div className="flex flex-wrap gap-x-4 gap-y-1 pt-1 text-sm text-ink-soft">
            {shipment.packedAt && (
              <span>
                {msg('Packed:')} {formatDateTime(shipment.packedAt)}
              </span>
            )}
            {shipment.shippedAt && (
              <span>
                {msg('Handed over:')} {formatDateTime(shipment.shippedAt)}
              </span>
            )}
            {shipment.deliveredAt && (
              <span>
                {msg('Delivered:')} {formatDateTime(shipment.deliveredAt)}
              </span>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`inline-flex items-center gap-1.5 rounded-xs border px-3 py-1 text-sm font-semibold ${getStatusToneClasses(
              shipmentStatusCode,
            )}`}
          >
            {shipmentStatusCode === 'CANCELLED' ? (
              <XCircle className="h-3.5 w-3.5" />
            ) : shipmentStatusCode === 'RETURNED' ? (
              <RotateCcw className="h-3.5 w-3.5" />
            ) : shipmentStatusCode === 'DELIVERY_FAILED' ? (
              <AlertTriangle className="h-3.5 w-3.5" />
            ) : (
              <PackageCheck className="h-3.5 w-3.5" />
            )}
            <span>{shipmentStatusLabel}</span>
            <span className="rounded-xs bg-ink/5 px-1.5 py-0.5 type-num text-[13px]">
              {shipmentStatusCode}
            </span>
          </span>

          {detailLinkToTrackingPage && (
            <Link
              to={`/track-order/${encodeURIComponent(shipment.trackingCode)}`}
              className="inline-flex h-8 items-center gap-1.5 rounded-xs border border-line bg-white px-3 text-sm font-medium text-ink transition hover:border-ink"
            >
              <Truck className="h-3.5 w-3.5" />
              <span>{msg('Open tracking')}</span>
            </Link>
          )}

          {showExternalCarrierLink &&
            isSafeExternalUrl(shipment.trackingUrl) && (
              <a
                href={shipment.trackingUrl!}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-8 items-center gap-1.5 rounded-xs border border-line bg-white px-3 text-sm font-medium text-ink transition hover:border-ink"
              >
                <span>{msg('Carrier website')}</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            )}
        </div>
      </div>

      {/* Latest Location Highlight Banner */}
      {latestEvent && (
        <div className="rounded-xs border border-line bg-mist-light p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="flex items-center gap-1.5 text-[13px] font-semibold text-ink-soft">
              <MapPin className="h-3.5 w-3.5 text-ink" />
              <span>{msg('Latest location')}</span>
            </p>
            <span className="flex items-center gap-1 text-[13px] text-ink-soft">
              <Clock className="h-3 w-3" />
              <span>{formatDateTime(latestEvent.occurredAt)}</span>
            </span>
          </div>

          <div className="mt-2 flex flex-wrap items-center gap-2">
            <p className="text-sm font-semibold text-ink">
              {latestEvent.location || msg('Updating location')}
            </p>
            <span
              className={`rounded-xs border px-2 py-0.5 type-num text-[13px] font-semibold ${getStatusToneClasses(
                normalizeShipmentStatusCode(
                  latestEvent.status,
                  latestEvent.statusName,
                ),
              )}`}
            >
              {normalizeShipmentStatusCode(
                latestEvent.status,
                latestEvent.statusName,
              )}
            </span>
          </div>

          {latestEvent.description && (
            <p className="mt-1 text-sm text-ink-soft">
              {latestEvent.description}
            </p>
          )}
        </div>
      )}

      {/* 5-Step Progress Stepper or Terminal Exception Banner */}
      {isNegativeTerminal ? (
        <div className="rounded-xs border border-danger/40 bg-mist-light px-4 py-3 text-sm text-danger">
          <p className="font-semibold">{shipmentStatusLabel}</p>
          <p className="mt-0.5 text-danger">
            {shipmentStatusCode === 'CANCELLED'
              ? msg('Shipment cancelled before dispatch.')
              : msg('Parcel in transit.')}
          </p>
        </div>
      ) : (
        <div className="space-y-3" aria-label={msg('Delivery progress')}>
          {shipmentStatusCode === 'DELIVERY_FAILED' && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xs border border-warn/40 bg-mist-light px-4 py-3 text-sm text-warn"
            >
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-warn" />
              <div>
                <p className="font-semibold">
                  {msg('Delivery failed — awaiting retry')}
                </p>
                <p className="mt-0.5 text-warn">
                  {msg(
                    'Delivery attempt failed. Check for updates or contact support.',
                  )}
                </p>
              </div>
            </div>
          )}
          <ol className="grid grid-cols-2 gap-3 sm:grid-cols-5">
            {SHIPMENT_TIMELINE_MILESTONES.map((step, index) => {
              const isReached =
                activeStepIndex >= 0 && index <= activeStepIndex;
              const isCurrent = index === activeStepIndex;

              return (
                <li
                  key={step.code}
                  className={`rounded-xs border px-3 py-2.5 transition ${
                    isCurrent
                      ? 'border-ink bg-wine text-white'
                      : isReached
                        ? 'border-field bg-mist-light text-ink'
                        : 'border-line bg-white text-ink-soft'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span
                      className={`type-num text-[13px] font-semibold ${
                        isCurrent ? 'text-white/80' : ''
                      }`}
                    >
                      0{index + 1}
                    </span>
                    <CheckCircle2
                      className={`h-3.5 w-3.5 ${
                        isCurrent
                          ? 'text-white'
                          : isReached
                            ? 'text-ok'
                            : 'text-line-muted'
                      }`}
                    />
                  </div>
                  <p className="mt-1.5 text-sm font-semibold">{step.label}</p>
                  <p
                    className={`mt-0.5 type-num text-[13px] ${
                      isCurrent ? 'text-white/75' : 'text-ink-soft'
                    }`}
                  >
                    {step.code}
                  </p>
                </li>
              );
            })}
          </ol>
        </div>
      )}

      {/* Vertical Tracking Events Timeline */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-ink-soft">
            {msg('Detailed tracking')}
          </h3>
          <span className="text-[13px] text-ink-soft">
            {sortedEvents.length} {msg('updates')}
          </span>
        </div>

        {sortedEvents.length === 0 ? (
          <p className="text-sm text-ink-soft">
            {msg('No tracking events yet.')}
          </p>
        ) : (
          <ol className="relative ml-3 space-y-6 border-l border-line pl-6">
            {sortedEvents.map((event, idx) => {
              const eventCode = normalizeShipmentStatusCode(
                event.status,
                event.statusName,
              );
              const eventLabel = getShipmentStatusLabel(
                event.status,
                event.statusName,
              );

              return (
                <li key={event.id} className="relative">
                  <span
                    className={`absolute -left-[31px] flex h-4 w-4 items-center justify-center rounded-full border ${
                      idx === 0
                        ? 'border-ink bg-wine text-white'
                        : 'border-line bg-white text-ink-soft'
                    }`}
                  >
                    <CheckCircle2 className="h-2.5 w-2.5" />
                  </span>

                  <div className="flex flex-col justify-between gap-1 sm:flex-row sm:items-baseline">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-semibold text-ink">
                        {eventLabel}
                      </p>
                      <span
                        className={`rounded-xs border px-1.5 py-0.5 type-num text-[13px] font-semibold ${getStatusToneClasses(
                          eventCode,
                        )}`}
                      >
                        {eventCode}
                      </span>
                    </div>
                    <span className="text-[13px] text-ink-soft">
                      {formatDateTime(event.occurredAt)}
                    </span>
                  </div>

                  {event.location && (
                    <p className="mt-1 flex items-center gap-1 text-sm font-medium text-ink">
                      <MapPin className="h-3 w-3 shrink-0 text-ink-soft" />
                      <span>{event.location}</span>
                    </p>
                  )}

                  {event.description && (
                    <p className="mt-1 text-sm leading-relaxed text-ink-soft">
                      {event.description}
                    </p>
                  )}
                </li>
              );
            })}
          </ol>
        )}
      </div>
    </div>
  );
};
