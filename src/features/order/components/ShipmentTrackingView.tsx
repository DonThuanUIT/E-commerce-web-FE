import React, { useRef, useState } from 'react';
import { X } from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { localizeApiError } from '../../../shared/api/localizeApiError.ts';
import { msg } from '../../../shared/i18n/language.ts';
import { customerTokenStorage } from '../../auth/utils/customerTokenStorage';
import { useShipmentTracking } from '../hooks/useOrders';
import { ShipmentTimelinePanel } from './ShipmentTimelinePanel';

const TRACKING_GUIDE_STEPS = [
  {
    number: '01',
    title: msg('Check your shipping email'),
    description: msg(
      'A tracking number is sent once the store hands your parcel to the carrier.',
    ),
  },
  {
    number: '02',
    title: msg('Open your order details'),
    description: msg(
      'In your order history, the tracking number appears in the Shipment section.',
    ),
  },
  {
    number: '03',
    title: msg('Tracking number vs. order code'),
    description: msg(
      'A carrier tracking number (e.g. GHN-...) is different from the order code shown right after checkout.',
    ),
  },
];

const NOT_FOUND_REASONS = [
  msg('You entered an order code instead of a carrier tracking number.'),
  msg(
    'The order was just placed and has not been handed over to the carrier yet.',
  ),
  msg('The tracking number has a typo or extra characters.'),
];

/**
 * Public Shipment Tracking page implementing US-22 (`GET /api/v1/shipments/track/{trackingCode}`).
 */
