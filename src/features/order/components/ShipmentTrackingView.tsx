import { msg } from '../../../shared/i18n/language.ts';
import React, { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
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
    <main className="page-frame pt-7 pb-18 lg:pt-14 lg:pb-28">
      <h1 className="type-h1">{msg('Track shipment')}</h1>
      <p className="max-w-xl pt-3 text-ink-soft">
        {msg('Enter carrier tracking code')}
      </p>

      <form onSubmit={handleSearch} className="max-w-xl pt-6">
        <label htmlFor="tracking-code" className="field-label">
          {msg('Tracking number')}
        </label>
        <div className="flex gap-2">
          <input
            id="tracking-code"
            type="text"
            value={inputCode}
            onChange={(e) => setInputCode(e.target.value)}
            placeholder={msg('Example: {0}...', SAMPLE_TRACKING_CODE)}
            className="field min-w-0 flex-1"
          />
          <button type="submit" className="btn btn-primary">
            {msg('Track')}
          </button>
        </div>
      </form>

      <div className="mt-10 border-t border-ink pt-8 lg:mt-14 lg:pt-10">
        {!activeCode ? (
          <>
            <h2 className="type-h3">{msg('Nothing to show yet')}</h2>
            <p className="pt-1.5 text-ink-soft">
              {msg('Find your tracking number in the order details.')}
            </p>
            <div className="flex flex-wrap items-center gap-x-2 pt-2 text-ink-soft">
              <span>{msg('Sample code:')}</span>
              <button
                type="button"
                onClick={() =>
                  navigate(
                    `/track-order/${encodeURIComponent(SAMPLE_TRACKING_CODE)}`,
                  )
                }
                className="btn btn-text"
              >
                {SAMPLE_TRACKING_CODE}
              </button>
            </div>
          </>
        ) : isLoading ? (
          <div className="max-w-4xl animate-pulse space-y-6">
            <div className="h-10 w-64 bg-mist" />
            <div className="h-9 bg-mist" />
            <div className="h-40 bg-mist-light" />
          </div>
        ) : isError || !timeline ? (
          <div role="alert">
            <h2 className="type-h3 wrap-anywhere text-danger">
              {msg('No information for tracking number “{0}”', activeCode)}
            </h2>
            <p className="pt-1.5">
              {error instanceof Error
                ? error.message
                : msg('Check your tracking code and try again.')}
            </p>
          </div>
        ) : (
          <div className="max-w-4xl">
            <ShipmentTimelinePanel
              timeline={timeline}
              showExternalCarrierLink
            />
          </div>
        )}
      </div>
    </main>
  );
};
