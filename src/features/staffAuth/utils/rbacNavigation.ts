/**
 * Resolves the default landing URL for a staff member based on their granted RBAC permissions.
 * Prioritizes active operational modules that the user has permission to read.
 */
export function getDefaultAdminRoute(permissions: string[] = []): string {
  if (permissions.includes('staff:read')) {
    return '/admin/staff';
  }
  if (permissions.includes('product:read')) {
    return '/admin/products';
  }
  if (
    permissions.includes('inventory:read') ||
    permissions.includes('inventory:write')
  ) {
    return '/admin/inventory';
  }
  if (
    permissions.includes('order:read') ||
    permissions.includes('shipment:read')
  ) {
    return '/admin/orders';
  }
  if (permissions.includes('customer:read')) {
    return '/admin/customers';
  }
  if (permissions.includes('audit:read')) {
    return '/admin/audit-logs';
  }
  if (permissions.includes('coupon:write')) {
    return '/admin/marketing';
  }
  if (
    permissions.includes('banner:read') ||
    permissions.includes('banner:write')
  ) {
    return '/admin/banners';
  }
  if (
    permissions.includes('category:read') ||
    permissions.includes('category:write')
  ) {
    return '/admin/categories';
  }
  if (permissions.includes('report:read')) {
    return '/admin/overview';
  }
  return '/admin/overview';
}
