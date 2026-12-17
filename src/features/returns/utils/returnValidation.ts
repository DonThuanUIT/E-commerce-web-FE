import type { ReturnRequestType } from '../types/returnType';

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

/**
 * Mirrors backend ReturnServiceImpl net difference calculation:
 * sum((originalPrice - exchangePrice) * quantity).
 */
export function computeExchangeFinancialEstimate(
  items: ReadonlyArray<
    Pick<
      ReturnFormItemDraft,
      'quantity' | 'originalUnitPrice' | 'exchangeUnitPrice'
    >
  >,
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
    refundAmount: netDifference > 0 ? netDifference : 0,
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
    errors.orderId = 'Vui lòng chọn đơn hàng đủ điều kiện đổi trả.';
  }

  if (!input.reasonCategory.trim()) {
    errors.reasonCategory = 'Vui lòng chọn lý do đổi trả.';
  }

  if (input.items.length === 0) {
    errors.items = 'Vui lòng chọn ít nhất một sản phẩm trong đơn hàng.';
  } else {
    for (const item of input.items) {
      if (
        !Number.isInteger(item.quantity) ||
        item.quantity < 1 ||
        item.quantity > item.maxQuantity
      ) {
        errors.items = `Số lượng đổi trả phải nằm trong khoảng từ 1 đến ${item.maxQuantity}.`;
        break;
      }

      if (input.type === 'EXCHANGE') {
        const candidateId = item.exchangeVariantId?.trim() || '';
        if (!candidateId) {
          exchangeVariantErrors[item.orderItemId] =
            'Vui lòng chọn hoặc nhập mã UUID biến thể muốn đổi.';
        } else if (!UUID_REGEX.test(candidateId)) {
          exchangeVariantErrors[item.orderItemId] =
            'Mã biến thể đổi không đúng định dạng UUID.';
        } else if (
          item.originalVariantId &&
          candidateId.toLowerCase() === item.originalVariantId.toLowerCase()
        ) {
          exchangeVariantErrors[item.orderItemId] =
            'Biến thể mới phải khác biến thể bạn đã mua.';
        }
      }
    }
  }

  if (Object.keys(exchangeVariantErrors).length > 0) {
    errors.exchangeVariantErrors = exchangeVariantErrors;
    if (!errors.items) {
      errors.items =
        'Vui lòng hoàn tất thông tin biến thể đổi cho mọi sản phẩm.';
    }
  }

  const cleanedImageUrls = input.imageUrls
    .map((url) => url.trim())
    .filter(Boolean);

  if (cleanedImageUrls.length === 0) {
    errors.imageUrls = 'Vui lòng thêm ít nhất một ảnh bằng chứng.';
  } else if (cleanedImageUrls.length > RETURN_IMAGE_LIMIT) {
    errors.imageUrls = `Chỉ được gửi tối đa ${RETURN_IMAGE_LIMIT} ảnh bằng chứng.`;
  } else if (cleanedImageUrls.some((url) => !isReturnEvidenceUrl(url))) {
    errors.imageUrls =
      'Hãy chọn ảnh JPEG, PNG, WebP hoặc nhập đường dẫn bắt đầu bằng http:// hoặc https://.';
  }

  const estimate =
    input.type === 'EXCHANGE'
      ? computeExchangeFinancialEstimate(input.items)
      : null;
  const needsBankInfo =
    input.type === 'REFUND' ||
    Boolean(input.requiresBankForRefundDiff) ||
    Boolean(estimate && estimate.refundAmount > 0);

  if (needsBankInfo) {
    if (!input.bankName.trim()) {
      errors.bankName = 'Vui lòng nhập tên ngân hàng nhận hoàn tiền.';
    }
    if (!input.bankAccountNumber.trim()) {
      errors.bankAccountNumber = 'Vui lòng nhập số tài khoản ngân hàng.';
    }
    if (!input.bankAccountHolder.trim()) {
      errors.bankAccountHolder =
        'Vui lòng nhập tên chủ tài khoản ngân hàng (viết hoa không dấu).';
    }
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    cleanedImageUrls,
  };
}
