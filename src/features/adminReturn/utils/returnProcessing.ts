import { msg } from '../../../shared/i18n/language.ts';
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
    return msg('Enter a positive whole refund amount.');
  }
  if (Number(trimmed) > requestedAmount) {
    return msg('Refund cannot exceed requested amount.');
  }
  return null;
}

const ERROR_MESSAGES: Record<string, string> = {
  INSUFFICIENT_STOCK: msg('Insufficient replacement stock.'),
  INVENTORY_NOT_FOUND: msg('Missing inventory record.'),
  FORBIDDEN: msg('You cannot manage returns.'),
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
    : msg('Could not update return.');
}
