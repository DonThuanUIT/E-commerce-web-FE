import { msg } from '../../../shared/i18n/language.ts';
import { useLayoutEffect, useRef, useState, type FormEvent } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { X } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { axiosInstance } from '../../../config/axios';
import { customerTokenStorage } from '../../auth/utils/customerTokenStorage';
import { getMeasurements } from '../services/measurementService';
import {
  createSizeRecommendationService,
  type MeasurementInput,
  type SizeRecommendation,
} from '../services/sizeRecommendationService';
import { measurementFields } from '../utils/measurementFields';
import {
  describeFit,
  findProductSize,
  getSizeRecommendationErrorMessage,
  readMeasurementInput,
} from '../utils/sizeRecommendation';

const recommendationService = createSizeRecommendationService(axiosInstance);

/** Product data and callbacks for the size recommendation dialog. */
interface SizeRecommendationModalProps {
  productId: string;
  productName: string;
  /** Size options sold for the product. */
  sizes: string[];
  /** Tells whether a size can be bought in the currently selected color. */
  isSizeInStock: (size: string) => boolean;
  /** Receives the product's size option when the shopper applies the recommendation. */
  onApply: (size: string) => void;
  /** Runs when the shopper dismisses the dialog; the parent unmounts it. */
  onClose: () => void;
}

/**
 * Recommends a size for one product from body measurements (US-10).
 *
 * A signed-in customer with saved measurements sees a recommendation at once and
 * can try other values; guests enter theirs. Entered values are never saved.
 * Mount it only while open.
 *
 * @param {SizeRecommendationModalProps} props - Product, stock lookup and callbacks.
 * @returns {React.JSX.Element} Modal dialog with the form and the recommendation.
 */
export function SizeRecommendationModal({
  productId,
  productName,
  sizes,
  isSizeInStock,
  onApply,
  onClose,
}: SizeRecommendationModalProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const location = useLocation();
  const [edited, setEdited] = useState(false);
  const signedIn = Boolean(customerTokenStorage.getAccessToken());
  const customerId = customerTokenStorage.getCustomerProfile()?.id;

  const measurements = useQuery({
    queryKey: ['measurements', customerId],
    queryFn: ({ signal }) => getMeasurements(signal),
    enabled: signedIn,
    retry: false,
    staleTime: Infinity,
    gcTime: 0,
  });
  const saved = useQuery({
    queryKey: ['size-recommendation', productId, customerId],
    queryFn: ({ signal }) => recommendationService.fromSaved(productId, signal),
    enabled: signedIn && Boolean(measurements.data),
    retry: false,
    staleTime: Infinity,
    gcTime: 0,
  });
  const custom = useMutation({
    mutationFn: (input: MeasurementInput) =>
      recommendationService.calculate(productId, input),
    networkMode: 'always',
  });

  // The saved recommendation no longer describes the form once a value changes.
  const result = custom.data ?? (edited ? undefined : saved.data);
  const error = custom.error ?? (edited || custom.data ? null : saved.error);
  const calculating = custom.isPending || (saved.isLoading && !edited);

  // Closing before React detaches the dialog lets the browser restore focus.
  useLayoutEffect(() => {
    const node = dialog.current;
    node?.showModal();
    return () => node?.close();
  }, []);

  /**
   * Requests a recommendation for the entered values.
   * @param {FormEvent<HTMLFormElement>} event - Submission that passed native validation.
   * @returns {void} Starts the calculation unless one is already running.
   */
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (custom.isPending) return;
    custom.mutate(readMeasurementInput(new FormData(event.currentTarget)));
  }

  return (
    <dialog
      ref={dialog}
      aria-labelledby="size-recommendation-title"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      className="dialog-panel fixed inset-0 m-auto max-h-[94dvh] w-[min(94vw,520px)] overscroll-contain"
    >
      <div className="p-5 sm:p-8">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 id="size-recommendation-title" className="type-h2">
              {msg('Find your fit')}
            </h2>
            <p className="mt-1 wrap-break-word text-ink-soft">{productName}</p>
          </div>
          <button
            type="button"
            aria-label={msg('Close')}
            onClick={onClose}
            className="btn-icon -mt-1.5 -mr-2.5"
          >
            <X aria-hidden="true" className="size-5.5" strokeWidth={1.6} />
          </button>
        </div>

        {measurements.isLoading ? (
          <p role="status" className="py-10 text-ink-soft">
            {msg('Loading your measurements…')}
          </p>
        ) : (
          <form
            className="mt-5"
            onSubmit={submit}
            onChange={() => {
              setEdited(true);
              custom.reset();
            }}
          >
            {measurements.isError && (
              <p role="alert" className="notice mb-4 text-warn">
                {msg('Could not load saved measurements. Enter them manually.')}
              </p>
            )}
            <fieldset
              disabled={custom.isPending}
              className="grid min-w-0 grid-cols-2 gap-x-3 gap-y-4"
            >
              <legend className="sr-only">{msg('Body measurements')}</legend>
              {measurementFields.map(([key, label, unit, min, max]) => (
                <label key={key} className="min-w-0 last:col-span-2">
                  <span className="field-label">
                    {label}
                    {key === 'hip' && (
                      <span className="font-normal text-ink-soft">
                        {' '}
                        {msg('(optional)')}
                      </span>
                    )}
                  </span>
                  <span className="relative block">
                    <input
                      type="number"
                      inputMode="numeric"
                      name={key}
                      required={key !== 'hip'}
                      min={min}
                      max={max}
                      step={1}
                      defaultValue={measurements.data?.[key] ?? ''}
                      placeholder={`${min}–${max}`}
                      className="field pr-12"
                    />
                    <span className="pointer-events-none absolute top-1/2 right-3.5 -translate-y-1/2 text-sm text-ink-soft">
                      {unit}
                    </span>
                  </span>
                </label>
              ))}
            </fieldset>
            <button
              type="submit"
              disabled={calculating}
              className="btn btn-primary mt-6 w-full"
            >
              {calculating ? msg('Calculating…') : msg('Find my size')}
            </button>
          </form>
        )}

        <div aria-live="polite">
          {result && (
            <RecommendationCard
              result={result}
              productSize={findProductSize(sizes, result.recommendedSize)}
              isSizeInStock={isSizeInStock}
              onApply={onApply}
            />
          )}
          {error && (
            <p className="notice mt-4 text-danger">
              {getSizeRecommendationErrorMessage(error)}
            </p>
          )}
        </div>

        <p className="mt-5 text-sm text-ink-soft">
          {signedIn ? (
            <>
              {msg('These measurements will not be saved.')}{' '}
              <Link
                to="/account/measurements"
                className="text-ink underline underline-offset-4 hover:text-wine"
              >
                {msg('Update account measurements')}
              </Link>
            </>
          ) : (
            <>
              <Link
                to={`/auth/login?redirect=${encodeURIComponent(location.pathname + location.search)}`}
                className="text-ink underline underline-offset-4 hover:text-wine"
              >
                {msg('Sign in')}
              </Link>{' '}
              {msg('to use your saved measurements.')}
            </>
          )}
        </p>
      </div>
    </dialog>
  );
}

