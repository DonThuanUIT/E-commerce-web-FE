import type {
  ReturnItemCondition,
  ReturnRequestDetail,
} from '../../returns/types/returnType';

export type AdminReturnStatus =
  | 'REQUESTED'
  | 'APPROVED'
  | 'RECEIVED'
  | 'COMPLETED'
  | 'REJECTED'
  | 'CANCELLED';

export interface AdminReturnListItem {
  id: string;
  orderId: string;
  orderCode: string;
  customerName: string;
  customerPhone: string;
  type: string;
  status: string;
  reasonCategory: string;
  refundAmount: number;
  surchargeAmount: number;
  refundStatus: string | null;
  totalItems: number;
  firstItemName: string | null;
  firstItemImageUrl: string | null;
  createdAt: string;
}

export interface AdminReturnPage {
  items: AdminReturnListItem[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  first: boolean;
  last: boolean;
}

export interface AdminReturnDetail {
  request: ReturnRequestDetail;
  restockedItemIds: string[];
  customerName: string;
  customerPhone: string;
  orderDiscountTotal: number;
  orderGrandTotal: number;
}

export interface AdminReturnQuery {
  q?: string;
  status?: string;
  type?: string;
  page?: number;
  size?: number;
}

export interface ReturnInspection {
  returnItemId: string;
  condition: ReturnItemCondition;
  restock: boolean;
}

/** A staff action on one return, with the request body its endpoint expects. */
export type AdminReturnAction =
  | { action: 'approve'; body: { staffNote?: string } }
  | { action: 'reject'; body: { reason: string } }
  | {
      action: 'receive';
      body: {
        items: ReturnInspection[];
        refundAmount?: number;
        staffNote?: string;
      };
    }
  | {
      action: 'complete';
      body: { transactionRef?: string; staffNote?: string };
    };
