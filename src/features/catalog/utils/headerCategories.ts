import type { CategoryTreeNode } from '../types/catalogType';

const MAX_HEADER_CATEGORY_LABEL_LENGTH = 8;
const MAX_HEADER_CATEGORIES = 3;

export function selectHeaderCategories(
  categories: readonly CategoryTreeNode[],
): CategoryTreeNode[] {
  return categories
    .filter((category) => {
      const labelLength = category.name.trim().length;
      return labelLength > 0 && labelLength <= MAX_HEADER_CATEGORY_LABEL_LENGTH;
    })
    .slice(0, MAX_HEADER_CATEGORIES);
}
