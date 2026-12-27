import { categoryLabel } from '../../../shared/i18n/labels.ts';
import { msg } from '../../../shared/i18n/language.ts';

interface CatalogTitleInput {
  /** Category in the address; absent on the page of all products. */
  categorySlug?: string;
  /** Stored name, once the category has loaded. */
  categoryName?: string;
  /** The backend answered that no visible category has this slug. */
  categoryMissing: boolean;
  keyword: string;
}

/**
 * Names the product list. Only the page of all products is called that.
 *
 * @param {CatalogTitleInput} input - Address of the page and what is known of its category.
 * @returns {string} Heading in the shopper's language.
 */
export function catalogTitle({
  categorySlug,
  categoryName,
  categoryMissing,
  keyword,
}: CatalogTitleInput): string {
  if (categoryName) return categoryLabel(categoryName);
  if (categoryMissing) return msg('Category not found');
  if (keyword) return msg('Search results: "{0}"', keyword);
  return categorySlug ? msg('Product') : msg('All products');
}
