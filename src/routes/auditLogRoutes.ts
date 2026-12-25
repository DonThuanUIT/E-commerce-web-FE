import type { RouteObject } from 'react-router-dom';
import { lazyPage } from './lazyPage';

/**
 * Route definitions for Administrative Audit Logs query portal.
 */
export const auditLogRoutes: RouteObject[] = [
  {
    path: '/admin/audit-logs',
    ...lazyPage(
      async () =>
        (await import('../pages/admin/audit-logs/page')).AuditLogAdminPage,
    ),
  },
];
