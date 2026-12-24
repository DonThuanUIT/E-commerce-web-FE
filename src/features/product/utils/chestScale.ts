import { findProductSize } from '../../measurements/utils/sizeRecommendation.ts';
import type { SizeChartRow } from '../../sizeChart/types/sizeChartType.ts';

/** Chest range of one size sold for the product, in centimeters. */
export interface ChestRange {
  size: string;
  min: number;
  max: number;
}

/** Everything needed to draw the chest ranges of a product on one tape. */
export interface ChestScale {
  /** Whole centimeter at the left end of the tape. */
  min: number;
  /** Whole centimeter at the right end of the tape. */
  max: number;
  /** One range per sold size, in the order the sizes are offered. */
  ranges: ChestRange[];
  /**
   * True when the ranges follow each other with equal widths, so equally wide
   * size buttons line up with them.
   */
  even: boolean;
}

/**
 * Collects the chest ranges of the sizes a product is sold in.
 *
 * @param {SizeChartRow[]} rows - Rows of the product's size chart.
 * @param {string[]} sizes - Size options in the order they are offered.
 * @returns {ChestScale | null} Scale, or null when a sold size has no complete
 * chest range, because a partial tape would mislead.
 */
export function buildChestScale(
  rows: SizeChartRow[],
  sizes: string[],
): ChestScale | null {
  const ranges: ChestRange[] = [];
  for (const size of sizes) {
    const row = rows.find(({ sizeCode }) => findProductSize([size], sizeCode));
    if (!row || row.chestMin === null || row.chestMax === null) return null;
    if (row.chestMax <= row.chestMin) return null;
    ranges.push({ size, min: row.chestMin, max: row.chestMax });
  }
  if (ranges.length === 0) return null;

  const width = ranges[0].max - ranges[0].min;
  return {
    min: Math.floor(Math.min(...ranges.map(({ min }) => min))),
    max: Math.ceil(Math.max(...ranges.map(({ max }) => max))),
    ranges,
    even:
      Number.isInteger(ranges[0].min) &&
      Number.isInteger(width) &&
      ranges.every(
        ({ min, max }, index) =>
          max - min === width && (index === 0 || min === ranges[index - 1].max),
      ),
  };
}
