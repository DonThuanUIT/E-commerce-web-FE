/** Admin category tree node, including inactive nodes and nested children. */
export interface CategoryTreeResponse {
  /** Category UUID. */
  id: string;
  /** Parent UUID, or null for a root node. */
  parentId: string | null;
  /** Display name, preserved in backend order. */
  name: string;
  /** Unique category slug. */
  slug: string;
  /** Optional banner/icon URL. */
  imageUrl: string | null;
  /** Ordering value among siblings. */
  sortOrder: number;
  /** Visibility flag; false nodes are still included in the admin tree. */
  isActive: boolean;
  /** Nested children, or an empty array for a leaf. */
  children: CategoryTreeResponse[];
}
