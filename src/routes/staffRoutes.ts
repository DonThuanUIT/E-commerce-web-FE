import type { RouteObject } from 'react-router-dom';
import { lazyPage } from './lazyPage';

/**
 * Route definitions for Staff Management, Authentication, Password Setup, and Admin Operations.
 */
export const staffRoutes: RouteObject[] = [
  {
    path: '/admin',
    ...lazyPage(
      async () => (await import('../pages/admin/index/page')).default,
    ),
  },
  {
    path: '/admin/login',
    ...lazyPage(
      async () =>
        (await import('../pages/admin/login/page')).StaffAdminLoginPage,
    ),
  },
  {
    path: '/admin/staff',
    ...lazyPage(
      async () => (await import('../pages/admin/staff/page')).StaffAdminPage,
    ),
  },
  {
    path: '/set-password',
    ...lazyPage(
      async () =>
        (await import('../pages/auth/staff/setPassword/page'))
          .StaffSetPasswordPage,
    ),
  },
  // Executive Sales Report & Overview (US-41)
  {
    path: '/admin/overview',
    ...lazyPage(
      async () =>
        (await import('../pages/admin/overview/page')).AdminOverviewPage,
    ),
  },
  {
    path: '/admin/reports',
    ...lazyPage(
      async () =>
        (await import('../pages/admin/overview/page')).AdminOverviewPage,
    ),
  },
  // Category tree management (US-30)
  {
    path: '/admin/categories',
    ...lazyPage(
      async () =>
        (await import('../pages/admin/categories/page')).AdminCategoriesPage,
    ),
  },
  {
    path: '/admin/size-charts',
    ...lazyPage(
      async () =>
        (await import('../pages/admin/size-charts/page')).SizeChartAdminPage,
    ),
  },
  {
    path: '/admin/inventory',
    ...lazyPage(
      async () => (await import('../pages/admin/inventory/page')).InventoryPage,
    ),
  },
  {
    path: '/admin/orders',
    ...lazyPage(
      async () => (await import('../pages/admin/orders/page')).AdminOrdersPage,
    ),
  },
  {
    path: '/admin/orders/:orderId',
    ...lazyPage(
      async () =>
        (await import('../pages/admin/orders/detail/page'))
          .AdminOrderDetailPage,
    ),
  },
  {
    path: '/admin/returns',
    ...lazyPage(
      async () =>
        (await import('../pages/admin/returns/page')).AdminReturnsPage,
    ),
  },
  {
    path: '/admin/support',
    ...lazyPage(
      async () =>
        (await import('../pages/admin/support/page')).AdminSupportPage,
    ),
  },
  {
    path: '/admin/customers',
    ...lazyPage(
      async () =>
        (await import('../pages/admin/customers/page')).AdminCustomersPage,
    ),
  },
  {
    path: '/admin/customers/:customerId',
    ...lazyPage(
      async () =>
        (await import('../pages/admin/customers/detail/page'))
          .AdminCustomerDetailPage,
    ),
  },
  {
    path: '/admin/marketing',
    ...lazyPage(
      async () =>
        (await import('../pages/admin/marketing/page')).CouponAdminPage,
    ),
  },
  {
    path: '/admin/banners',
    ...lazyPage(
      async () =>
        (await import('../pages/admin/banners/page')).AdminBannersPage,
    ),
  },
  {
    path: '/admin/settings',
    ...lazyPage(
      async () =>
        (await import('../pages/admin/settings/page')).AdminSettingsPage,
    ),
  },
];
