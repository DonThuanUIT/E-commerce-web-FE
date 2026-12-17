import React from 'react';
import { OrderSuccessView } from '../../features/order';
import { StorefrontLayout } from '../../shared/layouts/StorefrontLayout';

/**
 * Order Placement Confirmation Page (US-15).
 */
const OrderSuccessPage: React.FC = () => {
  return (
    <StorefrontLayout>
      <OrderSuccessView />
    </StorefrontLayout>
  );
};

export default OrderSuccessPage;