/** Recommendation and the product's ability to fulfil it. */
interface RecommendationCardProps {
  result: SizeRecommendation;
  /** The product's matching size option, or undefined when it is not sold. */
  productSize: string | undefined;
  isSizeInStock: (size: string) => boolean;
  onApply: (size: string) => void;
}

/**
 * Shows the recommended size, its fit per area and the apply action.
 *
 * @param {RecommendationCardProps} props - Result, matching option and callbacks.
 * @returns {React.JSX.Element} Card whose action is replaced by a reason when the
 * size is not sold or is out of stock in the selected color.
 */
function RecommendationCard({
  result,
  productSize,
  isSizeInStock,
  onApply,
}: RecommendationCardProps) {
  const fits = describeFit(result);
  return (
    <section className="mt-6 bg-mist-light p-5">
      <h3 className="type-h3">
        {msg('Recommended size:')} {result.recommendedSize}
      </h3>
      <p className="mt-2 text-ink-mid">
        {result.fitSummary}. {result.advice}
      </p>
      {fits.length > 0 && (
        <dl className="mt-3 flex flex-wrap gap-x-6 gap-y-1">
          {fits.map(({ area, label }) => (
            <div key={area} className="flex gap-1.5">
              <dt className="text-ink-soft">{area}:</dt>
              <dd className="font-semibold">{label}</dd>
            </div>
          ))}
        </dl>
      )}
      {productSize === undefined ? (
        <p className="mt-3 font-medium">
          {msg('This size is currently unavailable.')} {result.recommendedSize}.
        </p>
      ) : isSizeInStock(productSize) ? (
        <button
          type="button"
          onClick={() => onApply(productSize)}
          className="btn btn-primary mt-5"
        >
          {msg('Select size')} {productSize}
        </button>
      ) : (
        <p className="mt-3 font-medium">
          {msg('Size')} {productSize} {msg('is sold out in this color.')}
        </p>
      )}
    </section>
  );
}
