export interface SepayStatus {
  orderCode: string;
  amount: number;
  orderStatus: string;
  paymentStatus: string;
}

export function matchesOrder(
  status: SepayStatus | null | undefined,
  order: { orderCode: string; pricing: { grandTotal: number } },
): status is SepayStatus {
  return (
    !!status &&
    status.orderCode === order.orderCode &&
    status.amount === order.pricing.grandTotal
  );
}

export function shouldPollPayment(
  status: SepayStatus | undefined,
  expiresAt: string,
  now: number,
) {
  // Allow a delayed notification to arrive without extending the QR payment window.
  return (
    status?.orderStatus === 'PENDING' &&
    status.paymentStatus === 'UNPAID' &&
    now < Date.parse(expiresAt) + 60_000
  );
}
