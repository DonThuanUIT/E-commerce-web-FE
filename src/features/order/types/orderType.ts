export interface OrderStatusInfo {
  id: number;
  code: string;
  name: string;
}

export interface OrderItem {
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

interface OrderHeader {
  id: string;
  orderCode: string;
  status: OrderStatusInfo;
  paymentStatus: OrderStatusInfo;
  placedAt: string;
}

export interface OrderSummary extends OrderHeader {
  grandTotal: number;
  totalItems: number;
  firstItem: OrderItem | null;
}

export interface OrderDetail extends OrderHeader {
  recipient: {
    name: string;
    phone: string;
    address: string;
    note: string | null;
  };
  pricing: {
    subtotal: number;
    discountTotal: number;
    shippingFee: number;
    grandTotal: number;
    couponCode: string | null;
  };
  cancelledAt: string | null;
  cancelReason: string | null;
  items: OrderItem[];
}
