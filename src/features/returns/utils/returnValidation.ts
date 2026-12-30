import { msg } from '../../../shared/i18n/language.ts';
import type {
  ReturnItemDetail,
  ReturnRequestDetail,
  ReturnRequestType,
} from '../types/returnType';

export const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const HTTP_URL_REGEX = /^https?:\/\/\S+$/i;
export const RETURN_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
export const RETURN_IMAGE_LIMIT = 6;
export const RETURN_IMAGE_BYTES_LIMIT = 2 * 1024 * 1024;

const IMAGE_DATA_URL_REGEX =
  /^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/i;

export function isReturnEvidenceUrl(value: string): boolean {
  return HTTP_URL_REGEX.test(value) || IMAGE_DATA_URL_REGEX.test(value);
}

export interface ReturnFormItemDraft {
  orderItemId: string;
  originalVariantId?: string;
  quantity: number;
  maxQuantity: number;
  itemCondition?: string;
  exchangeVariantId?: string | null;
  originalUnitPrice?: number;
  exchangeUnitPrice?: number | null;
}

export interface ReturnFormValidationInput {
  orderId: string;
  type: ReturnRequestType;
  reasonCategory: string;
  items: ReturnFormItemDraft[];
  imageUrls: string[];
  bankName: string;
  bankAccountNumber: string;
  bankAccountHolder: string;
  /** Whether an exchange pays money back; left out, it follows the undiscounted prices. */
  requiresBankForRefundDiff?: boolean;
}

export interface ReturnFormValidationErrors {
  orderId?: string;
  reasonCategory?: string;
  items?: string;
  exchangeVariantErrors?: Record<string, string>;
  imageUrls?: string;
  bankName?: string;
  bankAccountNumber?: string;
  bankAccountHolder?: string;
}

export interface ReturnFormValidationResult {
  valid: boolean;
  errors: ReturnFormValidationErrors;
  cleanedImageUrls: string[];
}

export interface ExchangeFinancialEstimate {
  knownPricesForAllItems: boolean;
  refundAmount: number;
  surchargeAmount: number;
}

type OrderDiscountPricing = { subtotal: number; discountTotal: number };

/** What the customer paid for goods of this gross price, after the order discount. */
function netOfDiscount(gross: number, pricing: OrderDiscountPricing): number {
  const { subtotal, discountTotal } = pricing;
  if (subtotal <= 0) return gross;
  const netPaidItems = Math.max(0, subtotal - Math.max(0, discountTotal));
  return Math.round((gross * netPaidItems) / subtotal);
}

/**
 * Part of the net paid amount the order's earlier requests use up (mirrors
 * backend ReturnServiceImpl): the net value of their goods, even when they were
 * exchanged or staff lowered the refund, so that money never moves to the
 * remaining items. Pass active requests only.
 */
export function sumClaimedByReturns(
  requests: ReadonlyArray<
    Pick<ReturnRequestDetail, 'type' | 'refundAmount'> & {
      items: ReadonlyArray<Pick<ReturnItemDetail, 'unitPrice' | 'quantity'>>;
    }
  >,
  pricing: OrderDiscountPricing,
): number {
  return requests.reduce((sum, request) => {
    const gross = request.items.reduce(
      (total, item) => total + item.unitPrice * item.quantity,
      0,
    );
    const net = netOfDiscount(gross, pricing);
    const isRefund = request.type.toUpperCase() === 'REFUND';
    return sum + (isRefund ? Math.max(net, request.refundAmount) : net);
  }, 0);
}

/**
 * Mirrors backend ReturnServiceImpl refund calculation:
 * deducts the proportional order discount from the selected items' gross price,
 * capping the final refund at remaining refundable net paid total so rounding
 * across sequential partial returns never over-refunds.
 */
export function computeEstimatedRefundAmount(
  items: ReadonlyArray<{ unitPrice: number; quantity: number }>,
  pricing?: OrderDiscountPricing | null,
  options?: {
    isReturningAllRemainingItems?: boolean;
    claimedByEarlierReturns?: number;
  },
): number {
  const returnedGross = items.reduce(
    (sum, item) => sum + item.unitPrice * item.quantity,
    0,
  );
  if (returnedGross <= 0 || !pricing) {
    return Math.max(0, returnedGross);
  }
  const subtotal = pricing.subtotal;
  const discountTotal = Math.max(0, Math.min(pricing.discountTotal, subtotal));
  if (discountTotal === 0 || subtotal <= 0) {
    return returnedGross;
  }
  const netPaidItems = subtotal - discountTotal;
  const claimed = Math.max(0, options?.claimedByEarlierReturns ?? 0);
  const remainingRefundable = Math.max(0, netPaidItems - claimed);
  if (options?.isReturningAllRemainingItems) {
    return remainingRefundable;
  }
  return Math.min(netOfDiscount(returnedGross, pricing), remainingRefundable);
}

