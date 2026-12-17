import type { ReturnItemCondition } from '../../returns/types/returnType';

const RESTOCKABLE_CONDITIONS: ReadonlyArray<string> = ['INTACT', 'OPENED'];

/** Damaged and defective goods never go back into sellable stock. */
export function isRestockable(condition: ReturnItemCondition): boolean {
  return RESTOCKABLE_CONDITIONS.includes(condition);
}

/** Short human-readable code of a return, also accepted by the list search. */
export function formatReturnCode(returnId: string): string {
  return returnId.slice(0, 8).toUpperCase();
}

/**
 * Validates the final refund amount typed by staff.
 *
 * @returns An error message, or null when the amount is a whole number of VND
 * between 1 and the requested amount.
 */
export function validateRefundAmount(
  value: string,
  requestedAmount: number,
): string | null {
  const trimmed = value.trim();
  if (!/^\d+$/.test(trimmed) || Number(trimmed) <= 0) {
    return 'Nhập số tiền hoàn là số nguyên lớn hơn 0.';
  }
  if (Number(trimmed) > requestedAmount) {
    return 'Số tiền hoàn không được vượt quá số tiền khách yêu cầu.';
  }
  return null;
}

const ERROR_MESSAGES: Record<string, string> = {
  INSUFFICIENT_STOCK:
    'Sản phẩm đổi không còn đủ tồn kho khả dụng. Hãy nhập thêm hàng trước khi hoàn tất.',
  INVENTORY_NOT_FOUND:
    'Sản phẩm chưa có bản ghi tồn kho nên không thể nhập hoặc xuất kho.',
  FORBIDDEN: 'Bạn không có quyền xử lý yêu cầu đổi trả.',
};

/** Vietnamese message for a failed return action. */
export function getReturnActionError(error: unknown): string {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String(error.code)
      : '';
  if (ERROR_MESSAGES[code]) return ERROR_MESSAGES[code];
  return error instanceof Error
    ? error.message
    : 'Không thể cập nhật yêu cầu đổi trả.';
}
