import { msg, uiLocale } from '../../../shared/i18n/language.ts';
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
  if (!text) return { error: msg('Enter minimum stock') };
  if (!/^\d+$/.test(text)) {
    return { error: msg('Enter a nonnegative integer.') };
  }
  const value = Number(text);
  if (value > MAX_REORDER_LEVEL) {
    return {
      error: msg(
        'Maximum threshold is {0}.',
        MAX_REORDER_LEVEL.toLocaleString(uiLocale),
      ),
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
      return msg('No inventory record for this variant.');
    }
    if (error.status === 403) {
      return msg('You cannot change this threshold.');
    }
    if (error.status === 400) {
      return msg(
        'Enter an integer from 0 to {0}.',
        MAX_REORDER_LEVEL.toLocaleString(uiLocale),
      );
    }
  }
  return msg('Could not save threshold.');
}
