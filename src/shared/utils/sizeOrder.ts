const LETTER_SIZES = ['XXS', 'XS', 'S', 'M', 'L', 'XL', 'XXL', 'XXXL'];

/** Rank of a size name; names that are neither letters nor numbers go last. */
function sizeRank(size: string): number {
  const name = size
    .trim()
    .toUpperCase()
    .replace(/^([2-3])X(?=[SL]$)/, (_, count) => 'X'.repeat(Number(count)));
  const letter = LETTER_SIZES.indexOf(name);
  if (letter >= 0) return letter;
  const number = Number(name);
  return name && Number.isFinite(number)
    ? LETTER_SIZES.length + number
    : Number.MAX_SAFE_INTEGER;
}

/**
 * Sorts size names from small to large for display, because the backend
 * returns them in no fixed order. Unknown names keep their order at the end.
 *
 * @param {readonly T[]} items - Sizes, or objects that carry one.
 * @param {(item: T) => string} nameOf - Reads the size name of an item.
 * @returns {T[]} New sorted array.
 */
export function sortBySize<T>(
  items: readonly T[],
  nameOf: (item: T) => string,
): T[] {
  return [...items].sort((a, b) => sizeRank(nameOf(a)) - sizeRank(nameOf(b)));
}
