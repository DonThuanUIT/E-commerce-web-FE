import React from 'react';
import type { RouteObject } from 'react-router-dom';
import { AdminOrdersPage } from '../pages/admin/orders/page';
import { AdminOrderDetailPage } from '../pages/admin/orders/detail/page';
import { StaffAdminPage } from '../pages/admin/staff/page';
import { SizeChartAdminPage } from '../pages/admin/size-charts/page';
import { StaffAdminLoginPage } from '../pages/admin/login/page';
import { StaffSetPasswordPage } from '../pages/auth/staff/setPassword/page';
import { PlaceholderAdminPage } from '../pages/admin/placeholderPage';

/**
 * Route definitions for Staff Management, Authentication, Password Setup, and Admin Operations Placeholders.
 */
export const staffRoutes: RouteObject[] = [
  {
    path: '/admin/login',
    element: React.createElement(StaffAdminLoginPage),
  },
  {
    path: '/admin/staff',
    element: React.createElement(StaffAdminPage),
  },
  {
    path: '/set-password',
    element: React.createElement(StaffSetPasswordPage),
  },
  // Upcoming placeholder routes for full Aside navigation
  {
    path: '/admin/overview',
    element: React.createElement(PlaceholderAdminPage),
  },
  {
    path: '/admin/products',
    element: React.createElement(PlaceholderAdminPage),
  },
  {
    path: '/admin/size-charts',
    element: React.createElement(SizeChartAdminPage),
  },
  {
    path: '/admin/inventory',
    element: React.createElement(PlaceholderAdminPage),
  },
  {
    path: '/admin/orders',
    element: React.createElement(AdminOrdersPage),
  },
  {
    path: '/admin/orders/:orderId',
    element: React.createElement(AdminOrderDetailPage),
  },
  {
    path: '/admin/returns',
    element: React.createElement(PlaceholderAdminPage),
  },
  {
    path: '/admin/customers',
    element: React.createElement(PlaceholderAdminPage),
  },
  {
    path: '/admin/marketing',
    element: React.createElement(PlaceholderAdminPage),
  },
  {
    path: '/admin/settings',
    element: React.createElement(PlaceholderAdminPage),
  },
];
