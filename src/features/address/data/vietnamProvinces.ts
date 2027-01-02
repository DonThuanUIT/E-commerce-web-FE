import type { ProvinceOption } from '../types/addressType';
import rawProvinces from './vietnamProvinces.json' with { type: 'json' };

/**
 * Complete Vietnam administrative divisions dataset (63 Provinces/Cities ->
 * Districts -> Wards) for offline-safe dependent dropdowns in the Address Book.
 */
export const VIETNAM_PROVINCES: ProvinceOption[] =
  rawProvinces as ProvinceOption[];

/**
 * Normalizes legacy province abbreviations (e.g. "TP. Hồ Chí Minh" -> "Thành phố Hồ Chí Minh")
 * so existing saved addresses still match their province entry when edited.
 */
export function normalizeDivisionName(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/^tp\.?\s+/i, 'thành phố ')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd');
}

/** Finds a province by exact or normalized name (handles legacy "TP." prefix). */
export function findProvinceByName(name: string): ProvinceOption | undefined {
  const exact = VIETNAM_PROVINCES.find((p) => p.name === name);
  if (exact) return exact;
  const target = normalizeDivisionName(name);
  if (!target) return undefined;
  return VIETNAM_PROVINCES.find(
    (p) => normalizeDivisionName(p.name) === target,
  );
}
