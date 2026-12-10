import type { RouteObject } from 'react-router-dom';
import CreateReturnPage from '../pages/account/returns/create/page';
import AccountReturnsPage from '../pages/account/returns/page';

/**
 * Registers customer return, refund, and exchange routes.
 */
export const returnRoutes: RouteObject[] = [
  { path: '/account/returns', Component: AccountReturnsPage },
  { path: '/account/returns/new', Component: CreateReturnPage },
  { path: '/account/orders/:orderId/return', Component: CreateReturnPage },
];
