import { msg } from '../../../shared/i18n/language.ts';
import React from 'react';
import { Link } from 'react-router-dom';
import { ExternalLink } from 'lucide-react';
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
import {
  StatusMark,
  type StatusTone,
} from '../../../shared/components/statusMark';
import { Tape } from '../../../shared/components/tape';

interface ShipmentTimelinePanelProps {
  timeline: ShipmentTrackingTimeline;
  compact?: boolean;
  showExternalCarrierLink?: boolean;
  detailLinkToTrackingPage?: boolean;
}

function getShipmentTone(statusCode: string): StatusTone {
  switch (statusCode) {
    case 'DELIVERED':
      return 'ok';
    case 'IN_TRANSIT':
    case 'DELIVERING':
    case 'PICKED_UP':
      return 'info';
    case 'DELIVERY_FAILED':
    case 'RETURNED':
      return 'warn';
    case 'CANCELLED':
      return 'danger';
    default:
      return 'neutral';
  }
}

/** Progress of one shipment along the delivery stages. */
interface DeliveryStagesProps {
  /** Index of the current stage, or -1 when the status is not a known stage. */
  activeIndex: number;
}

/**
 * Draws the delivery stages on a measuring tape: horizontal from sm up, vertical on phones.
 *
 * @param {DeliveryStagesProps} props - Current stage.
 * @returns {React.JSX.Element} Tape with the list of stages.
 */
