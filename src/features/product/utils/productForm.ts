import { ApiRequestError } from '../../../shared/api/apiRequestError.ts';
import type { CreateProductCommand } from '../types/productAdmin';
import type { CategoryTreeResponse } from '../types/category';
import type {
  ProductCategoryOption,
  ProductFormErrors,
  ProductFormFailure,
  ProductFormValues,
} from '../types/productForm';

/** Whole-VND formatter using Vietnamese thousands separators without decimals. */
const vndFormatter = new Intl.NumberFormat('vi-VN', {
  maximumFractionDigits: 0,
});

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
    sku: '',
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
 * Parses non-negative whole VND while preventing JavaScript precision loss.
 * @param {string} value - Digits or strictly grouped text such as 1.299.000.
 * @returns {number | null} Safe integer including zero, or null for invalid input.
 */
export function parseProductPrice(value: string): number | null {
  if (!/^(?:\d+|\d{1,3}(?:\.\d{3})+)$/.test(value)) return null;
  const amount = Number(value.replaceAll('.', ''));
  return Number.isSafeInteger(amount) && amount >= 0 ? amount : null;
}

/**
 * Formats valid price input on blur while leaving invalid text available to fix.
 * @param {string} value - Current price draft.
 * @returns {string} Vietnamese grouped integer, or the unchanged invalid draft.
 */
export function formatProductPrice(value: string): string {
  const amount = parseProductPrice(value);
  return amount === null ? value : vndFormatter.format(amount);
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
 * Validates the initial-SKU create form without trimming any submitted strings.
 * @param {ProductFormValues} values - Current draft, including ordered image rows.
 * @param {ProductCategoryOption[]} categories - Selectable nodes from the admin tree.
 * @returns {ProductFormErrors} Inline messages using backend request field paths.
 */
export function validateProductForm(
  values: ProductFormValues,
  categories: ProductCategoryOption[],
): ProductFormErrors {
  const errors: ProductFormErrors = {};
  for (const [field, label, value, maximum] of [
    ['name', 'Product name', values.name, 255],
    ['slug', 'Slug', values.slug, 255],
    ['variants[0].sku', 'SKU', values.sku, 100],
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
 * Serializes a validated draft with one attribute-free SKU at the base price.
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
    variants: [{ sku: values.sku, price: basePrice, attributes: [] }],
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
      error.fieldErrors.map(({ field, message }) => [
        field === 'variants[0].price' ? 'basePrice' : field,
        message,
      ]),
    );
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
