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
  variantId: string;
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

export type CouponPricing = OrderPricing & { couponCode: string };

export interface OrderDetail {
  id: string;
  orderCode: string;
  status: OrderStatusInfo;
  paymentStatus: OrderPaymentStatusInfo;
  recipient: OrderRecipient;
  pricing: OrderPricing;
  placedAt: string;
  cancelledAt: string | null;
  cancelReason: string | null;
  items: OrderItemSummary[];
}

export interface OrderSummary {
  id: string;
  orderCode: string;
  status: OrderStatusInfo;
  paymentStatus: OrderPaymentStatusInfo;
  placedAt: string;
  grandTotal: number;
  totalItems: number;
  firstItem: OrderItemSummary | null;
}

export interface PlacedOrder {
  guestPaymentProof?: string | null;
  order: OrderDetail;
  reservationExpiresAt: string;
}

export interface PlaceOrderPayload {
  recipientName: string;
  phone: string;
  address: string;
  note?: string;
  guestEmail?: string;
  couponCode?: string;
  expectedGrandTotal?: number;
}

export interface CancelOrderPayload {
  reason: string;
}

export interface ShipmentInfo {
  id: string;
  orderId: string;
  carrierId: string;
  carrierName: string;
  carrierCode: string;
  trackingCode: string;
  status: number;
  statusName: string;
  shippingFeeActual: number | null;
  packedBy: string | null;
  packedAt: string | null;
  shippedAt: string | null;
  deliveredAt: string | null;
  trackingUrl: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ShipmentTrackingEvent {
  id: string;
  shipmentId: string;
  status: number;
  statusName: string;
  location: string | null;
  description: string | null;
  occurredAt: string;
  createdAt: string;
}

export interface ShipmentTrackingTimeline {
  shipment: ShipmentInfo;
  events: ShipmentTrackingEvent[];
}

/** How the customer chose to pay at checkout. The backend does not store it. */
export type CheckoutPaymentMethod = 'cod' | 'qr';
