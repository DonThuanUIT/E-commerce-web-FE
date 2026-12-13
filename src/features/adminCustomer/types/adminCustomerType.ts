export interface AdminCustomerStatusMeta {
  code: string;
  label: string;
}

export interface AdminCustomerSummary {
  id: string;
  email: string;
  phone: string | null;
  fullName: string;
  avatarUrl: string | null;
  status: string;
  emailVerified: boolean;
  createdAt: string;
  totalOrders: number;
  lifetimeValue: number;
  totalReturnRequests: number;
  lastOrderAt: string | null;
}

export interface AdminCustomerPageResponse {
  items: AdminCustomerSummary[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  first: boolean;
  last: boolean;
}

export interface AdminCustomerStats {
  totalCustomers: number;
  activeCustomers: number;
  verifiedCustomers: number;
  customersWithOrders: number;
}

export interface AdminCustomerProfile {
  id: string;
  email: string;
  phone: string | null;
  fullName: string;
  avatarUrl: string | null;
  gender: string | null;
  dateOfBirth: string | null;
  status: string;
  emailVerifiedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AdminCustomerAddress {
  id: string;
  customerId: string;
  recipientName: string;
  phone: string;
  province: string;
  district: string;
  ward: string;
  addressLine: string;
  isDefault: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface AdminCustomerOrderItemPreview {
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

export interface AdminCustomerOrderSummary {
  id: string;
  orderCode: string;
  status: {
    id: number;
    code: string;
    name: string;
  };
  paymentStatus: {
    id: number;
    code: string;
    name: string;
  };
  placedAt: string;
  grandTotal: number;
  totalItems: number;
  firstItem: AdminCustomerOrderItemPreview | null;
}

export interface AdminCustomerReturnSummary {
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

export interface AdminCustomerPurchaseSummary {
  totalOrders: number;
  completedOrders: number;
  cancelledOrders: number;
  lifetimeValue: number;
  totalReturnRequests: number;
}

export interface AdminCustomerDetail {
  customer: AdminCustomerProfile;
  addresses: AdminCustomerAddress[];
  summary: AdminCustomerPurchaseSummary;
  orders: AdminCustomerOrderSummary[];
  returnRequests: AdminCustomerReturnSummary[];
}

export interface AdminCustomerQueryParams {
  keyword?: string;
  email?: string;
  phone?: string;
  status?: string;
  page?: number;
  size?: number;
  sort?: string;
}
