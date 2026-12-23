import { msg } from './language.ts';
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
  ['LOGOUT', msg('Logout')],
  ['CREATE', msg('Create')],
  ['UPDATE', msg('Update')],
  ['DELETE', msg('Delete')],
  ['LOCK', msg('Lock')],
  ['UNLOCK', msg('Unlock')],
  ['ROLE_CHANGE', msg('Change role')],
  ['STAFF', msg('Staff')],
  ['CUSTOMER', msg('Customer')],
  ['ORDER', msg('Order')],
  ['PRODUCT', msg('Product')],
  ['AUTH', msg('Authentication')],
  ['INVENTORY', msg('Inventory')],
  ['SYSTEM_SETTINGS', msg('System settings')],
  ['SYSTEM', msg('System')],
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
