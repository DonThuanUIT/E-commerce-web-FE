import { msg, uiLocale } from '../../../shared/i18n/language.ts';
import type {
  StoreSettings,
  SystemSettings,
  SystemSettingsFormErrors,
  SystemSettingsFormValues,
  UpdateSystemSettingsPayload,
} from '../types/systemSettingsType.ts';
import { formatVND } from '../../../shared/utils/formatters.ts';

/**
 * Inclusive limits mirrored from cnweb-server `UpdateSystemSettingsCommand`.
 * The server enforces them again; these only give earlier feedback.
 */
export const SYSTEM_SETTINGS_LIMITS = {
  defaultShippingFee: { min: 0, max: 5_000_000 },
  freeShippingThreshold: { min: 0, max: 1_000_000_000 },
  returnWindowDays: { min: 1, max: 90 },
  orderReservationMinutes: { min: 5, max: 1440 },
} as const;

type NumericField = keyof typeof SYSTEM_SETTINGS_LIMITS;

const NUMERIC_FIELDS: NumericField[] = [
  'defaultShippingFee',
  'freeShippingThreshold',
  'returnWindowDays',
  'orderReservationMinutes',
];

const FIELD_LABELS: Record<NumericField, string> = {
  defaultShippingFee: msg('Delivery fee'),
  freeShippingThreshold: msg('Free shipping threshold'),
  returnWindowDays: msg('Return window'),
  orderReservationMinutes: msg('Reservation time'),
};

const FIELD_UNITS: Record<NumericField, string> = {
  defaultShippingFee: msg('VND'),
  freeShippingThreshold: msg('VND'),
  returnWindowDays: msg(' days'),
  orderReservationMinutes: msg(' minutes'),
};

/**
 * Copies saved settings into editable form values.
 *
 * @param {SystemSettings} settings - Settings returned by the server.
 * @returns {SystemSettingsFormValues} Form values with numbers as strings.
 */
export function toSystemSettingsFormValues(
  settings: SystemSettings,
): SystemSettingsFormValues {
  return {
    defaultShippingFee: String(settings.defaultShippingFee),
    freeShippingThreshold: String(settings.freeShippingThreshold),
    returnWindowDays: String(settings.returnWindowDays),
    orderReservationMinutes: String(settings.orderReservationMinutes),
    qrPaymentEnabled: settings.qrPaymentEnabled,
  };
}

/**
 * Checks each numeric field is a whole number within its server limits.
 *
 * @param {SystemSettingsFormValues} values - Unsaved form values.
 * @returns {SystemSettingsFormErrors} One message per invalid field; empty when valid.
 */
export function validateSystemSettingsForm(
  values: SystemSettingsFormValues,
): SystemSettingsFormErrors {
  const errors: SystemSettingsFormErrors = {};
  for (const field of NUMERIC_FIELDS) {
    const raw = values[field].trim();
    const { min, max } = SYSTEM_SETTINGS_LIMITS[field];
    const label = FIELD_LABELS[field];
    if (!raw) {
      errors[field] = msg('{0} is required.', label);
    } else if (!/^\d+$/.test(raw)) {
      errors[field] = msg('{0} must be a nonnegative integer.', label);
    } else {
      const value = Number(raw);
      if (value < min || value > max) {
        const unit = FIELD_UNITS[field];
        errors[field] =
          msg(
            '{0} must be from {1}{2} ',
            label,
            min.toLocaleString(uiLocale),
            unit,
          ) + msg('to {0}{1}.', max.toLocaleString(uiLocale), unit);
      }
    }
  }
  return errors;
}

/**
 * Converts validated form values into the update request body.
 *
 * @param {SystemSettingsFormValues} values - Form values that passed validation.
 * @returns {UpdateSystemSettingsPayload} Request body with numeric fields parsed.
 */
export function toUpdateSystemSettingsPayload(
  values: SystemSettingsFormValues,
): UpdateSystemSettingsPayload {
  return {
    defaultShippingFee: Number(values.defaultShippingFee.trim()),
    freeShippingThreshold: Number(values.freeShippingThreshold.trim()),
    returnWindowDays: Number(values.returnWindowDays.trim()),
    orderReservationMinutes: Number(values.orderReservationMinutes.trim()),
    qrPaymentEnabled: values.qrPaymentEnabled,
  };
}

/**
 * Tells whether the form differs from the saved settings.
 *
 * @param {SystemSettingsFormValues} values - Current form values.
 * @param {SystemSettings} saved - Last settings loaded from the server.
 * @returns {boolean} True when saving would change at least one value.
 */
export function hasSystemSettingsChanges(
  values: SystemSettingsFormValues,
  saved: SystemSettings,
): boolean {
  const original = toSystemSettingsFormValues(saved);
  return (
    NUMERIC_FIELDS.some(
      (field) => values[field].trim() !== original[field].trim(),
    ) || values.qrPaymentEnabled !== original.qrPaymentEnabled
  );
}

/**
 * Computes the shipping fee the server will charge, mirroring
 * `SystemSettingsService.shippingFeeFor` in cnweb-server.
 *
 * @param {number} subtotal - Merchandise total in VND before discounts.
 * @param {Pick<StoreSettings, 'defaultShippingFee' | 'freeShippingThreshold'>} settings - Current shipping policy.
 * @returns {number} `0` when the enabled threshold is reached, otherwise the flat fee.
 */
export function calculateShippingFee(
  subtotal: number,
  settings: Pick<StoreSettings, 'defaultShippingFee' | 'freeShippingThreshold'>,
): number {
  const { defaultShippingFee, freeShippingThreshold } = settings;
  return freeShippingThreshold > 0 && subtotal >= freeShippingThreshold
    ? 0
    : defaultShippingFee;
}

/**
 * Returns how much more the customer must add to reach free shipping.
 *
 * @param {number} subtotal - Merchandise total in VND before discounts.
 * @param {Pick<StoreSettings, 'defaultShippingFee' | 'freeShippingThreshold'>} settings - Current shipping policy.
 * @returns {number | null} Remaining VND, or null when shipping is already free or no threshold applies.
 */
export function amountUntilFreeShipping(
  subtotal: number,
  settings: Pick<StoreSettings, 'defaultShippingFee' | 'freeShippingThreshold'>,
): number | null {
  if (settings.defaultShippingFee <= 0 || settings.freeShippingThreshold <= 0) {
    return null;
  }
  const remaining = settings.freeShippingThreshold - subtotal;
  return remaining > 0 ? remaining : null;
}

/**
 * Describes the shipping fee before a cart exists, such as on a product page.
 *
 * @param {StoreSettings} settings - Public store policy.
 * @returns {string} One or two sentences.
 */
export function describeShippingFee(
  settings: Pick<StoreSettings, 'defaultShippingFee' | 'freeShippingThreshold'>,
): string {
  const { defaultShippingFee: fee, freeShippingThreshold: threshold } =
    settings;
  if (fee === 0) return msg('Free shipping.');
  const flatFee = msg('Shipping fee: {0}.', formatVND(fee));
  return threshold > 0
    ? msg(
        '{0} Free shipping on orders of {1} or more.',
        flatFee,
        formatVND(threshold),
      )
    : flatFee;
}
