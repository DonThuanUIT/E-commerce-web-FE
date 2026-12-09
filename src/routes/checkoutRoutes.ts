import type { RouteObject } from 'react-router-dom';
import CheckoutPage from '../pages/checkout/page';
import OrderSuccessPage from '../pages/order-success/page';

/**
 * Route definitions for checkout and order confirmation flows (US-15).
 */
export const checkoutRoutes: RouteObject[] = [
  { path: '/checkout', Component: CheckoutPage },
  { path: '/order-success', Component: OrderSuccessPage },
];
