import { msg } from '../../../shared/i18n/language.ts';
import { localizeApiError } from '../../../shared/api/localizeApiError.ts';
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
    <main className="shop-wrap shop-page">
      <div className="border-b border-line pb-5">
        <h1 className="shop-h1">{msg('Track shipment')}</h1>
        <p className="max-w-[640px] pt-2">
          {msg('Enter carrier tracking code')}
        </p>
      </div>

      <form
        role="search"
        onSubmit={handleSearch}
        className="max-w-[640px] pt-6 pb-8"
      >
        <label htmlFor="tracking-code" className="shop-label">
          {msg('Tracking number')}
        </label>
        <div className="flex gap-2 max-sm:flex-col">
          <input
            id="tracking-code"
            type="text"
            autoComplete="off"
            value={inputCode}
            onChange={(e) => setInputCode(e.target.value)}
            placeholder={msg('Example: {0}...', SAMPLE_TRACKING_CODE)}
            className="shop-input min-w-0"
          />
          <button type="submit" className="shop-btn shrink-0 sm:min-w-35">
            {msg('Track')}
          </button>
        </div>
      </form>

      <div className="border-t border-line pt-8">
        {!activeCode ? (
          <div className="max-w-[640px]">
            <h2 className="text-[22px] leading-[30px]">
              {msg('No shipment to show yet')}
            </h2>
            <p className="pt-2">
              {msg('Find your tracking number in the order details.')}
            </p>
            <p className="flex flex-wrap items-center gap-x-1.5">
              {msg('Sample code:')}
              <button
                type="button"
                onClick={() =>
                  navigate(
                    `/track-order/${encodeURIComponent(SAMPLE_TRACKING_CODE)}`,
                  )
                }
                className="shop-link text-[15px]"
              >
                {SAMPLE_TRACKING_CODE}
              </button>
            </p>
          </div>
        ) : isLoading ? (
          <div aria-busy="true">
            <p role="status" className="sr-only">
              {msg('Loading…')}
            </p>
            <div className="shop-skeleton h-7.5 max-w-80" />
            <div className="grid gap-8 pt-8 desk:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)] desk:gap-14">
              <div className="shop-skeleton h-60" />
              <div>
                <div className="shop-skeleton h-30" />
                <div className="shop-skeleton mt-6 h-55" />
              </div>
            </div>
          </div>
        ) : isError || !timeline ? (
          <div role="alert" className="max-w-[640px] wrap-anywhere">
            <h2 className="text-[22px] leading-[30px]">
              {msg('No information for tracking number “{0}”', activeCode)}
            </h2>
            <p className="pt-2">
              {localizeApiError(
                error,
                msg('Check your tracking code and try again.'),
              )}
            </p>
          </div>
        ) : (
          <ShipmentTimelinePanel timeline={timeline} showExternalCarrierLink />
        )}
      </div>
    </main>
  );
};
