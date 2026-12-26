const LETTER_SIZES = ['XXS', 'XS', 'S', 'M', 'L', 'XL', 'XXL', 'XXXL'];

/** `2XL` and `XXL` name the same size, and so do `3XL` and `XXXL`. */
function letterRank(size: string): number {
  const name = size
    .trim()
    .toUpperCase()
    .replace(/^([23])X([SL])$/, (_, count: string, end: string) =>
      'X'.repeat(Number(count)).concat(end),
    );
  return LETTER_SIZES.indexOf(name);
}

/** Letter sizes come first, then sizes that start with a number, then everything else. */
function sortKey(size: string): [group: number, rank: number] {
  const letter = letterRank(size);
  if (letter >= 0) return [0, letter];
  const number = Number.parseFloat(size.trim().replace(',', '.'));
  return Number.isNaN(number) ? [2, 0] : [1, number];
}

/**
 * Sorts sizes from small to large: XXS to XXXL, then 28, 29, 30. Unknown names keep the
 * order the API sent them in, after the known ones.
 */
export function sortSizes(sizes: readonly string[]): string[] {
  return sizes
    .map((size) => ({ size, key: sortKey(size) }))
    .sort((a, b) => a.key[0] - b.key[0] || a.key[1] - b.key[1])
    .map((entry) => entry.size);
}
