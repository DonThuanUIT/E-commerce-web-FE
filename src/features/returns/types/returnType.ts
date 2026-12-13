export type ReturnRequestType = 'REFUND' | 'EXCHANGE';

export type ReturnReasonCategory =
  'DEFECTIVE' | 'WRONG_SIZE' | 'NOT_AS_DESCRIBED' | 'OTHER';

export type ReturnItemCondition = 'INTACT' | 'OPENED' | 'DAMAGED' | 'DEFECTIVE';

export interface ReturnItemInput {
  orderItemId: string;
  quantity: number;
  itemCondition?: string;
  exchangeVariantId?: string | null;
}

export interface CreateReturnRequestPayload {
  orderId: string;
  type: ReturnRequestType;
  reasonCategory: string;
  customerNote?: string;
  bankName?: string;
  bankAccountNumber?: string;
  bankAccountHolder?: string;
  items: ReturnItemInput[];
  imageUrls: string[];
}

export interface ReturnItemDetail {
  id: string;
  orderItemId: string;
  productName: string;
  sku: string;
  attributesSummary: string | null;
  imageUrl: string | null;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
  itemCondition: string;
  exchangeVariantId: string | null;
  exchangeVariantSku: string | null;
  exchangeVariantAttributesSummary: string | null;
  exchangeUnitPrice: number | null;
}

export interface ReturnRequestSummary {
  id: string;
  orderId: string;
  orderCode: string;
  type: string;
  status: string;
  reasonCategory: string;
  refundAmount: number;
  surchargeAmount: number;
  totalItems: number;
  createdAt: string;
}

export interface ReturnRequestDetail {
  id: string;
  orderId: string;
  orderCode: string;
  customerId: string;
  type: string;
  status: string;
  reasonCategory: string;
  customerNote: string | null;
  refundAmount: number;
  surchargeAmount: number;
  refundMethod: string | null;
  refundStatus: string | null;
  bankName: string | null;
  bankAccountNumber: string | null;
  bankAccountHolder: string | null;
  staffNote: string | null;
  items: ReturnItemDetail[];
  imageUrls: string[];
  createdAt: string;
  updatedAt: string;
}

export const RETURN_REASON_OPTIONS: ReadonlyArray<{
  value: ReturnReasonCategory;
  label: string;
}> = [
  { value: 'DEFECTIVE', label: 'Sản phẩm lỗi / Hư hỏng từ nhà sản xuất' },
  { value: 'WRONG_SIZE', label: 'Không vừa kích cỡ / Muốn đổi size khác' },
  { value: 'NOT_AS_DESCRIBED', label: 'Không đúng mô tả / Giao sai mẫu' },
  { value: 'OTHER', label: 'Lý do khác' },
];

export const RETURN_CONDITION_OPTIONS: ReadonlyArray<{
  value: ReturnItemCondition;
  label: string;
}> = [
  { value: 'INTACT', label: 'Còn nguyên tem mác, chưa sử dụng' },
  { value: 'OPENED', label: 'Đã mở hộp / thử đồ' },
  { value: 'DEFECTIVE', label: 'Phát hiện lỗi / rách / hỏng' },
  { value: 'DAMAGED', label: 'Hư hỏng trong quá trình vận chuyển' },
];

export const RETURN_REASON_LABELS: Record<string, string> = {
  DEFECTIVE: 'Sản phẩm lỗi / Hư hỏng',
  WRONG_SIZE: 'Đổi kích cỡ / Không vừa size',
  NOT_AS_DESCRIBED: 'Không đúng mô tả / Sai mẫu',
  OTHER: 'Lý do khác',
};

export const RETURN_CONDITION_LABELS: Record<string, string> = {
  INTACT: 'Nguyên tem mác',
  OPENED: 'Đã mở hộp',
  DAMAGED: 'Hư hỏng vận chuyển',
  DEFECTIVE: 'Lỗi sản xuất',
};

export const RETURN_REFUND_STATUS_LABELS: Record<string, string> = {
  UNPAID: 'Chờ hoàn tiền',
  PAID: 'Đã hoàn tiền',
  CANCELLED: 'Đã huỷ hoàn tiền',
  NOT_APPLICABLE: 'Không phát sinh hoàn tiền',
};

export const RETURN_REFUND_METHOD_LABELS: Record<string, string> = {
  BANK_TRANSFER: 'Chuyển khoản ngân hàng',
  CASH_AT_STORE: 'Tiền mặt tại cửa hàng',
  COD: 'Thu hộ chênh lệch khi giao hàng đổi (COD)',
  NOT_APPLICABLE: 'Đổi ngang giá (Không phát sinh thu/chi)',
};

export interface ReturnStatusMeta {
  label: string;
  badgeClass: string;
}

export const RETURN_STATUS_META: Record<string, ReturnStatusMeta> = {
  REQUESTED: {
    label: 'Chờ tiếp nhận',
    badgeClass: 'border-amber-200 bg-amber-50 text-amber-800',
  },
  APPROVED: {
    label: 'Đã duyệt yêu cầu',
    badgeClass: 'border-blue-200 bg-blue-50 text-blue-800',
  },
  RECEIVED: {
    label: 'Kho đã nhận hàng',
    badgeClass: 'border-indigo-200 bg-indigo-50 text-indigo-800',
  },
  COMPLETED: {
    label: 'Hoàn tất đổi trả',
    badgeClass: 'border-emerald-200 bg-emerald-50 text-emerald-800',
  },
  REJECTED: {
    label: 'Từ chối yêu cầu',
    badgeClass: 'border-rose-200 bg-rose-50 text-rose-800',
  },
  CANCELLED: {
    label: 'Đã huỷ yêu cầu',
    badgeClass: 'border-[#eaeaea] bg-[#f4f4f5] text-[#52525b]',
  },
};

export function getReturnStatusMeta(status: string): ReturnStatusMeta {
  const normalized = status?.toUpperCase() || '';
  return (
    RETURN_STATUS_META[normalized] || {
      label: status || 'Đang xử lý',
      badgeClass: 'border-[#eaeaea] bg-[#fafafa] text-[#333333]',
    }
  );
}
