import { msg } from '../../../shared/i18n/language.ts';
import { useId, useState, type FormEvent } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Link, useLocation } from 'react-router-dom';
import { axiosInstance } from '../../../config/axios';
import { Dialog } from '../../../shared/components/Dialog';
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
  const id = useId();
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
    <Dialog title={msg('Find your fit')} onClose={onClose}>
      <p className="shop-sub -mt-3 pb-5 wrap-anywhere">{productName}</p>

      {measurements.isLoading ? (
        <p role="status" className="shop-note">
          {msg('Loading your measurements…')}
        </p>
      ) : (
        <form
          onSubmit={submit}
          onChange={() => {
            setEdited(true);
            custom.reset();
          }}
        >
          {measurements.isError && (
            <p role="alert" className="shop-note mb-5">
              {msg('Could not load saved measurements. Enter them manually.')}
            </p>
          )}
          <fieldset
            disabled={custom.isPending}
            className="grid min-w-0 grid-cols-2 gap-x-3 gap-y-3.5 sm:gap-4"
          >
            <legend className="sr-only">{msg('Body measurements')}</legend>
            {measurementFields.map(([key, label, unit, min, max]) => (
              <div key={key} className="min-w-0 last:col-span-2">
                <label htmlFor={`${id}-${key}`} className="shop-label">
                  <span>
                    {label}{' '}
                    <span className="font-normal text-ink-soft">({unit})</span>
                  </span>
                  {key === 'hip' && <em>{msg('(optional)')}</em>}
                </label>
                <input
                  id={`${id}-${key}`}
                  type="number"
                  inputMode="numeric"
                  name={key}
                  required={key !== 'hip'}
                  min={min}
                  max={max}
                  step={1}
                  defaultValue={measurements.data?.[key] ?? ''}
                  placeholder={`${min}–${max}`}
                  className="shop-input"
                />
              </div>
            ))}
          </fieldset>
          <button
            type="submit"
            disabled={calculating}
            className="shop-btn mt-5 max-sm:w-full"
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
          <p className="shop-error pt-4">
            {getSizeRecommendationErrorMessage(error)}
          </p>
        )}
      </div>

      <p className="shop-sub mt-3 flex flex-wrap items-center gap-x-1.5">
        {signedIn ? (
          <>
            {msg('These measurements will not be saved.')}{' '}
            <Link to="/account/measurements" className="shop-link">
              {msg('Update account measurements')}
            </Link>
          </>
        ) : (
          <>
            <Link
              to={`/auth/login?redirect=${encodeURIComponent(location.pathname + location.search)}`}
              className="shop-link min-w-0"
            >
              {msg('Sign in')}
            </Link>{' '}
            {msg('to use your saved measurements.')}
          </>
        )}
      </p>
    </Dialog>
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
    <section className="shop-note mt-5 py-5">
      <h3 className="flex items-baseline gap-2.5">
        {msg('Recommended size:')}{' '}
        <span className="shop-price text-[32px] leading-[38px]">
          {result.recommendedSize}
        </span>
      </h3>
      <p className="pt-1.5">
        {result.fitSummary}. {result.advice}
      </p>
      {fits.length > 0 && (
        <dl className="flex flex-wrap gap-x-6 gap-y-1 pt-2 text-sm leading-5">
          {fits.map(({ area, label }) => (
            <div key={area} className="flex gap-1.5">
              <dt className="text-ink-soft">{area}:</dt>
              <dd className="font-medium">{label}</dd>
            </div>
          ))}
        </dl>
      )}
      {productSize === undefined ? (
        <p className="pt-3 font-medium">
          {msg('This size is currently unavailable.')} {result.recommendedSize}.
        </p>
      ) : isSizeInStock(productSize) ? (
        <button
          type="button"
          onClick={() => onApply(productSize)}
          className="shop-btn mt-4 max-sm:w-full"
        >
          {msg('Select size')} {productSize}
        </button>
      ) : (
        <p className="pt-3 font-medium">
          {msg('Size')} {productSize} {msg('is sold out in this color.')}
        </p>
      )}
    </section>
  );
}
