import { msg } from '../../../shared/i18n/language.ts';
import { sortSizes } from '../../../shared/utils/sizeOrder.ts';
import type { ProductAttributeOption } from '../types/productAttribute';

export const SIZE_ATTRIBUTE_ID = '33333333-3333-3333-3333-333333333332';
export const COLOR_ATTRIBUTE_ID = '33333333-3333-3333-3333-333333333331';

/** Shape returned for each attribute group by backend attribute endpoints. */
export interface RemoteProductAttribute {
  id: string;
  name: string;
  values: {
    id: string;
    value: string;
    colorHex?: string | null;
  }[];
}

/**
 * Fallback lookup matching the companion backend's seed migrations.
 * Merged with live values from `GET /api/v1/admin/products/attributes`
 * so every size and color in the database is selectable while an empty database
 * still has working defaults.
 */
export const productAttributeOptions: ProductAttributeOption[] = [
  {
    id: SIZE_ATTRIBUTE_ID,
    name: msg('Size'),
    values: [
      { id: '44444444-4444-4444-4444-444444444443', label: 'M' },
      { id: '44444444-4444-4444-4444-444444444444', label: 'L' },
      { id: '44444444-4444-4444-4444-444444444445', label: 'XL' },
    ],
  },
  {
    id: COLOR_ATTRIBUTE_ID,
    name: msg('Color'),
    values: [
      {
        id: '44444444-4444-4444-4444-444444444441',
        label: msg('Black'),
        colorHex: '#1A1A1A',
      },
      {
        id: '44444444-4444-4444-4444-444444444442',
        label: msg('White'),
        colorHex: '#FFFFFF',
      },
    ],
  },
];

function sortAttributeValues(
  attributeId: string,
  values: ProductAttributeOption['values'],
): ProductAttributeOption['values'] {
  if (attributeId === SIZE_ATTRIBUTE_ID) {
    const order = sortSizes(values.map((item) => item.label));
    return [...values].sort(
      (a, b) => order.indexOf(a.label) - order.indexOf(b.label),
    );
  }
  return [...values].sort((a, b) => a.label.localeCompare(b.label, 'vi'));
}

/**
 * Merges fallback seed attributes with live attribute values returned by the backend,
 * deduplicating by value UUID, preserving swatch hex codes, and sorting sizes cleanly.
 */
export function mergeProductAttributeOptions(
  fallback: readonly ProductAttributeOption[],
  remote: readonly RemoteProductAttribute[],
): ProductAttributeOption[] {
  const merged = new Map<
    string,
    {
      id: string;
      name: string;
      values: Map<string, { label: string; colorHex?: string | null }>;
    }
  >();

  for (const attr of fallback) {
    merged.set(attr.id, {
      id: attr.id,
      name: attr.name,
      values: new Map(
        attr.values.map((v) => [
          v.id,
          { label: v.label, colorHex: v.colorHex ?? null },
        ]),
      ),
    });
  }

  for (const attr of remote) {
    const existing = merged.get(attr.id);
    if (existing) {
      for (const v of attr.values) {
        const current = existing.values.get(v.id);
        if (!current) {
          existing.values.set(v.id, {
            label: v.value,
            colorHex: v.colorHex ?? null,
          });
        } else if (!current.colorHex && v.colorHex) {
          existing.values.set(v.id, {
            label: current.label,
            colorHex: v.colorHex,
          });
        }
      }
    } else {
      merged.set(attr.id, {
        id: attr.id,
        name: attr.name,
        values: new Map(
          attr.values.map((v) => [
            v.id,
            { label: v.value, colorHex: v.colorHex ?? null },
          ]),
        ),
      });
    }
  }

  return Array.from(merged.values()).map((attr) => ({
    id: attr.id,
    name: attr.name,
    values: sortAttributeValues(
      attr.id,
      Array.from(attr.values.entries()).map(([id, entry]) => ({
        id,
        label: entry.label,
        colorHex: entry.colorHex,
      })),
    ),
  }));
}
