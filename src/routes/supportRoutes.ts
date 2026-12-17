import type { RouteObject } from 'react-router-dom';
import AccountSupportPage from '../pages/account/support/page';
import SupportPage from '../pages/support/page';

/** Registers the public support form and the customer's own tickets (US-27). */
export const supportRoutes: RouteObject[] = [
  { path: '/support', Component: SupportPage },
  { path: '/account/support', Component: AccountSupportPage },
];
