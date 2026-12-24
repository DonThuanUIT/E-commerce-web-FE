import React from 'react';
import { CheckoutView } from '../../features/order';
import { StorefrontLayout } from '../../shared/layouts/StorefrontLayout';

/**
 * Checkout & Delivery Entry Page (US-15).
 */
const CheckoutPage: React.FC = () => {
  return (
    <StorefrontLayout variant="checkout">
      <CheckoutView />
    </StorefrontLayout>
  );
};

export default CheckoutPage;
