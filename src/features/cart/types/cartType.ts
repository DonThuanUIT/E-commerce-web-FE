export interface CartItem {
  id: string;
  quantity: number;
  lineTotal: number;
  variant: {
    variantId: string;
    productName: string;
    productSlug: string;
    imageUrl: string | null;
    attributes: { attributeName: string; value: string }[];
    availableStock: number;
    purchasable: boolean;
  };
}

export interface Cart {
  id: string | null;
  guestToken: string | null;
  items: CartItem[];
  itemCount: number;
  subtotal: number;
}
