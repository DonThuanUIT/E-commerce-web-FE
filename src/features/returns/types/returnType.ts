import { msg } from '../../../shared/i18n/language.ts';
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
  { value: 'DEFECTIVE', label: msg('Manufacturing defect / damage') },
  { value: 'WRONG_SIZE', label: msg('Wrong size / exchange') },
  { value: 'NOT_AS_DESCRIBED', label: msg('Not as described / wrong product') },
  { value: 'OTHER', label: msg('Other reason') },
];

export const RETURN_CONDITION_OPTIONS: ReadonlyArray<{
  value: ReturnItemCondition;
  label: string;
}> = [
  { value: 'INTACT', label: msg('Unused with tags') },
  { value: 'OPENED', label: msg('Opened / tried on') },
  { value: 'DEFECTIVE', label: msg('Defective / torn / damaged') },
  { value: 'DAMAGED', label: msg('Damaged in transit') },
];

export const RETURN_REASON_LABELS: Record<string, string> = {
  DEFECTIVE: msg('Defective / damaged'),
  WRONG_SIZE: msg('Size exchange / poor fit'),
  NOT_AS_DESCRIBED: msg('Not as described / wrong model'),
  OTHER: msg('Other reason'),
};

export const RETURN_CONDITION_LABELS: Record<string, string> = {
  INTACT: msg('Tags intact'),
  OPENED: msg('Opened'),
  DAMAGED: msg('Shipping damage'),
  DEFECTIVE: msg('Manufacturing defect'),
};

export const RETURN_REFUND_STATUS_LABELS: Record<string, string> = {
  UNPAID: msg('Refund pending'),
  PAID: msg('Refunded'),
  CANCELLED: msg('Refund cancelled'),
  NOT_APPLICABLE: msg('No refund'),
};

export const RETURN_REFUND_METHOD_LABELS: Record<string, string> = {
  BANK_TRANSFER: msg('Bank transfer'),
  CASH_AT_STORE: msg('Cash in store'),
  COD: msg('Collect difference on delivery'),
  NOT_APPLICABLE: msg('Even exchange (no payment)'),
};

export interface ReturnStatusMeta {
  label: string;
  badgeClass: string;
}

export const RETURN_STATUS_META: Record<string, ReturnStatusMeta> = {
  REQUESTED: {
    label: msg('Awaiting review'),
    badgeClass: 'border-amber-200 bg-amber-50 text-amber-800',
  },
  APPROVED: {
    label: msg('Request approved'),
    badgeClass: 'border-blue-200 bg-blue-50 text-blue-800',
  },
  RECEIVED: {
    label: msg('Received at warehouse'),
    badgeClass: 'border-indigo-200 bg-indigo-50 text-indigo-800',
  },
  COMPLETED: {
    label: msg('Return complete'),
    badgeClass: 'border-emerald-200 bg-emerald-50 text-emerald-800',
  },
  REJECTED: {
    label: msg('Request rejected'),
    badgeClass: 'border-rose-200 bg-rose-50 text-rose-800',
  },
  CANCELLED: {
    label: msg('Request cancelled'),
    badgeClass: 'border-[#eaeaea] bg-[#f4f4f5] text-[#52525b]',
  },
};

export function getReturnStatusMeta(status: string): ReturnStatusMeta {
  const normalized = status?.toUpperCase() || '';
  return (
    RETURN_STATUS_META[normalized] || {
      label: status || msg('Processing'),
      badgeClass: 'border-[#eaeaea] bg-[#fafafa] text-[#333333]',
    }
  );
}
