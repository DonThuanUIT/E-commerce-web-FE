import { msg } from '../../../shared/i18n/language.ts';
import type { SizeChartRow } from '../types/sizeChartType.ts';

const measurementColumns = [
  {
    label: msg('Chest circumference'),
    unit: 'cm',
    min: 'chestMin',
    max: 'chestMax',
  },
  {
    label: msg('Waist circumference'),
    unit: 'cm',
    min: 'waistMin',
    max: 'waistMax',
  },
  { label: msg('Hip circumference'), unit: 'cm', min: 'hipMin', max: 'hipMax' },
  {
    label: msg('Suggested height'),
    unit: 'cm',
    min: 'heightMin',
    max: 'heightMax',
  },
  {
    label: msg('Suggested weight'),
    unit: 'kg',
    min: 'weightMin',
    max: 'weightMax',
  },
] as const;

/** Size chart content ready to print as a table. */
export interface SizeChartTable {
  /** Measurement headings, excluding the size code. */
  columns: string[];
  /** One entry per size; `cells` follows the order of `columns`. */
  rows: { size: string; cells: string[] }[];
}

/**
 * Formats a measurement range whose limits are both optional.
 *
 * @param {number | null} min - Inclusive lower limit.
 * @param {number | null} max - Inclusive upper limit.
 * @param {string} unit - Unit appended to the range.
 * @returns {string} Range, one-sided limit, or a dash when neither is set.
 * @example
 * formatRange(80, 88, 'cm'); // '80 - 88 cm'
 * formatRange(null, 88, 'cm'); // 'Đến 88 cm'
 */
function formatRange(
  min: number | null,
  max: number | null,
  unit: string,
): string {
  if (min !== null && max !== null) return `${min} - ${max} ${unit}`;
  if (min !== null) return msg('From {0} {1}', min, unit);
  if (max !== null) return msg('Up to {0} {1}', max, unit);
  return '—';
}

/**
 * Lays out size chart rows for shoppers, leaving out measurements no size defines,
 * such as the chest of a trouser chart.
 *
 * @param {SizeChartRow[]} rows - Rows in display order; the array is not changed.
 * @returns {SizeChartTable} Headings and formatted cells.
 */
export function buildSizeChartTable(rows: SizeChartRow[]): SizeChartTable {
  const columns = measurementColumns.filter(({ min, max }) =>
    rows.some((row) => row[min] !== null || row[max] !== null),
  );
  return {
    columns: columns.map(({ label }) => label),
    rows: rows.map((row) => ({
      size: row.sizeCode,
      cells: columns.map(({ min, max, unit }) =>
        formatRange(row[min], row[max], unit),
      ),
    })),
  };
}
