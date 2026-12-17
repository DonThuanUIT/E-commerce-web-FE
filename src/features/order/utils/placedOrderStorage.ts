import type { PlacedOrder } from '../types/orderType';

const LAST_PLACED_ORDER_KEY = 'last_placed_order';

function hasSessionStorage(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.sessionStorage !== 'undefined'
  );
}

/**
 * Temporarily persists the latest order placement confirmation across page reloads.
 */
export const placedOrderStorage = {
  save(placedOrder: PlacedOrder): void {
    if (!hasSessionStorage()) return;
    try {
      window.sessionStorage.setItem(
        LAST_PLACED_ORDER_KEY,
        JSON.stringify(placedOrder),
      );
    } catch {
      // Ignore storage quota errors gracefully
    }
  },

  read(): PlacedOrder | null {
    if (!hasSessionStorage()) return null;
    const raw = window.sessionStorage.getItem(LAST_PLACED_ORDER_KEY);
    if (!raw) return null;
    try {
      return JSON.parse(raw) as PlacedOrder;
    } catch {
      return null;
    }
  },

  clear(): void {
    if (!hasSessionStorage()) return;
    window.sessionStorage.removeItem(LAST_PLACED_ORDER_KEY);
  },
};
