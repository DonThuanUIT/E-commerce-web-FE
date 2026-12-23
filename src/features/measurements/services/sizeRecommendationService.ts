import { msg } from '../../../shared/i18n/language.ts';
import type { AxiosInstance } from 'axios';
import type { ApiResponse } from '../../../shared/types/apiType.ts';
import type { MeasurementKey } from '../utils/measurementFields.ts';

/** How one body measurement sits against the recommended size. */
export type FitAssessment = 'PERFECT' | 'TIGHT' | 'LOOSE' | 'NOT_SPECIFIED';

/** Best matching size of a product for one set of measurements. */
export interface SizeRecommendation {
  productId: string;
  /** Size code from the product's size chart; the product may not sell it. */
  recommendedSize: string;
  fitSummary: string;
  chestFit: FitAssessment;
  waistFit: FitAssessment;
  hipFit: FitAssessment;
  advice: string;
}

/** Measurements in whole cm or kg; null when the shopper left one out. */
export type MeasurementInput = Record<MeasurementKey, number | null>;

const BASE_PATH = '/v1/customer-measurements/recommendations';

function unwrap(body: ApiResponse<SizeRecommendation> | undefined) {
  if (body?.success && body.data) return body.data;
  throw new Error(msg('Invalid size recommendation response'));
}

/**
 * Creates the size recommendation API (US-10) on the given client.
 *
 * Failures keep the client's normalized `ApiRequestError`, including
 * `SIZE_CHART_NOT_FOUND` when the product has no size chart.
 *
 * @param {AxiosInstance} client - Storefront HTTP client.
 * @returns Methods for saved and custom measurements.
 */
export function createSizeRecommendationService(client: AxiosInstance) {
  return {
    /**
     * Recommends a size from the signed-in customer's saved measurements.
     *
     * @param {string} productId - Product to match.
     * @param {AbortSignal} [signal] - Cancels the request when the query is dropped.
     * @returns {Promise<SizeRecommendation>} Best matching size.
     */
    async fromSaved(
      productId: string,
      signal?: AbortSignal,
    ): Promise<SizeRecommendation> {
      const response = await client.get<ApiResponse<SizeRecommendation>>(
        `${BASE_PATH}/${encodeURIComponent(productId)}`,
        { signal },
      );
      return unwrap(response.data);
    },

    /**
     * Recommends a size from entered measurements without saving them; guests may call it.
     *
     * @param {string} productId - Product to match.
     * @param {MeasurementInput} input - Entered measurements, at least one non-null.
     * @returns {Promise<SizeRecommendation>} Best matching size.
     */
    async calculate(
      productId: string,
      input: MeasurementInput,
    ): Promise<SizeRecommendation> {
      const response = await client.post<ApiResponse<SizeRecommendation>>(
        `${BASE_PATH}/${encodeURIComponent(productId)}/calculate`,
        input,
      );
      return unwrap(response.data);
    },
  };
}
