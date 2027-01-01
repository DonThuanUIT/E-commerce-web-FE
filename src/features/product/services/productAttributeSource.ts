import { msg } from '../../../shared/i18n/language.ts';
import { sortSizes } from '../../../shared/utils/sizeOrder.ts';
import type { ProductAttributeOption } from '../types/productAttribute';

const SIZE_ATTRIBUTE_ID = '33333333-3333-3333-3333-333333333332';

/** Shape returned for each attribute group by `GET /api/v1/products/filters`. */
export interface RemoteProductAttribute {
  id: string;
  name: string;
  values: {
    id: string;
    value: string;
  }[];
}

/**
 * Fallback lookup matching the companion backend's seed migrations.
 * Merged with live values from `GET /api/v1/products/filters` in the create form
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
    id: '33333333-3333-3333-3333-333333333331',
    name: msg('Color'),
    values: [
      { id: '44444444-4444-4444-4444-444444444441', label: msg('Black') },
      { id: '44444444-4444-4444-4444-444444444442', label: msg('White') },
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
 * deduplicating by value UUID and sorting sizes in standard order.
 */
export function mergeProductAttributeOptions(
  fallback: readonly ProductAttributeOption[],
  remote: readonly RemoteProductAttribute[],
): ProductAttributeOption[] {
  const merged = new Map<
    string,
    { id: string; name: string; values: Map<string, string> }
  >();

  for (const attr of fallback) {
    merged.set(attr.id, {
      id: attr.id,
      name: attr.name,
      values: new Map(attr.values.map((v) => [v.id, v.label])),
    });
  }

  for (const attr of remote) {
    const existing = merged.get(attr.id);
    if (existing) {
      for (const v of attr.values) {
        if (!existing.values.has(v.id)) {
          existing.values.set(v.id, v.value);
        }
      }
    } else {
      merged.set(attr.id, {
        id: attr.id,
        name: attr.name,
        values: new Map(attr.values.map((v) => [v.id, v.value])),
      });
    }
  }

  return Array.from(merged.values()).map((attr) => ({
    id: attr.id,
    name: attr.name,
    values: sortAttributeValues(
      attr.id,
      Array.from(attr.values.entries()).map(([id, label]) => ({ id, label })),
    ),
  }));
}
