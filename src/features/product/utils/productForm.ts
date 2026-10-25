import { ApiRequestError } from '../../../shared/api/apiRequestError.ts';
import type { CreateProductCommand } from '../types/productAdmin';
import type { CategoryTreeResponse } from '../types/category';
import type {
  ProductCategoryOption,
  ProductFormErrors,
  ProductFormFailure,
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
        label: `${path.join(' / ')}${category.isActive ? '' : ' (inactive)'}`,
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
    ['name', 'Product name', values.name, 255],
    ['slug', 'Slug', values.slug, 255],
  ] as const) {
    if (!value.trim()) errors[field] = `${label} is required.`;
    else if (value.length > maximum)
      errors[field] = `${label} must be at most ${maximum} characters.`;
  }
  if (values.material.length > 255)
    errors.material = 'Material must be at most 255 characters.';
  if (parseProductPrice(values.basePrice) === null) {
    errors.basePrice = 'Enter whole VND from 0 to 9.007.199.254.740.991.';
  }
  if (!categories.some((category) => category.id === values.categoryId)) {
    errors.categoryId = 'Select an available category.';
  }
  values.images.forEach((image, index) => {
    if (!image.imageUrl.trim())
      errors[`images[${index}].imageUrl`] = 'Image URL is required.';
  });
  return errors;
}

/**
 * Serializes a validated product with independently priced variant rows.
 * @param {ProductFormValues} values - Valid draft; original strings are preserved.
 * @returns {CreateProductCommand} Payload with sequential image ordering and no sizeChartId.
 * @throws {Error} Price cannot be represented as non-negative whole VND safely.
 */
export function buildCreateProductCommand(
  values: ProductFormValues,
): CreateProductCommand {
  const basePrice = parseProductPrice(values.basePrice);
  if (basePrice === null) throw new Error('Invalid product price');
  return {
    categoryId: values.categoryId,
    name: values.name,
    slug: values.slug,
    description: values.description,
    material: values.material,
    basePrice,
    images: values.images.map((image, displayOrder) => ({
      imageUrl: image.imageUrl,
      displayOrder,
      isPrimary: image.isPrimary,
    })),
    variants: values.variants.map(buildProductVariantInput),
  };
}

/**
 * Preserves request field feedback and gives auth/transport failures useful copy.
 * @param {unknown} error - Rejected create operation from the shared API boundary.
 * @returns {ProductFormFailure} Banner plus field errors without guessing a SKU row.
 */
export function getProductFormFailure(error: unknown): ProductFormFailure {
  if (error instanceof ApiRequestError) {
    const fieldErrors = Object.fromEntries(
      error.fieldErrors.map(({ field, message }) => [field, message]),
    );
    if (
      ['PRODUCT_SKU_CONFLICT', 'INVALID_ATTRIBUTE_VALUE'].includes(
        error.code,
      ) &&
      !error.fieldErrors.some(({ field }) =>
        /^variants\[\d+\](?:\.|$)/.test(field),
      )
    ) {
      fieldErrors.variants =
        error.code === 'PRODUCT_SKU_CONFLICT'
          ? 'A SKU conflicts with an existing SKU. Review the variants and try again.'
          : 'The selected size or color references are invalid. Review the variants and try again.';
    }
    const message =
      error.status === 401
        ? 'Sign in with a staff account before creating products.'
        : error.status === 403
          ? 'Your staff account does not have permission to create products.'
          : error.message;
    return { message, fieldErrors };
  }
  return {
    message: 'Unable to create the product. Please try again.',
    fieldErrors: {},
  };
}