export const ShipmentTrackingView: React.FC = () => {
  const { trackingCode: paramCode } = useParams<{ trackingCode?: string }>();
  const navigate = useNavigate();
  const inputRef = useRef<HTMLInputElement>(null);
  const isAuthenticated = Boolean(customerTokenStorage.getAccessToken());

  const [prevParamCode, setPrevParamCode] = useState(paramCode);
  const [inputCode, setInputCode] = useState(paramCode || '');
  const [emptyError, setEmptyError] = useState(false);

  if (paramCode !== prevParamCode) {
    setPrevParamCode(paramCode);
    setInputCode(paramCode || '');
    setEmptyError(false);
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
    if (!trimmed) {
      setEmptyError(true);
      inputRef.current?.focus();
      return;
    }
    setEmptyError(false);
    navigate(`/track-order/${encodeURIComponent(trimmed)}`);
  };

  const handleClearInput = () => {
    setInputCode('');
    setEmptyError(false);
    inputRef.current?.focus();
  };

  const handleTryAnother = () => {
    setInputCode('');
    setEmptyError(false);
    navigate('/track-order');
    window.requestAnimationFrame(() => inputRef.current?.focus());
  };

  return (
    <main className="shop-wrap shop-page">
      <div className="border-b border-line pb-5">
        <h1 className="shop-h1">{msg('Track shipment')}</h1>
        <p className="max-w-[640px] pt-2 text-ink-soft">
          {msg('Enter carrier tracking code')}
        </p>
      </div>

      <form
        role="search"
        onSubmit={handleSearch}
        noValidate
        className="max-w-[680px] pt-6 pb-8"
      >
        <label htmlFor="tracking-code" className="shop-label">
          {msg('Tracking number')}
        </label>
        <div className="flex gap-2 max-sm:flex-col">
          <div className="relative flex min-w-0 flex-1 items-center">
            <input
              ref={inputRef}
              id="tracking-code"
              type="text"
              autoComplete="off"
              aria-invalid={emptyError || undefined}
              aria-describedby={emptyError ? 'tracking-code-error' : undefined}
              value={inputCode}
              onChange={(e) => {
                setInputCode(e.target.value);
                if (emptyError && e.target.value.trim()) setEmptyError(false);
              }}
              placeholder={msg('Enter tracking number (e.g. GHN-...)')}
              className="shop-input min-w-0 pr-11"
            />
            {inputCode && (
              <button
                type="button"
                onClick={handleClearInput}
                aria-label={msg('Clear tracking number')}
                className="absolute right-1 inline-flex size-9 cursor-pointer items-center justify-center rounded-full text-ink-soft hover:bg-ground hover:text-ink"
              >
                <X className="size-4" strokeWidth={1.6} aria-hidden />
              </button>
            )}
          </div>
          <button type="submit" className="shop-btn shrink-0 sm:min-w-35">
            {msg('Track')}
          </button>
        </div>
        {emptyError && (
          <p
            id="tracking-code-error"
            role="alert"
            className="pt-2 text-sm leading-5 text-alert"
          >
            {msg('Please enter a tracking number before searching.')}
          </p>
        )}
      </form>

      <div className="border-t border-line pt-8">
        {!activeCode ? (
          <div className="grid items-start gap-10 desk:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] desk:gap-14">
            <section aria-labelledby="tracking-guide-heading">
              <h2
                id="tracking-guide-heading"
                className="text-[20px] leading-7 font-medium"
              >
                {msg('How to find your tracking number')}
              </h2>
              <ol className="mt-5 divide-y divide-line border-t border-line">
                {TRACKING_GUIDE_STEPS.map((step) => (
                  <li
                    key={step.number}
                    className="grid grid-cols-[2.25rem_minmax(0,1fr)] gap-3 py-4"
                  >
                    <span className="text-sm leading-6 font-semibold text-ink-soft">
                      {step.number}
                    </span>
                    <div>
                      <p className="font-medium">{step.title}</p>
                      <p className="pt-1 text-sm leading-5 text-ink-soft">
                        {step.description}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
            </section>

            <aside className="bg-ground p-6">
              <h2 className="text-lg leading-6 font-medium">
                {msg('Your orders')}
              </h2>
              <p className="pt-2 text-sm leading-5 text-ink-soft">
                {isAuthenticated
                  ? msg(
                      'View the status and tracking numbers of all your orders without entering codes manually.',
                    )
                  : msg(
                      'Sign in to check all your orders and tracking numbers in one place.',
                    )}
              </p>
              <div className="pt-3">
                <Link
                  to={isAuthenticated ? '/account/orders' : '/auth/login'}
                  className="shop-link text-[15px]"
                >
                  {isAuthenticated
                    ? msg('View order history')
                    : msg('Sign in to view orders')}
                </Link>
              </div>

              <div className="mt-5 border-t border-line pt-5">
                <p className="text-sm leading-5 font-medium">
                  {msg('Need help with a delivery?')}
                </p>
                <Link to="/support" className="shop-link pt-1 text-[15px]">
                  {msg('Contact support')}
                </Link>
              </div>
            </aside>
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
          <div role="alert" className="max-w-[680px] wrap-anywhere">
            <h2 className="text-[22px] leading-[30px] font-medium">
              {msg('No information for tracking number “{0}”', activeCode)}
            </h2>
            <p className="pt-2 text-ink-soft">
              {localizeApiError(
                error,
                msg('Check your tracking code and try again.'),
              )}
            </p>

            <div className="mt-6 border-t border-line pt-5">
              <p className="text-sm leading-5 font-medium">
                {msg('Common reasons')}
              </p>
              <ul className="mt-2.5 list-disc space-y-1.5 pl-5 text-sm leading-5 text-ink-soft">
                {NOT_FOUND_REASONS.map((reason) => (
                  <li key={reason}>{reason}</li>
                ))}
              </ul>
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3">
              <button
                type="button"
                onClick={handleTryAnother}
                className="shop-btn-outline"
              >
                {msg('Try another code')}
              </button>
              <Link
                to={isAuthenticated ? '/account/orders' : '/auth/login'}
                className="shop-link text-[15px]"
              >
                {isAuthenticated
                  ? msg('View order history')
                  : msg('Sign in to view orders')}
              </Link>
              <Link to="/support" className="shop-link text-[15px]">
                {msg('Contact support')}
              </Link>
            </div>
          </div>
        ) : (
          <ShipmentTimelinePanel timeline={timeline} showExternalCarrierLink />
        )}
      </div>
    </main>
  );
};
