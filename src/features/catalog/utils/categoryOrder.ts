import type { CategoryTreeNode } from '../types/catalogType';

// Keep the API's relative order for ties and never reorder product results.
export function orderCategories(nodes: CategoryTreeNode[]): CategoryTreeNode[] {
  return [...nodes]
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map((node) =>
      node.children.length
        ? { ...node, children: orderCategories(node.children) }
        : node,
    );
}
