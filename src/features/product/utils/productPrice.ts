/** Whole-VND formatter using Vietnamese thousands separators without decimals. */
const vndFormatter = new Intl.NumberFormat('vi-VN', {
  maximumFractionDigits: 0,
});

/**
 * Parses safe whole VND with strict Vietnamese thousands grouping.
 * @param {string} value - Exact digits or grouped draft, such as 1.299.000.
 * @param {boolean} [signed=false] - Allows negative comparison prices when true.
 * @returns {number | null} Safe integer, or null for invalid/unsafe input.
 */
export function parseProductPrice(
  value: string,
  signed = false,
): number | null {
  const pattern = signed
    ? /^-?(?:\d+|\d{1,3}(?:\.\d{3})+)$/
    : /^(?:\d+|\d{1,3}(?:\.\d{3})+)$/;
  if (!pattern.test(value)) return null;
  const amount = Number(value.replaceAll('.', ''));
  return Number.isSafeInteger(amount) ? amount : null;
}

/**
 * Groups valid whole VND on blur, retaining invalid drafts for correction.
 * @param {string} value - Current price text.
 * @param {boolean} [signed=false] - Allows negative comparison amounts.
 * @returns {string} Grouped amount or the original invalid input.
 */
export function formatProductPrice(value: string, signed = false): string {
  const amount = parseProductPrice(value, signed);
  return amount === null ? value : vndFormatter.format(amount);
}