function DeliveryStages({ activeIndex }: DeliveryStagesProps) {
  const total = SHIPMENT_TIMELINE_MILESTONES.length;
  const stages = SHIPMENT_TIMELINE_MILESTONES.map(({ code, label }) => ({
    code,
    // The READY milestone label reads as "packed at", which needs a time after it.
    label: code === 'READY' ? getShipmentStatusLabel(null, code) : label,
  }));
  // The last stage is an end point, so reaching it fills the whole tape.
  const position = activeIndex === total - 1 ? total : activeIndex;
  const started = activeIndex >= 0;

  return (
    <div className="grid grid-cols-[44px_minmax(0,1fr)] gap-x-4 sm:block">
      <Tape
        className="hidden sm:block"
        label={
          started
            ? msg(
                'Stage {0} of {1}: {2}',
                activeIndex + 1,
                total,
                stages[activeIndex].label,
              )
            : msg('Shipping status not available yet')
        }
        max={total}
        ticks={total}
        majorTicks={total}
        fill={started ? position : undefined}
        marks={started ? [position] : []}
      />
      <div aria-hidden="true" className="relative bg-tape sm:hidden">
        {stages.map(({ code }, index) => (
          <span
            key={code}
            className="absolute left-0 h-px w-4 bg-ink"
            style={{ top: `${(index / total) * 100}%` }}
          />
        ))}
        {started && (
          <>
            <span
              className="absolute top-0 right-0 w-1 bg-wine"
              style={{ height: `${(position / total) * 100}%` }}
            />
            <span
              className="absolute inset-x-0 h-[3px] bg-wine"
              style={{
                top: `min(${(position / total) * 100}%, calc(100% - 3px))`,
              }}
            />
          </>
        )}
      </div>
      <ol className="text-sm text-ink-soft sm:grid sm:grid-cols-5 sm:pt-2">
        {stages.map(({ code, label }, index) => (
          <li
            key={code}
            aria-current={index === activeIndex ? 'step' : undefined}
            className="h-12 pt-0.5 aria-[current=step]:font-semibold aria-[current=step]:text-wine sm:h-auto sm:pr-2"
          >
            {label}
          </li>
        ))}
      </ol>
    </div>
  );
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

  // The order page already has an h2 above this panel; the tracking page does not.
  const TrackingHeading = compact ? 'h3' : 'h2';

  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-x-8 gap-y-2">
        <div className="min-w-0">
          <TrackingHeading
            className={`${compact ? 'text-lg leading-7 font-semibold' : 'type-h2'} wrap-anywhere`}
          >
            {msg('Shipment #')}
            {shipment.trackingCode}
          </TrackingHeading>
          <p className="pt-1 text-ink-soft">
            {msg('Carrier:')} {shipment.carrierName} ({shipment.carrierCode})
          </p>
          <p className="flex flex-wrap gap-x-5 text-sm text-ink-soft">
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
          </p>
          <div className="pt-2">
            <StatusMark tone={getShipmentTone(shipmentStatusCode)}>
              {shipmentStatusLabel}
            </StatusMark>
          </div>
        </div>

        <div className="-ml-1 flex flex-wrap items-center gap-x-6">
          {detailLinkToTrackingPage && (
            <Link
              to={`/track-order/${encodeURIComponent(shipment.trackingCode)}`}
              className="btn btn-text"
            >
              {msg('Open tracking')}
            </Link>
          )}

          {showExternalCarrierLink &&
            isSafeExternalUrl(shipment.trackingUrl) && (
              <a
                href={shipment.trackingUrl!}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-text"
              >
                <span>{msg('Carrier website')}</span>
                <ExternalLink aria-hidden="true" className="size-4" />
              </a>
            )}
        </div>
      </div>

      {isNegativeTerminal ? (
        <div
          className={`notice mt-6 ${shipmentStatusCode === 'CANCELLED' ? 'text-danger' : 'text-warn'}`}
        >
          <p className="font-semibold">{shipmentStatusLabel}</p>
          <p>
            {shipmentStatusCode === 'CANCELLED'
              ? msg('Shipment cancelled before dispatch.')
              : msg('Parcel in transit.')}
          </p>
        </div>
      ) : (
        <div
          role="group"
          aria-label={msg('Delivery progress')}
          className="pt-6"
        >
          {shipmentStatusCode === 'DELIVERY_FAILED' && (
            <div role="alert" className="notice mb-5 text-warn">
              <p className="font-semibold">
                {msg('Delivery failed, awaiting retry')}
              </p>
              <p>
                {msg(
                  'Delivery attempt failed. Check for updates or contact support.',
                )}
              </p>
            </div>
          )}
          <DeliveryStages activeIndex={activeStepIndex} />
        </div>
      )}

      {latestEvent && (
        <div className="pt-6">
          <p className="font-semibold">
            {msg('Latest location')}:{' '}
            {latestEvent.location || msg('Updating location')},{' '}
            {formatDateTime(latestEvent.occurredAt)}
          </p>
          {latestEvent.description && (
            <p className="text-sm text-ink-soft">{latestEvent.description}</p>
          )}
        </div>
      )}

      <div className="pt-6">
        <div className="flex items-baseline justify-between gap-4 pb-3">
          <h3 className="font-semibold">{msg('Detailed tracking')}</h3>
          <span className="text-sm text-ink-soft">
            {sortedEvents.length} {msg('updates')}
          </span>
        </div>

        {sortedEvents.length === 0 ? (
          <p className="border-t border-line pt-3 text-ink-soft">
            {msg('No tracking events yet.')}
          </p>
        ) : (
          <ol>
            {sortedEvents.map((event, idx) => {
              const eventLabel = getShipmentStatusLabel(
                event.status,
                event.statusName,
              );

              return (
                <li
                  key={event.id}
                  className="grid grid-cols-[88px_minmax(0,1fr)] gap-4 border-t border-line py-3 text-sm sm:grid-cols-[136px_minmax(0,1fr)]"
                >
                  <time dateTime={event.occurredAt} className="text-ink-soft">
                    {formatDateTime(event.occurredAt)}
                  </time>
                  <div className="min-w-0">
                    <p
                      className={
                        idx === 0 ? 'font-bold text-wine' : 'font-semibold'
                      }
                    >
                      {eventLabel}
                    </p>
                    {event.location && <p>{event.location}</p>}
                    {event.description && (
                      <p className="text-ink-soft">{event.description}</p>
                    )}
                  </div>
                </li>
              );
            })}
          </ol>
        )}
      </div>
    </div>
  );
};
