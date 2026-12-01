export interface CouponCommand {
  code: string;
  discountType: 'PERCENTAGE' | 'FIXED_AMOUNT';
  value: number;
  maxDiscount: number | null;
  minOrderValue: number;
  usageLimit: number | null;
  perCustomerLimit: number | null;
  startsAt: string;
  endsAt: string;
  scopeType: 'ALL' | 'CATEGORY' | 'PRODUCT';
  scopeIds: string[];
}

export interface Coupon extends CouponCommand {
  id: string;
  usedCount: number;
  active: boolean;
}
