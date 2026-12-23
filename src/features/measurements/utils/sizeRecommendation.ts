import { msg } from '../../../shared/i18n/language.ts';
import { ApiRequestError } from '../../../shared/api/apiRequestError.ts';
import type {
  FitAssessment,
  MeasurementInput,
  SizeRecommendation,
} from '../services/sizeRecommendationService.ts';

const fitLabels: Record<FitAssessment, string | null> = {
  PERFECT: msg('True to size'),
  TIGHT: msg('Slightly tight'),
  LOOSE: msg('Slightly loose'),
  NOT_SPECIFIED: null,
};

/**
 * Reads the recommendation form; blank fields become null instead of zero.
 *
 * @param {FormData} data - Submitted form, already checked by native validation.
 * @returns {MeasurementInput} Payload for the calculate endpoint.
 */
export function readMeasurementInput(data: FormData): MeasurementInput {
  const read = (name: string) => {
    const value = String(data.get(name) ?? '').trim();
    return value === '' ? null : Number(value);
  };
  return {
    heightCm: read('heightCm'),
    weightKg: read('weightKg'),
    chest: read('chest'),
    waist: read('waist'),
    hip: read('hip'),
  };
}

/**
 * Lists how the recommended size fits, leaving out areas its size chart does not cover.
 *
 * @param {SizeRecommendation} result - Recommendation to describe.
 * @returns {{ area: string; label: string }[]} Areas in chest, waist, hip order.
 */
export function describeFit(
  result: SizeRecommendation,
): { area: string; label: string }[] {
  return [
    { area: msg('Chest'), label: fitLabels[result.chestFit] },
    { area: msg('Waistline'), label: fitLabels[result.waistFit] },
    { area: msg('Hips'), label: fitLabels[result.hipFit] },
  ].flatMap(({ area, label }) => (label ? [{ area, label }] : []));
}

/**
 * Finds the product's own size option for a size chart code, ignoring case and spaces.
 *
 * @param {string[]} sizes - Size options sold for the product.
 * @param {string} code - Recommended size chart code.
 * @returns {string | undefined} Matching option, or undefined when it is not sold.
 */
export function findProductSize(
  sizes: string[],
  code: string,
): string | undefined {
  const normalize = (value: string) => value.trim().toLowerCase();
  return sizes.find((size) => normalize(size) === normalize(code));
}

/**
 * Explains a failed recommendation to the shopper.
 *
 * @param {unknown} error - Error thrown by the recommendation service.
 * @returns {string} Vietnamese message safe to display.
 */
export function getSizeRecommendationErrorMessage(error: unknown): string {
  if (error instanceof ApiRequestError) {
    if (error.code === 'SIZE_CHART_NOT_FOUND')
      return msg('No size chart for this product.');
    if (error.status === 400) return msg('Check your measurements.');
  }
  return msg('Could not recommend a size. Try again.');
}
