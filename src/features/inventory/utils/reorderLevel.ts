import { ApiRequestError } from '../../../shared/api/apiRequestError.ts';

/** Upper bound accepted by `UpdateReorderLevelCommand`. */
export const MAX_REORDER_LEVEL = 100_000;

export type StockStatus = 'OUT' | 'LOW' | 'OK';

/**
 * Classifies on-hand stock against the reorder level, as the backend does.
 *
 * @param {number} onHand - Units physically in stock.
 * @param {number} reorderLevel - Restock threshold.
 * @returns {StockStatus} OUT when nothing is on hand, LOW when below the
 * threshold, otherwise OK.
 */
export function getStockStatus(
  onHand: number,
  reorderLevel: number,
): StockStatus {
  if (onHand <= 0) return 'OUT';
  if (onHand < reorderLevel) return 'LOW';
  return 'OK';
}

/**
 * Parses a typed reorder level.
 *
 * @param {string} raw - Value from the number input.
 * @returns {{ value: number } | { error: string }} The level, or a Vietnamese message.
 */
export function parseReorderLevel(
  raw: string,
): { value: number } | { error: string } {
  const text = raw.trim();
  if (!text) return { error: 'Nhập ngưỡng tồn kho tối thiểu.' };
  if (!/^\d+$/.test(text)) {
    return { error: 'Ngưỡng phải là số nguyên không âm.' };
  }
  const value = Number(text);
  if (value > MAX_REORDER_LEVEL) {
    return {
      error: `Ngưỡng tối đa là ${MAX_REORDER_LEVEL.toLocaleString('vi-VN')}.`,
    };
  }
  return { value };
}

/**
 * Turns a failed save into a message for staff.
 *
 * @param {unknown} error - Failure from the reorder level service.
 * @returns {string} Message to display.
 */
export function getReorderLevelErrorMessage(error: unknown): string {
  if (error instanceof ApiRequestError) {
    if (error.code === 'INVENTORY_NOT_FOUND' || error.status === 404) {
      return 'Biến thể này chưa có bản ghi tồn kho. Hãy tải lại danh sách.';
    }
    if (error.status === 403) {
      return 'Bạn không có quyền chỉnh ngưỡng tồn kho.';
    }
    if (error.status === 400) {
      return `Ngưỡng phải là số nguyên từ 0 đến ${MAX_REORDER_LEVEL.toLocaleString('vi-VN')}.`;
    }
  }
  return 'Không lưu được ngưỡng tồn kho. Vui lòng thử lại.';
}
