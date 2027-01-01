import { msg } from '../../../shared/i18n/language.ts';
import React, { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { Link } from 'react-router-dom';
import { formatDateTime } from '../../../shared/utils/formatters';
import type {
  ShipmentTrackingEvent,
  ShipmentTrackingTimeline,
} from '../types/orderType';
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

function shipmentStatusTag(statusCode: string): string {
  const tone = {
    DELIVERED: 'shop-tag-ok',
    DELIVERY_FAILED: 'shop-tag-alert',
    CANCELLED: 'shop-tag-alert',
  }[statusCode];
  return `shop-tag ${tone ?? ''}`;
}

/** Events that end or interrupt the delivery, so their name must stay visible. */
const EXCEPTION_CODES = new Set(['DELIVERY_FAILED', 'CANCELLED', 'RETURNED']);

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

  const Heading = compact ? 'h3' : 'h2';
  const [copied, setCopied] = useState(false);

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(shipment.trackingCode);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard unavailable in restricted context.
    }
  };

  const facts = (
    <dl
      className={
        compact
          ? '[&>div]:py-1.5'
          : 'shop-rows border-t border-line text-ink [&>div]:sm:grid-cols-[140px_minmax(0,1fr)]'
      }
    >
      {[
        {
          label: msg('Carrier'),
          value: `${shipment.carrierName} (${shipment.carrierCode})`,
        },
        {
          label: msg('Parcel packed'),
          value: shipment.packedAt && formatDateTime(shipment.packedAt),
        },
        {
          label: msg('Given to carrier'),
          value: shipment.shippedAt && formatDateTime(shipment.shippedAt),
        },
        {
          label: msg('Delivered'),
          value: shipment.deliveredAt && formatDateTime(shipment.deliveredAt),
        },
      ].map(
        ({ label, value }) =>
          value && (
            <div
              key={label}
              className={
                compact
                  ? 'grid gap-x-4 sm:grid-cols-[180px_minmax(0,1fr)]'
                  : undefined
              }
            >
              <dt className="text-ink-soft">{label}</dt>
              <dd className="wrap-anywhere">{value}</dd>
            </div>
          ),
      )}
    </dl>
  );

  const links = (
    <div className="flex flex-wrap gap-x-6">
      {detailLinkToTrackingPage && (
        <Link
          to={`/track-order/${encodeURIComponent(shipment.trackingCode)}`}
          className="shop-link"
        >
          {msg('Open tracking')}
        </Link>
      )}
      {showExternalCarrierLink && isSafeExternalUrl(shipment.trackingUrl) && (
        <a
          href={shipment.trackingUrl!}
          target="_blank"
          rel="noopener noreferrer"
          className="shop-link"
        >
          {msg('Carrier website')}
        </a>
      )}
    </div>
  );

  const progress = isNegativeTerminal ? (
    <p className="shop-note mt-6 text-sm leading-5">
      {shipmentStatusCode === 'CANCELLED'
        ? msg('Shipment cancelled before dispatch.')
        : msg('Parcel in transit.')}
    </p>
  ) : (
    <>
      <ol
        aria-label={msg('Delivery progress')}
        className="mt-6 grid sm:grid-cols-5 sm:gap-1"
      >
        {SHIPMENT_TIMELINE_MILESTONES.map((step, index) => {
          const isReached = activeStepIndex >= 0 && index <= activeStepIndex;
          const isCurrent = index === activeStepIndex;

          return (
            <li
              key={step.code}
              aria-current={isCurrent ? 'step' : undefined}
              className={`border-l-4 py-2 pl-3.5 text-sm leading-5 sm:border-t-4 sm:border-l-0 sm:pt-2.5 sm:pb-0 sm:pl-0 ${
                isReached ? 'border-ink' : 'border-line text-ink-soft'
              } ${isCurrent ? 'font-semibold' : ''}`}
            >
              {step.label}
            </li>
          );
        })}
      </ol>
      {shipmentStatusCode === 'DELIVERY_FAILED' && (
        <div
          role="alert"
          className="mt-6 border border-alert px-5 py-4 text-sm leading-5"
        >
          <p className="font-semibold text-alert">
            {msg('Delivery did not succeed, waiting for another attempt')}
          </p>
          <p>
            {msg(
              'Delivery attempt failed. Check for updates or contact support.',
            )}
          </p>
          <Link to="/support" className="shop-link">
            {msg('Contact support')}
          </Link>
        </div>
      )}
    </>
  );

  const latest = latestEvent && (
    <div className={compact ? 'pt-6' : 'bg-ground p-5'}>
      <p className="shop-sub">{msg('Latest location')}</p>
      <p
        className={
          compact
            ? 'font-semibold'
            : 'pt-1 text-xl leading-7 font-medium wrap-anywhere'
        }
      >
        {latestEvent.location || msg('Updating location')}
      </p>
      <p>
        {latestEvent.description ||
          getShipmentStatusLabel(latestEvent.status, latestEvent.statusName)}
      </p>
      <p className="shop-sub">{formatDateTime(latestEvent.occurredAt)}</p>
    </div>
  );

  // The step bar already names the current step, so the order page repeats the status
  // only when the shipment is not on it.
  const showStatus = !compact || activeStepIndex < 0;

  return (
    <div>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <Heading
          className={
            compact
              ? 'shop-h3 wrap-anywhere'
              : 'text-[22px] leading-[30px] wrap-anywhere'
          }
        >
          {msg('Shipment #')}
          {shipment.trackingCode}
        </Heading>
        {!compact && (
          <button
            type="button"
            onClick={handleCopyCode}
            aria-label={msg('Copy tracking number')}
            className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 border border-line px-3 text-xs font-medium text-ink-soft transition-colors hover:border-ink hover:text-ink"
          >
            {copied ? (
              <>
                <Check className="size-3.5" strokeWidth={1.8} aria-hidden />
                {msg('Copied')}
              </>
            ) : (
              <>
                <Copy className="size-3.5" strokeWidth={1.6} aria-hidden />
                {msg('Copy')}
              </>
            )}
          </button>
        )}
      </div>
      {showStatus && (
        <p className="pt-2">
          <span className={shipmentStatusTag(shipmentStatusCode)}>
            {shipmentStatusLabel}
          </span>
        </p>
      )}

      {compact ? (
        <>
          {facts}
          {progress}
          {latest}
          {links}
        </>
      ) : (
        <>
          {progress}
          <div className="grid items-start gap-8 pt-8 desk:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)] desk:gap-14">
            <div>
              {facts}
              {links}
              <div className="mt-6 border-t border-line pt-5 text-sm">
                <p className="font-medium">
                  {msg('Need help with this shipment?')}
                </p>
                <div className="flex flex-wrap gap-x-5 pt-1">
                  <Link to="/account/orders" className="shop-link text-[15px]">
                    {msg('View order history')}
                  </Link>
                  <Link to="/support" className="shop-link text-[15px]">
                    {msg('Contact support')}
                  </Link>
                </div>
              </div>
            </div>
            <div>
              {latest}
              <div
                className={`flex flex-wrap items-baseline justify-between gap-2 pb-3 ${
                  latestEvent ? 'pt-8' : ''
                }`}
              >
                <h3 className="shop-h3">{msg('Detailed tracking')}</h3>
                <p className="shop-sub">
                  {sortedEvents.length} {msg('updates')}
                </p>
              </div>
              {sortedEvents.length === 0 ? (
                <p>{msg('No tracking events yet.')}</p>
              ) : (
                <ol>
                  {sortedEvents.map((event, index) => (
                    <ShipmentEvent
                      key={event.id}
                      event={event}
                      isLatest={index === 0}
                    />
                  ))}
                </ol>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
};

function ShipmentEvent({
  event,
  isLatest,
}: {
  event: ShipmentTrackingEvent;
  isLatest: boolean;
}) {
  const code = normalizeShipmentStatusCode(event.status, event.statusName);
  const label = getShipmentStatusLabel(event.status, event.statusName);

  return (
    <li className="grid gap-x-4 gap-y-1 border-t border-line py-4 sm:grid-cols-[150px_minmax(0,1fr)]">
      <p className="shop-sub">{formatDateTime(event.occurredAt)}</p>
      <div className="min-w-0 wrap-anywhere">
        <p className={isLatest ? 'font-semibold' : ''}>
          {event.location || label}
        </p>
        {EXCEPTION_CODES.has(code) && event.location && event.description && (
          <p className="py-1">
            <span className={shipmentStatusTag(code)}>{label}</span>
          </p>
        )}
        {(event.description || event.location) && (
          <p className="shop-sub">{event.description || label}</p>
        )}
      </div>
    </li>
  );
}
