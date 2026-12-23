import { msg } from '../../../shared/i18n/language.ts';
import type { ProductAttributeOption } from '../types/productAttribute';

/**
 * Temporary, team-approved lookup matching the companion backend's seed migration
 * V20261015110000__create_products_and_inventory_tables.sql, plus size XL from
 * V20261027100000__add_product_filter_indexes_and_seed.sql. These identifiers
 * require that seed data in the target database; they are not an API contract.
 * Keep IDs here and replace this source when the backend exposes attribute lookup.
 */
export const productAttributeOptions: ProductAttributeOption[] = [
  {
    id: '33333333-3333-3333-3333-333333333332',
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
