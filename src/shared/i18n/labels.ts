import { msg } from './language.ts';
const statuses = new Map([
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
