import type { RouteObject } from 'react-router-dom';
import { AccountOrdersPage } from '../pages/account/orders/page';
import { AccountOrderDetailPage } from '../pages/account/orders/detail/page';
import { AccountOrderReturnPage } from '../pages/account/orders/return/page';

export const orderRoutes: RouteObject[] = [
  { path: '/account/orders', Component: AccountOrdersPage },
  { path: '/account/orders/:orderId', Component: AccountOrderDetailPage },
  {
    path: '/account/orders/:orderId/return',
    Component: AccountOrderReturnPage,
  },
];
