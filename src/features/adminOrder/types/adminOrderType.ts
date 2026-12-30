import { msg } from '../../../shared/i18n/language.ts';
import type { PageResponse } from '../../../shared/types/apiType';

export interface OrderStatusInfo {
  id: number;
  code: string;
  name: string;
}

export interface OrderPaymentStatusInfo {
  id: number;
  code: string;
  name: string;
}

export interface OrderItemSummary {
  id: string;
  variantId: string | null;
  productName: string;
  sku: string;
  attributesSummary: string | null;
  imageUrl: string | null;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
}

export interface OrderRecipient {
  name: string;
  phone: string;
  address: string;
  note: string | null;
}

export interface OrderPricing {
  subtotal: number;
  discountTotal: number;
  shippingFee: number;
  grandTotal: number;
  couponCode: string | null;
}

export interface OrderPaymentInfo {
  id: string;
  methodCode: string;
  methodName: string;
  provider: string | null;
  providerTxnId: string | null;
  amount: number;
  statusCode: string;
  statusName: string;
  expiresAt: string | null;
  paidAt: string | null;
  createdAt: string;
}

export interface OrderRefundInfo {
  id: string;
  amount: number;
  status: string;
  reason: string | null;
  refundMethod: string | null;
  transactionRef: string | null;
  processedAt: string | null;
  createdAt: string;
}

export interface OrderStatusHistoryInfo {
  id: string;
  fromStatus: OrderStatusInfo | null;
  toStatus: OrderStatusInfo;
  changedByStaffId: string | null;
  changedByStaffName?: string | null;
  note: string | null;
  createdAt: string;
}

export interface AdminOrderSummary {
  id: string;
  orderCode: string;
  customerId: string | null;
  guestEmail: string | null;
  recipientName: string;
  recipientPhone: string;
  status: OrderStatusInfo;
  paymentStatus: OrderPaymentStatusInfo;
  grandTotal: number;
  totalItems: number;
  placedAt: string;
}

export interface AdminOrderDetail {
  id: string;
  orderCode: string;
  customerId: string | null;
  guestEmail: string | null;
  guestPhone: string | null;
  status: OrderStatusInfo;
  paymentStatus: OrderPaymentStatusInfo;
  recipient: OrderRecipient;
  pricing: OrderPricing;
  placedAt: string;
  cancelledAt: string | null;
  cancelReason: string | null;
  createdAt: string;
  updatedAt: string;
  items: OrderItemSummary[];
  payments: OrderPaymentInfo[];
  refunds: OrderRefundInfo[];
  statusHistory: OrderStatusHistoryInfo[];
}

export interface AdminOrderQueryParams {
  orderCode?: string;
  status?: string;
  paymentStatus?: string;
  fromDate?: string;
  toDate?: string;
  page?: number;
  size?: number;
  sort?: string;
}

export type AdminOrderPageResponse = PageResponse<AdminOrderSummary>;

export const ORDER_STATUS_OPTIONS: ReadonlyArray<{
  code: string;
  label: string;
}> = [
  { code: 'ALL', label: msg('All') },
  { code: 'PENDING', label: msg('Pending') },
  { code: 'CONFIRMED', label: msg('Confirmed') },
  { code: 'PACKING', label: msg('Packing') },
  { code: 'SHIPPING', label: msg('Out for delivery') },
  { code: 'DELIVERED', label: msg('Delivered') },
  { code: 'COMPLETED', label: msg('Completed') },
  { code: 'CANCELLED', label: msg('Cancelled') },
  { code: 'RETURNED', label: msg('Return / Refund') },
];

export const ORDER_PAYMENT_STATUS_OPTIONS: ReadonlyArray<{
  code: string;
  label: string;
}> = [
  { code: '', label: msg('All payments') },
  { code: 'UNPAID', label: msg('Unpaid') },
  { code: 'PAID', label: msg('Paid') },
  { code: 'REFUNDED', label: msg('Refunded') },
];

export const ORDER_REFUND_STATUS_LABELS: Readonly<
  Record<string, () => string>
> = {
  PENDING: () => msg('Refund pending'),
  COMPLETED: () => msg('Refunded'),
};

export function getOrderStatusBadgeClass(code?: string): string {
  switch (code?.toUpperCase()) {
    case 'DELIVERED':
    case 'COMPLETED':
      return 'bg-emerald-50 text-emerald-800 border-emerald-200';
    case 'CONFIRMED':
    case 'PACKING':
      return 'bg-blue-50 text-blue-800 border-blue-200';
    case 'SHIPPING':
      return 'bg-indigo-50 text-indigo-800 border-indigo-200';
    case 'CANCELLED':
      return 'bg-rose-50 text-rose-800 border-rose-200';
    case 'RETURNED':
      return 'bg-purple-50 text-purple-800 border-purple-200';
    default:
      return 'bg-amber-50 text-amber-800 border-amber-200';
  }
}

export function getPaymentStatusBadgeClass(code?: string): string {
  switch (code?.toUpperCase()) {
    case 'PAID':
    case 'SUCCESS':
    case 'COMPLETED':
      return 'bg-emerald-50 text-emerald-800 border-emerald-200';
    case 'REFUNDED':
      return 'bg-slate-100 text-slate-800 border-slate-300';
    case 'FAILED':
    case 'EXPIRED':
      return 'bg-rose-50 text-rose-800 border-rose-200';
    default:
      return 'bg-amber-50 text-amber-800 border-amber-200';
  }
}
