import type { RouteObject } from 'react-router-dom';
import CartPage from '../pages/cart/page';

/**
 * Route definitions for shopping cart management.
 */
export const cartRoutes: RouteObject[] = [
  { path: '/cart', Component: CartPage },
];