/**
 * Mirrors backend ReturnServiceImpl net difference calculation:
 * sum((originalPrice - exchangePrice) * quantity). Money given back also loses
 * its share of the order discount; a surcharge is the full price difference.
 */
export function computeExchangeFinancialEstimate(
  items: ReadonlyArray<
    Pick<
      ReturnFormItemDraft,
      'quantity' | 'originalUnitPrice' | 'exchangeUnitPrice'
    >
  >,
  pricing?: OrderDiscountPricing | null,
  claimedByEarlierReturns = 0,
): ExchangeFinancialEstimate {
  if (items.length === 0) {
    return {
      knownPricesForAllItems: false,
      refundAmount: 0,
      surchargeAmount: 0,
    };
  }

  let knownPricesForAllItems = true;
  let netDifference = 0;

  for (const item of items) {
    if (
      typeof item.originalUnitPrice !== 'number' ||
      typeof item.exchangeUnitPrice !== 'number'
    ) {
      knownPricesForAllItems = false;
      continue;
    }
    netDifference +=
      (item.originalUnitPrice - item.exchangeUnitPrice) * item.quantity;
  }

  if (!knownPricesForAllItems) {
    return {
      knownPricesForAllItems: false,
      refundAmount: 0,
      surchargeAmount: 0,
    };
  }

  return {
    knownPricesForAllItems: true,
    refundAmount: computeEstimatedRefundAmount(
      [{ unitPrice: netDifference, quantity: 1 }],
      pricing,
      { claimedByEarlierReturns },
    ),
    surchargeAmount: netDifference < 0 ? Math.abs(netDifference) : 0,
  };
}

/**
 * Validates customer return/exchange request payloads against US-24 backend constraints.
 */
export function validateReturnForm(
  input: ReturnFormValidationInput,
): ReturnFormValidationResult {
  const errors: ReturnFormValidationErrors = {};
  const exchangeVariantErrors: Record<string, string> = {};

  if (!input.orderId.trim()) {
    errors.orderId = msg('Choose an eligible order.');
  }

  if (!input.reasonCategory.trim()) {
    errors.reasonCategory = msg('Choose a return reason.');
  }

  if (input.items.length === 0) {
    errors.items = msg('Select at least one product.');
  } else {
    for (const item of input.items) {
      if (
        !Number.isInteger(item.quantity) ||
        item.quantity < 1 ||
        item.quantity > item.maxQuantity
      ) {
        errors.items = msg('Enter a quantity from 1 to {0}.', item.maxQuantity);
        break;
      }

      if (input.type === 'EXCHANGE') {
        const candidateId = item.exchangeVariantId?.trim() || '';
        if (!candidateId) {
          exchangeVariantErrors[item.orderItemId] = msg(
            'Choose a replacement variant.',
          );
        } else if (!UUID_REGEX.test(candidateId)) {
          exchangeVariantErrors[item.orderItemId] = msg(
            'Choose the replacement variant again.',
          );
        } else if (
          item.originalVariantId &&
          candidateId.toLowerCase() === item.originalVariantId.toLowerCase()
        ) {
          exchangeVariantErrors[item.orderItemId] = msg(
            'Choose a different variant.',
          );
        }
      }
    }
  }

  if (Object.keys(exchangeVariantErrors).length > 0) {
    errors.exchangeVariantErrors = exchangeVariantErrors;
    if (!errors.items) {
      errors.items = msg('Complete replacement details.');
    }
  }

  const cleanedImageUrls = input.imageUrls
    .map((url) => url.trim())
    .filter(Boolean);

  if (cleanedImageUrls.length === 0) {
    errors.imageUrls = msg('Add at least one photo.');
  } else if (cleanedImageUrls.length > RETURN_IMAGE_LIMIT) {
    errors.imageUrls = msg('Add up to {0} photos.', RETURN_IMAGE_LIMIT);
  } else if (cleanedImageUrls.some((url) => !isReturnEvidenceUrl(url))) {
    errors.imageUrls = msg('Use JPEG, PNG, WebP or a valid image link.');
  }

  const estimate =
    input.type === 'EXCHANGE'
      ? computeExchangeFinancialEstimate(input.items)
      : null;
  const needsBankInfo =
    input.type === 'REFUND' ||
    (input.requiresBankForRefundDiff ??
      Boolean(estimate && estimate.refundAmount > 0));

  if (needsBankInfo) {
    if (!input.bankName.trim()) {
      errors.bankName = msg('Enter bank name.');
    }
    if (!input.bankAccountNumber.trim()) {
      errors.bankAccountNumber = msg('Enter account number.');
    }
    if (!input.bankAccountHolder.trim()) {
      errors.bankAccountHolder = msg('Enter account holder.');
    }
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    cleanedImageUrls,
  };
}
