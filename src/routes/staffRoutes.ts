import { RouteLoading } from './routeLoading';
import React from 'react';
import type { RouteObject } from 'react-router-dom';
import AdminIndexPage from '../pages/admin/index/page';
import { AdminCustomerDetailPage } from '../pages/admin/customers/detail/page';
import { AdminCustomersPage } from '../pages/admin/customers/page';
import { AdminOrdersPage } from '../pages/admin/orders/page';
import { AdminOrderDetailPage } from '../pages/admin/orders/detail/page';
import { AdminOverviewPage } from '../pages/admin/overview/page';
import { AdminReturnsPage } from '../pages/admin/returns/page';
import { StaffAdminPage } from '../pages/admin/staff/page';
import { AdminSupportPage } from '../pages/admin/support/page';
import { CouponAdminPage } from '../pages/admin/marketing/page';
import { AdminBannersPage } from '../pages/admin/banners/page';
import { SizeChartAdminPage } from '../pages/admin/size-charts/page';
import { AdminCategoriesPage } from '../pages/admin/categories/page';
import { StaffAdminLoginPage } from '../pages/admin/login/page';
import { StaffSetPasswordPage } from '../pages/auth/staff/setPassword/page';
import { AdminSettingsPage } from '../pages/admin/settings/page';

/**
 * Route definitions for Staff Management, Authentication, Password Setup, and Admin Operations.
 */
export const staffRoutes: RouteObject[] = [
  { path: '/admin', Component: AdminIndexPage },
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
  // Executive Sales Report & Overview (US-41)
  {
    path: '/admin/overview',
    element: React.createElement(AdminOverviewPage),
  },
  {
    path: '/admin/reports',
    element: React.createElement(AdminOverviewPage),
  },
  // Category tree management (US-30)
  {
    path: '/admin/categories',
    Component: AdminCategoriesPage,
  },
  {
    path: '/admin/size-charts',
    element: React.createElement(SizeChartAdminPage),
  },
  {
    path: '/admin/inventory',
    HydrateFallback: RouteLoading,
    lazy: {
      Component: async () =>
        (await import('../pages/admin/inventory/page')).InventoryPage,
    },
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
    element: React.createElement(AdminReturnsPage),
  },
  {
    path: '/admin/support',
    element: React.createElement(AdminSupportPage),
  },
  {
    path: '/admin/customers',
    element: React.createElement(AdminCustomersPage),
  },
  {
    path: '/admin/customers/:customerId',
    element: React.createElement(AdminCustomerDetailPage),
  },
  {
    path: '/admin/marketing',
    Component: CouponAdminPage,
  },
  {
    path: '/admin/banners',
    Component: AdminBannersPage,
  },
  {
    path: '/admin/settings',
    element: React.createElement(AdminSettingsPage),
  },
];
