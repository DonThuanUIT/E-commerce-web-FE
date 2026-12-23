import { msg } from '../../../shared/i18n/language.ts';
import type { CreateProductCommand } from '../types/productAdmin';
import type { CategoryTreeResponse } from '../types/category';
import type {
  ProductCategoryOption,
  ProductFormErrors,
  ProductFormValues,
} from '../types/productForm';
import type { ProductAttributeOption } from '../types/productAttribute';
import { parseProductPrice } from './productPrice.ts';
import {
  buildProductVariantInput,
  createProductVariantDraft,
  validateProductVariants,
} from './productVariants.ts';
export { parseProductPrice, formatProductPrice } from './productPrice.ts';
export { getProductFormFailure } from './productErrors.ts';

/**
 * Allocates a blank draft without a preselected category or gallery image.
 * @returns {ProductFormValues} Independent editable fields and an empty gallery.
 */
export function createProductFormValues(): ProductFormValues {
  return {
    name: '',
    slug: '',
    description: '',
    material: '',
    basePrice: '',
    categoryId: '',
    sizeChartId: '',
    variants: [createProductVariantDraft()],
    images: [],
  };
}

/**
 * Suggests an ASCII slug from a name without modifying the original name.
 * @param {string} name - Name including Vietnamese accents and punctuation.
 * @returns {string} Lowercase hyphenated suggestion, or empty for no usable letters.
 */
export function suggestProductSlug(name: string): string {
  return name
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/[đĐ]/g, 'd')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/**
 * Resolves a browser preview only for absolute HTTP(S) image links.
 * @param {string} value - Exact gallery URL draft; submission keeps this original text.
 * @returns {string | undefined} Normalized preview URL, or undefined for unsupported text.
 */
export function getProductImagePreviewUrl(value: string): string | undefined {
  try {
    const url = new URL(value);
    return url.protocol === 'http:' || url.protocol === 'https:'
      ? url.href
      : undefined;
  } catch {
    return undefined;
  }
}

/**
 * Flattens the complete admin tree in server order, including inactive categories.
 * @param {CategoryTreeResponse[]} tree - Unpaginated category root nodes.
 * @param {string[]} [parents=[]] - Ancestor names used when descending recursively.
 * @returns {ProductCategoryOption[]} New options labeled with their full ancestry.
 */
export function flattenProductCategories(
  tree: CategoryTreeResponse[],
  parents: string[] = [],
): ProductCategoryOption[] {
  return tree.flatMap((category) => {
    const path = [...parents, category.name];
    return [
      {
        id: category.id,
        label: `${path.join(' / ')}${category.isActive ? '' : msg(' (inactive)')}`,
      },
      ...flattenProductCategories(category.children, path),
    ];
  });
}

/**
 * Validates the product and variant drafts without trimming any submitted strings.
 * @param {ProductFormValues} values - Current draft, including ordered image rows.
 * @param {ProductCategoryOption[]} categories - Selectable nodes from the admin tree.
 * @param {ProductAttributeOption[]} [attributes=[]] - Confirmed size/color lookup groups.
 * @returns {ProductFormErrors} Inline messages using backend request field paths.
 */
export function validateProductForm(
  values: ProductFormValues,
  categories: ProductCategoryOption[],
  attributes: ProductAttributeOption[] = [],
): ProductFormErrors {
  const errors = validateProductVariants(values.variants, attributes);
  for (const [field, label, value, maximum] of [
    ['name', msg('Product name'), values.name, 255],
    ['slug', 'Slug', values.slug, 255],
  ] as const) {
    if (!value.trim()) errors[field] = msg('{0} is required.', label);
    else if (value.length > maximum)
      errors[field] = msg(
        '{0} must be at most {1} characters.',
        label,
        maximum,
      );
  }
  if (values.material.length > 255)
    errors.material = msg('Material must be at most 255 characters.');
  if (parseProductPrice(values.basePrice) === null) {
    errors.basePrice = msg('Enter whole VND from 0 to 9.007.199.254.740.991.');
  }
  if (!categories.some((category) => category.id === values.categoryId)) {
    errors.categoryId = msg('Select an available category.');
  }
  values.images.forEach((image, index) => {
    if (!image.imageUrl.trim())
      errors[`images[${index}].imageUrl`] = msg('Image URL is required.');
  });
  return errors;
}

/**
 * Serializes a validated product with independently priced variant rows.
 * @param {ProductFormValues} values - Valid draft; original strings are preserved.
 * @returns {CreateProductCommand} Payload with sequential image ordering; sizeChartId is
 * included only when a chart was selected.
 * @throws {Error} Price cannot be represented as non-negative whole VND safely.
 */
export function buildCreateProductCommand(
  values: ProductFormValues,
): CreateProductCommand {
  const basePrice = parseProductPrice(values.basePrice);
  if (basePrice === null) throw new Error(msg('Invalid product price'));
  return {
    categoryId: values.categoryId,
    name: values.name,
    slug: values.slug,
    description: values.description,
    material: values.material,
    basePrice,
    ...(values.sizeChartId ? { sizeChartId: values.sizeChartId } : {}),
    images: values.images.map((image, displayOrder) => ({
      imageUrl: image.imageUrl,
      displayOrder,
      isPrimary: image.isPrimary,
    })),
    variants: values.variants.map(buildProductVariantInput),
  };
}
