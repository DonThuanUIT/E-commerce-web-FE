import type { PlacedOrder } from '../types/orderType';
import { matchesOrder, type SepayStatus } from './sepayStatus.ts';

/**
 * How the shopper wants to pay. The server does not know about it: placing an order is the
 * same either way, and the server only learns of a QR payment when one is prepared.
 */
export type PaymentChoice = 'cod' | 'qr';

export type PaymentPhase =
  'pending' | 'loading' | 'unknown' | 'paid' | 'expired' | 'cancelled';

export interface SavedPaymentChoice {
  choice: PaymentChoice;
  /** A QR code was already requested automatically for this order. */
  qrRequested: boolean;
}

const PAYMENT_CHOICE_KEY = 'last_payment_choice';

export function parsePaymentChoice(value: unknown): PaymentChoice | null {
  return value === 'cod' || value === 'qr' ? value : null;
}

/** QR counts only while SePay is on; loading, failed or switched off means COD. */
export function availablePaymentChoice(
  choice: PaymentChoice,
  sepayEnabled: boolean | undefined,
): PaymentChoice {
  return sepayEnabled === true ? choice : 'cod';
}

/** Payment choice of the latest order, kept for the tab so a reload shows the same page. */
export const paymentChoiceStorage = {
  /** Returns false when the browser refuses to store it. */
  save(
    orderId: string,
    choice: PaymentChoice,
    qrRequested: boolean = false,
  ): boolean {
    try {
      window.sessionStorage.setItem(
        PAYMENT_CHOICE_KEY,
        JSON.stringify({ orderId, choice, qrRequested }),
      );
      return true;
    } catch {
      return false;
    }
  },

  /** Returns null for another order's choice or unreadable data. */
  read(orderId: string): SavedPaymentChoice | null {
    try {
      const saved = JSON.parse(
        window.sessionStorage.getItem(PAYMENT_CHOICE_KEY) ?? 'null',
      );
      const choice = parsePaymentChoice(saved?.choice);
      if (!choice || saved.orderId !== orderId) return null;
      return { choice, qrRequested: saved.qrRequested !== false };
    } catch {
      return null;
    }
  },

  /**
   * True once per order, for the caller that may request the QR code without a click. It fails
   * closed: if the request cannot be recorded, the shopper has to press the button.
   */
  claimQrRequest(orderId: string): boolean {
    const saved = this.read(orderId);
    if (saved?.choice !== 'qr' || saved.qrRequested) return false;
    return this.save(orderId, 'qr', true);
  },
};

/** Reads the payment phase from what the server last reported. */
export function getPaymentPhase({
  status,
  order,
  isLoading,
  isError,
  sepayEnabled,
  remainingMs,
}: {
  status: SepayStatus | undefined;
  order: PlacedOrder['order'];
  isLoading: boolean;
  isError: boolean;
  sepayEnabled: boolean | undefined;
  remainingMs: number;
}): PaymentPhase {
  const matched = matchesOrder(status, order);
  if (matched && status.orderStatus === 'CANCELLED') return 'cancelled';
  if (matched && status.paymentStatus === 'PAID') return 'paid';
  if (isLoading) return 'loading';
  if (
    sepayEnabled !== true ||
    isError ||
    !matched ||
    status.orderStatus !== 'PENDING' ||
    status.paymentStatus !== 'UNPAID'
  )
    return 'unknown';
  return remainingMs > 0 ? 'pending' : 'expired';
}

/**
 * Picks the payment block of the confirmation page. What the server reports always wins over
 * the shopper's choice, which only decides between the blocks while payment is still open.
 *
 * - `cod`: pay on delivery.
 * - `cod-switch`: pay on delivery, with the button that changes to QR.
 * - `sepay`: the SePay panel for the current phase.
 */
export function getPaymentView({
  choice,
  qrRequested,
  sepayEnabled,
  phase,
}: {
  choice: PaymentChoice | null;
  qrRequested: boolean;
  sepayEnabled: boolean | undefined;
  phase: PaymentPhase;
}): 'cod' | 'cod-switch' | 'sepay' {
  if (phase === 'paid' || phase === 'cancelled') return 'sepay';
  // An order with a QR code is cancelled when unpaid, so it is not safe to promise COD.
  if (sepayEnabled === false) return qrRequested ? 'sepay' : 'cod';
  if (choice === 'cod') {
    if (phase === 'pending') return 'cod-switch';
    if (phase === 'loading') return 'cod';
  }
  return 'sepay';
}

/** Whether the SePay panel should request the QR code without waiting for a click. */
export function shouldRequestQr(
  choice: PaymentChoice | null,
  phase: PaymentPhase,
): boolean {
  return choice === 'qr' && phase === 'pending';
}
