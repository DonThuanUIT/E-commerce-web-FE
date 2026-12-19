/**
 * Payment gateway deployment state reported by `GET /api/v1/admin/settings`.
 *
 * The server never returns gateway credentials; it only reports whether the
 * environment supplies them.
 */
export interface PaymentGatewayState {
  /** Gateway integration identifier, e.g. `SEPAY_SANDBOX`. */
  provider: string;
  /** Whether the server environment has every credential the gateway needs. */
  credentialsConfigured: boolean;
  /** Whether customers can pay by QR right now: enabled by an admin and configured. */
  qrPaymentAvailable: boolean;
}

/** Store operating settings as returned to administrators (US-40). */
export interface SystemSettings {
  /** Flat shipping fee in VND charged on each new order; `0` is free shipping. */
  defaultShippingFee: number;
  /** Subtotal in VND from which shipping is free; `0` disables the threshold. */
  freeShippingThreshold: number;
  /** Days after delivery during which a customer may request a return. */
  returnWindowDays: number;
  /** Minutes the stock of an unpaid order stays reserved while the customer pays. */
  orderReservationMinutes: number;
  /** Whether customers are offered online QR payment. */
  qrPaymentEnabled: boolean;
  /** Read-only payment gateway state. */
  paymentGateway: PaymentGatewayState;
  /** ISO timestamp of the latest saved change, or null when never recorded. */
  updatedAt: string | null;
}

/** Body of `PUT /api/v1/admin/settings`; every field is required. */
export interface UpdateSystemSettingsPayload {
  defaultShippingFee: number;
  freeShippingThreshold: number;
  returnWindowDays: number;
  orderReservationMinutes: number;
  qrPaymentEnabled: boolean;
}

/**
 * Unsaved admin form values. Numeric fields stay strings while editing so an
 * emptied input is not silently turned into `0`.
 */
export interface SystemSettingsFormValues {
  defaultShippingFee: string;
  freeShippingThreshold: string;
  returnWindowDays: string;
  orderReservationMinutes: string;
  qrPaymentEnabled: boolean;
}

/** Field-level validation messages keyed by payload field name. */
export type SystemSettingsFormErrors = Partial<
  Record<keyof UpdateSystemSettingsPayload, string>
>;

/** Public store policy from `GET /api/v1/store-settings` used by cart and checkout. */
export interface StoreSettings {
  /** Flat shipping fee in VND; `0` is free shipping. */
  defaultShippingFee: number;
  /** Subtotal in VND from which shipping is free; `0` disables the threshold. */
  freeShippingThreshold: number;
  /** Days after delivery during which a return may be requested. */
  returnWindowDays: number;
  /** Minutes the stock of an unpaid order stays reserved. */
  orderReservationMinutes: number;
  /** Whether online QR payment is offered. */
  qrPaymentAvailable: boolean;
}
