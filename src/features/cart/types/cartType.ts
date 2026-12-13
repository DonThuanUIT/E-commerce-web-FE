import type { ProductAttributeDetail } from '../../product/types/product';

export interface CartVariantSummary {
  variantId: string;
  sku: string;
  productId: string;
  productName: string;
  productSlug: string;
  imageUrl: string | null;
  price: number;
  compareAtPrice: number | null;
  attributes: ProductAttributeDetail[];
  availableStock: number;
  purchasable: boolean;
}

export interface CartItem {
  id: string;
  quantity: number;
  lineTotal: number;
  variant: CartVariantSummary;
}

export interface Cart {
  id: string | null;
  guestToken: string | null;
  items: CartItem[];
  itemCount: number;
  subtotal: number;
}

export interface AddCartItemPayload {
  variantId: string;
  quantity: number;
}

export interface UpdateCartItemPayload {
  quantity: number;
}

export const EMPTY_CART: Cart = {
  id: null,
  guestToken: null,
  items: [],
  itemCount: 0,
  subtotal: 0,
};
