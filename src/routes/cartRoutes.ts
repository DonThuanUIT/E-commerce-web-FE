import type { RouteObject } from 'react-router-dom';
import { CartPage } from '../pages/cart/page';

export const cartRoutes: RouteObject[] = [
  { path: '/cart', Component: CartPage },
];
