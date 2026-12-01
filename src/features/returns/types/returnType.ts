export type ReturnType = 'REFUND' | 'EXCHANGE';
export type ReturnReason =
  'DEFECTIVE' | 'WRONG_SIZE' | 'NOT_AS_DESCRIBED' | 'OTHER';

export interface ReturnItemInput {
  orderItemId: string;
  quantity: number;
  itemCondition: 'INTACT' | 'DAMAGED' | 'DEFECTIVE';
  exchangeVariantId?: string;
}

export interface ReturnCommand {
  orderId: string;
  type: ReturnType;
  reasonCategory: ReturnReason;
  customerNote?: string;
  bankName?: string;
  bankAccountNumber?: string;
  bankAccountHolder?: string;
  items: ReturnItemInput[];
  imageUrls: string[];
}

export interface ReturnReceipt {
  id: string;
  orderCode: string;
  type: ReturnType;
  status: string;
  refundAmount: number;
  surchargeAmount: number;
}
