import React from 'react';
import { ShoppingCartView } from '../../features/cart';
import { StorefrontLayout } from '../../shared/layouts/StorefrontLayout';

/**
 * Shopping Cart page accessible to both guests and signed-in customers (US-12, US-13).
 */
const CartPage: React.FC = () => {
  return (
    <StorefrontLayout>
      <ShoppingCartView />
    </StorefrontLayout>
  );
};

export default CartPage;
