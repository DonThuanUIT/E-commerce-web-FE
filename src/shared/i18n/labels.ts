import { language, msg } from './language.ts';
const statuses = new Map([
  ['FAILED', msg('Payment failed')],
  ['SUCCESS', msg('Payment successful')],
  ['PENDING', msg('Pending')],
  ['CONFIRMED', msg('Confirmed')],
  ['PACKING', msg('Packing')],
  ['SHIPPING', msg('Out for delivery')],
  ['DELIVERED', msg('Delivered')],
  ['COMPLETED', msg('Completed')],
  ['CANCELLED', msg('Cancelled')],
  ['RETURNED', msg('Return / Refund')],
  ['UNPAID', msg('Unpaid')],
  ['PAID', msg('Paid')],
  ['REFUNDED', msg('Refunded')],
]);
export function statusLabel(
  status?: { code?: string | null; name?: string | null } | null,
) {
  return (
    statuses.get(status?.code?.toUpperCase() ?? '') ??
    (status?.name || status?.code || msg('Unknown'))
  );
}
const roles = new Map([
  ['ADMIN', msg('Administrator')],
  ['SYSTEM_ADMIN', msg('System administrator')],
  ['STAFF', msg('Staff')],
  ['WAREHOUSE_STAFF', msg('Warehouse staff')],
  ['ORDER_SUPPORT', msg('Order support')],
  ['PRODUCT_MANAGER', msg('Product manager')],
]);
export function roleLabel(code?: string | null, name?: string | null) {
  return roles.get(code ?? '') ?? (name || code || msg('Staff'));
}

const permissions = new Map([
  ['category:read', msg('View categories')],
  ['category:write', msg('Manage categories')],
  ['staff:read', msg('View staff')],
  ['staff:write', msg('Manage staff')],
  ['role:read', msg('View roles')],
  ['product:read', msg('View products')],
  ['product:write', msg('Manage products')],
  ['order:read', msg('View orders')],
  ['order:write', msg('Manage orders')],
  ['shipment:read', msg('View shipments')],
  ['shipment:write', msg('Manage shipments')],
  ['inventory:read', msg('View inventory')],
  ['inventory:write', msg('Manage inventory')],
  ['customer:read', msg('View customers')],
  ['audit:read', msg('View audit logs')],
  ['coupon:write', msg('Manage coupons')],
  ['report:read', msg('View reports')],
  ['return:read', msg('View returns')],
  ['return:write', msg('Manage returns')],
  ['return:approve', msg('Approve returns')],
  ['return:receive', msg('Receive returns')],
  ['return:refund', msg('Refund returns')],
  ['support:read', msg('View support tickets')],
  ['support:write', msg('Manage support tickets')],
  ['banner:read', msg('View banners')],
  ['banner:write', msg('Manage banners')],
  ['settings:read', msg('View settings')],
  ['settings:write', msg('Manage settings')],
]);
export function permissionLabel(code: string) {
  return permissions.get(code) ?? code;
}

