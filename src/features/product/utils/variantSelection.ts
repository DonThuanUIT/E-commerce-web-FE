import type { ProductVariantDetail } from '../types/product.ts';

const COLOR_NAMES = ['Màu sắc', 'Color'];
const SIZE_NAMES = ['Kích cỡ', 'Size'];

const attributeOf = (variant: ProductVariantDetail, names: string[]) =>
  variant.attributes.find((a) => names.includes(a.attributeName));

export const colorOf = (variant: ProductVariantDetail) =>
  attributeOf(variant, COLOR_NAMES);

export const sizeOf = (variant: ProductVariantDetail) =>
  attributeOf(variant, SIZE_NAMES);

/**
 * Variants sold under the chosen color and size. Staff may save a variant without a color
 * or size; it then matches every choice, so it can still be bought. More than one result
 * means color and size do not tell the variants apart.
 */
export function matchVariants(
  variants: ProductVariantDetail[],
  color: string,
  size: string,
): ProductVariantDetail[] {
  return variants.filter(
    (v) =>
      (colorOf(v)?.value ?? color) === color &&
      (sizeOf(v)?.value ?? size) === size,
  );
}

/** Tells apart variants of the same color and size: their other attributes, else the SKU. */
export function variantLabel(variant: ProductVariantDetail): string {
  const others = variant.attributes.filter(
    (a) => ![...COLOR_NAMES, ...SIZE_NAMES].includes(a.attributeName),
  );
  return others.map((a) => a.value).join(' / ') || variant.sku;
}
