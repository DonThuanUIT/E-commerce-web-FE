import { msg } from '../../../shared/i18n/language.ts';
import type { ProductAttributeOption } from '../types/productAttribute';
import type { AttributeValueRef, VariantInput } from '../types/productAdmin';
import type {
  ProductFormErrors,
  ProductVariantDraft,
} from '../types/productForm';
import { parseProductPrice } from './productPrice.ts';

/** Shared feedback for rechecking client duplicates without clearing server errors. */
export const duplicateProductSkuMessage = msg(
  'SKU must be unique within this product.',
);

/**
 * Allocates an independently editable variant with no invented SKU or attributes.
 * @param {string} [price=''] - Initial whole-VND draft, copied only at creation.
 * @param {AttributeValueRef[]} [attributes=[]] - Confirmed lookup references.
 * @returns {ProductVariantDraft} New stable local identity and blank optional inputs.
 */
export function createProductVariantDraft(
  price = '',
  attributes: AttributeValueRef[] = [],
): ProductVariantDraft {
  return {
    id: crypto.randomUUID(),
    sku: '',
    price,
    compareAtPrice: '',
    imageUrl: '',
    attributes,
  };
}

/**
 * Adds missing Cartesian combinations without replacing edited rows or prices.
 * A single untouched, attribute-free starter row is replaced by the combinations.
 * @param {ProductVariantDraft[]} rows - Current variants; never mutated.
 * @param {ProductAttributeOption[]} options - Available size/color groups.
 * @param {Record<string, string[]>} selected - Selected value IDs by attribute ID.
 * @param {string} price - Price copied to new rows only.
 * @returns {ProductVariantDraft[]} Existing rows followed by missing combinations;
 * unchanged when a group has no valid selection or no groups are available.
 */
export function generateProductVariants(
  rows: ProductVariantDraft[],
  options: ProductAttributeOption[],
  selected: Record<string, string[]>,
  price: string,
): ProductVariantDraft[] {
  const groups = options.map((attribute) =>
    attribute.values
      .filter((value) => selected[attribute.id]?.includes(value.id))
      .map((value) => ({
        attributeId: attribute.id,
        attributeValueId: value.id,
      })),
  );
  if (!groups.length || groups.some((group) => !group.length)) return rows;
  const combinations = groups.reduce<AttributeValueRef[][]>(
    (result, group) =>
      result.flatMap((combination) =>
        group.map((value) => [...combination, value]),
      ),
    [[]],
  );
  const starter = rows[0];
  const retained =
    rows.length === 1 &&
    starter &&
    !starter.sku &&
    !starter.price &&
    !starter.compareAtPrice &&
    !starter.imageUrl &&
    !starter.attributes.length
      ? []
      : rows;
  const missing = combinations.filter(
    (combination) =>
      !retained.some(
        (row) =>
          row.attributes.length === combination.length &&
          combination.every((reference) =>
            row.attributes.some(
              (existing) =>
                existing.attributeId === reference.attributeId &&
                existing.attributeValueId === reference.attributeValueId,
            ),
          ),
      ),
  );
  return [
    ...retained,
    ...missing.map((attributes) =>
      createProductVariantDraft(price, attributes),
    ),
  ];
}

/**
 * Checks SKU uniqueness, money precision and lookup ownership without trimming.
 * @param {ProductVariantDraft[]} rows - Current variant drafts in payload order.
 * @param {ProductAttributeOption[]} options - Authoritative selectable references.
 * @returns {ProductFormErrors} Exact indexed field paths, or a variants section error.
 */
export function validateProductVariants(
  rows: ProductVariantDraft[],
  options: ProductAttributeOption[],
): ProductFormErrors {
  const errors: ProductFormErrors = {};
  if (!rows.length) errors.variants = msg('Add at least one variant.');
  const skuCounts = new Map<string, number>();
  for (const row of rows)
    skuCounts.set(row.sku, (skuCounts.get(row.sku) ?? 0) + 1);
  rows.forEach((row, index) => {
    const path = `variants[${index}]`;
    if (!row.sku.trim()) errors[`${path}.sku`] = msg('SKU is required.');
    else if (row.sku.length > 100)
      errors[`${path}.sku`] = msg('SKU must be at most 100 characters.');
    else if ((skuCounts.get(row.sku) ?? 0) > 1)
      errors[`${path}.sku`] = duplicateProductSkuMessage;
    if (parseProductPrice(row.price) === null)
      errors[`${path}.price`] = msg(
        'Enter whole VND from 0 to 9.007.199.254.740.991.',
      );
    if (
      row.compareAtPrice !== '' &&
      parseProductPrice(row.compareAtPrice, true) === null
    )
      errors[`${path}.compareAtPrice`] = msg(
        'Enter a safe signed whole-VND amount or leave empty.',
      );
    const seen = new Set<string>();
    row.attributes.forEach((reference, attributeIndex) => {
      const attribute = options.find(
        (option) => option.id === reference.attributeId,
      );
      if (seen.has(reference.attributeId))
        errors[`${path}.attributes[${attributeIndex}].attributeId`] = msg(
          'An attribute can appear only once per variant.',
        );
      else if (
        !attribute?.values.some(
          (value) => value.id === reference.attributeValueId,
        )
      )
        errors[`${path}.attributes[${attributeIndex}].attributeValueId`] = msg(
          'Select a value belonging to this attribute.',
        );
      seen.add(reference.attributeId);
    });
  });
  return errors;
}

/**
 * Serializes a validated row while preserving exact strings and optional zero.
 * @param {ProductVariantDraft} row - Valid SKU and safe monetary drafts.
 * @returns {VariantInput} Payload excluding local IDs and blank optional inputs.
 * @throws {Error} Required or optional monetary input is invalid or unsafe.
 */
export function buildProductVariantInput(
  row: ProductVariantDraft,
): VariantInput {
  const price = parseProductPrice(row.price);
  const compareAtPrice =
    row.compareAtPrice === ''
      ? undefined
      : parseProductPrice(row.compareAtPrice, true);
  if (price === null || compareAtPrice === null)
    throw new Error(msg('Invalid variant price'));
  return {
    sku: row.sku,
    price,
    ...(compareAtPrice === undefined ? {} : { compareAtPrice }),
    ...(row.imageUrl === '' ? {} : { imageUrl: row.imageUrl }),
    attributes: row.attributes.map(({ attributeId, attributeValueId }) => ({
      attributeId,
      attributeValueId,
    })),
  };
}