const attributes = new Map([
  ['color', msg('Color')],
  ['màu sắc', msg('Color')],
  ['màu', msg('Color')],
  ['size', msg('Size')],
  ['kích cỡ', msg('Size')],
  ['kích thước', msg('Size')],
  ['black', msg('Black')],
  ['đen', msg('Black')],
  ['white', msg('White')],
  ['trắng', msg('White')],
  ['kem', msg('Cream')],
  ['be', msg('Beige')],
  ['nâu', msg('Brown')],
  ['xám', msg('Gray')],
  ['xanh navy', msg('Navy')],
  ['xanh rêu', msg('Moss green')],
  ['xanh nhạt', msg('Light blue')],
  ['xanh bạc hà', msg('Mint')],
  ['xanh cổ vịt', msg('Teal')],
  ['đỏ rượu', msg('Burgundy')],
  ['cam đất', msg('Terracotta')],
  ['hồng nâu', msg('Dusty rose')],
  ['tím nhạt', msg('Lilac')],
  ['vàng', msg('Yellow')],
  ['xanh denim', msg('Denim blue')],
  ['xanh ô liu', msg('Olive')],
]);
export function attributeLabel(value: string) {
  return attributes.get(value.toLowerCase()) ?? value;
}
// For presentation only. The selection and order payload use the original values.
export function variantLabel(summary: string) {
  return summary
    .split(/( *[|:/,] *)/)
    .map(attributeLabel)
    .join('');
}
const auditTerms = new Map([
  ['LOGIN', msg('Login')],
  ['LOGIN_FAILED', msg('Failed login')],
  ['LOGOUT', msg('Logout')],
  ['CREATE', msg('Create')],
  ['UPDATE', msg('Update')],
  ['DELETE', msg('Delete')],
  ['LOCK', msg('Lock')],
  ['UNLOCK', msg('Unlock')],
  ['ROLE_CHANGE', msg('Change role')],
  ['ORDER_CONFIRM', msg('Confirm order')],
  ['ORDER_START_PACKING', msg('Start packing')],
  ['ORDER_CANCEL', msg('Cancel order')],
  ['ORDER_REFUND', msg('Order refund')],
  ['SHIPMENT_CREATE', msg('Create shipment')],
  ['SHIPMENT_TRACKING_UPDATE', msg('Update shipment tracking')],
  ['RETURN_APPROVED', msg('Approve return')],
  ['RETURN_RECEIVED', msg('Receive return')],
  ['RETURN_COMPLETED', msg('Complete return')],
  ['RETURN_REJECTED', msg('Reject return')],
  ['REORDER_LEVEL_UPDATE', msg('Update reorder level')],
  ['PRODUCT_SIZE_CHART_UPDATE', msg('Update product size chart')],
  ['PRODUCT_UPDATE', msg('Update product')],
  ['PRODUCT_STATUS_UPDATE', msg('Update product status')],
  ['PRODUCT_DELETE', msg('Delete product')],
  ['CATEGORY_CREATE', msg('Create category')],
  ['CATEGORY_UPDATE', msg('Update category')],
  ['CATEGORY_STATUS_CHANGE', msg('Change category status')],
  ['CATEGORY_REORDER', msg('Reorder categories')],
  ['CATEGORY_DELETE', msg('Delete category')],
  ['BANNER_CREATE', msg('Create banner')],
  ['BANNER_UPDATE', msg('Update banner')],
  ['BANNER_ENABLE', msg('Enable banner')],
  ['BANNER_DISABLE', msg('Disable banner')],
  ['BANNER_DELETE', msg('Delete banner')],
  ['SYSTEM_SETTINGS_UPDATE', msg('Update system settings')],
  ['SUPPORT_ASSIGNED', msg('Assign support ticket')],
  ['SUPPORT_REPLIED', msg('Reply support ticket')],
  ['SUPPORT_STATUS_CHANGED', msg('Change support ticket status')],
  ['PROFILE_UPDATE', msg('Update profile')],
  ['PASSWORD_CHANGE', msg('Change password')],
  ['OAUTH_UNLINK', msg('Unlink provider account')],
  ['STAFF', msg('Staff')],
  ['CUSTOMER', msg('Customer')],
  ['ORDER', msg('Order')],
  ['PRODUCT', msg('Product')],
  ['AUTH', msg('Authentication')],
  ['INVENTORY', msg('Inventory')],
  ['SYSTEM_SETTINGS', msg('System settings')],
  ['SYSTEM', msg('System')],
  ['SHIPMENT', msg('Shipment')],
  ['RETURN_REQUEST', msg('Return request')],
  ['CATEGORY', msg('Category')],
  ['SUPPORT_TICKET', msg('Support ticket')],
  ['BANNER', msg('Banner')],
  ['COUPON', msg('Coupon')],
]);
export function auditLabel(value: string) {
  return auditTerms.get(value) ?? value;
}
export function paymentMethodLabel(code: string, name: string) {
  return code === 'COD'
    ? msg('Cash on delivery (COD)')
    : code === 'BANK_TRANSFER'
      ? msg('Bank transfer')
      : name;
}

// The API has one name per category. Categories missing here keep it.
const categories = new Map([
  ['nữ', msg('Women')],
  ['nam', msg('Men')],
  ['áo khoác & blazer', msg('Coats & Blazers')],
  ['sơ mi & áo kiểu', msg('Shirts & Blouses')],
  ['áo len', msg('Knitwear')],
  ['đầm', msg('Dresses')],
  ['quần nữ', msg("Women's Trousers")],
  ['áo polo nam', msg("Men's Polo Shirts")],
  ['áo thun nam', msg("Men's T-Shirts")],
  ['quần short nam', msg("Men's Shorts")],
  ['áo khoác & blazer nam', msg("Men's Coats & Blazers")],
  ['sơ mi nam', msg("Men's Shirts")],
  ['quần dài nam', msg("Men's Trousers")],
  ['áo polo basic', msg('Basic Polo Shirts')],
]);
export function categoryLabel(name: string) {
  return language === 'en'
    ? (categories.get(name.toLowerCase()) ?? name)
    : name;
}
