import { msg } from '../../../shared/i18n/language.ts';
/** Category node returned by `GET /api/v1/admin/categories/tree`, hidden ones included. */
export interface AdminCategoryNode {
  id: string;
  parentId: string | null;
  name: string;
  slug: string;
  imageUrl: string | null;
  sortOrder: number;
  isActive: boolean;
  children: AdminCategoryNode[];
}

/** Category detail returned by create, update and status endpoints. */
export interface AdminCategory {
  id: string;
  parentId: string | null;
  parentName: string | null;
  name: string;
  slug: string;
  imageUrl: string | null;
  sortOrder: number;
  isActive: boolean;
  childrenCount: number;
  createdAt: string;
  updatedAt: string;
}

/**
 * Body of `POST` and `PUT /api/v1/admin/categories`.
 *
 * The server derives the slug from the name when `slug` is null, and keeps the
 * current sort order on update when `sortOrder` is null. `parentId: null` makes
 * the category a root one, so updates must resend the current parent.
 */
export interface CategoryUpsertPayload {
  name: string;
  slug: string | null;
  parentId: string | null;
  imageUrl: string | null;
  sortOrder: number | null;
  isActive: boolean;
}

/** One entry of `PATCH /api/v1/admin/categories/reorder`. */
export interface CategoryReorderItem {
  id: string;
  sortOrder: number;
}

/** A tree node placed in display order with its depth, for table rendering. */
export interface CategoryTreeRow {
  node: AdminCategoryNode;
  depth: number;
  /** Position among its siblings, used to enable the move buttons. */
  siblingIndex: number;
  siblingCount: number;
  /** Whether an ancestor is hidden, which also hides this category on the storefront. */
  hiddenByAncestor: boolean;
}

export type CategoryStatusFilter = 'ALL' | 'ACTIVE' | 'HIDDEN';

export const CATEGORY_STATUS_OPTIONS: Array<{
  value: CategoryStatusFilter;
  label: string;
}> = [
  { value: 'ALL', label: msg('All') },
  { value: 'ACTIVE', label: msg('Visible') },
  { value: 'HIDDEN', label: msg('Hidden') },
];

/** Raw form state; numeric fields stay strings until validation. */
export interface CategoryFormValues {
  name: string;
  slug: string;
  parentId: string;
  imageUrl: string;
  sortOrder: string;
  isActive: boolean;
}

export type CategoryFormErrors = Partial<
  Record<keyof CategoryFormValues, string>
>;
