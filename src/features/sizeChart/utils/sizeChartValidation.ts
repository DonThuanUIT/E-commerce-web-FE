import type { SizeChartPayload, SizeChartRow } from '../types/sizeChartType';

export interface SizeChartValidationResult {
  nameError?: string;
  rowsError?: string;
  rowErrors: Record<number, string>;
}

const METRICS: Array<{
  minKey: keyof Omit<SizeChartRow, 'id' | 'sizeCode'>;
  maxKey: keyof Omit<SizeChartRow, 'id' | 'sizeCode'>;
  label: string;
}> = [
  { minKey: 'heightMin', maxKey: 'heightMax', label: 'Chiều cao' },
  { minKey: 'weightMin', maxKey: 'weightMax', label: 'Cân nặng' },
  { minKey: 'chestMin', maxKey: 'chestMax', label: 'Vòng ngực' },
  { minKey: 'waistMin', maxKey: 'waistMax', label: 'Vòng eo' },
  { minKey: 'hipMin', maxKey: 'hipMax', label: 'Vòng hông' },
];

/**
 * Validates size chart payload matching CNWeb_BE `CreateSizeChartCommand` and `SizeChartServiceImpl`.
 */
export function validateSizeChartPayload(
  payload: SizeChartPayload,
): SizeChartValidationResult {
  const result: SizeChartValidationResult = { rowErrors: {} };

  if (!payload.name.trim()) {
    result.nameError = 'Vui lòng nhập tên bảng size';
  }

  if (!payload.rows || payload.rows.length === 0) {
    result.rowsError = 'Cần ít nhất một dòng size';
    return result;
  }

  const seenCodes = new Set<string>();

  payload.rows.forEach((row, index) => {
    const code = row.sizeCode.trim().toUpperCase();
    if (!code) {
      result.rowErrors[index] = 'Vui lòng nhập size';
      return;
    }

    if (seenCodes.has(code)) {
      result.rowErrors[index] = `Size "${row.sizeCode.trim()}" bị trùng`;
      return;
    }
    seenCodes.add(code);

    for (const metric of METRICS) {
      const minVal = row[metric.minKey];
      const maxVal = row[metric.maxKey];

      if ((minVal !== null && minVal < 0) || (maxVal !== null && maxVal < 0)) {
        result.rowErrors[index] = `${metric.label} không được âm`;
        return;
      }

      if (minVal !== null && maxVal !== null && minVal > maxVal) {
        result.rowErrors[index] =
          `${metric.label}: số nhỏ nhất (${minVal}) không được lớn hơn số lớn nhất (${maxVal})`;
        return;
      }
    }
  });

  return result;
}

export function hasSizeChartErrors(res: SizeChartValidationResult): boolean {
  return Boolean(
    res.nameError || res.rowsError || Object.keys(res.rowErrors).length > 0,
  );
}
