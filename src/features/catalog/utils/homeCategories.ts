import type { CategoryTreeNode } from '../types/catalogType';

/**
 * Flattens the category tree for the home page: the direct children of every top category,
 * in menu order. A top category without children stands for itself.
 */
export function listHomeCategories(
  tree: readonly CategoryTreeNode[],
): CategoryTreeNode[] {
  return tree.flatMap((category) =>
    category.children.length > 0 ? category.children : [category],
  );
}
