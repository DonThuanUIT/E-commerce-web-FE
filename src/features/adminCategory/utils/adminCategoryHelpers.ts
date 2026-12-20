import { ApiRequestError } from '../../../shared/api/apiRequestError.ts';
import type {
  AdminCategoryNode,
  CategoryFormErrors,
  CategoryFormValues,
  CategoryReorderItem,
  CategoryStatusFilter,
  CategoryTreeRow,
  CategoryUpsertPayload,
} from '../types/adminCategoryType.ts';

const NAME_MAX_LENGTH = 255;

/**
 * Builds the slug the server would derive, mirroring `CategoryServiceImpl.toSlug`.
 *
 * Used to preview the slug while the field is empty; the server stays the authority.
 *
 * @param {string} input - Category name or typed slug.
 * @returns {string} Lowercase ASCII slug, or an empty string.
 */
export function toCategorySlug(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/đ/g, 'd')
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
}

/** Lowercases and strips Vietnamese accents so searches ignore diacritics. */
function normalizeSearchText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/đ/gi, 'd')
    .toLowerCase()
    .trim();
}

function matchesStatus(
  node: AdminCategoryNode,
  status: CategoryStatusFilter,
): boolean {
  if (status === 'ACTIVE') return node.isActive;
  if (status === 'HIDDEN') return !node.isActive;
  return true;
}

/**
 * Keeps categories matching the keyword and status, plus the ancestors that lead to them.
 *
 * An ancestor kept only for context keeps just its matching descendants.
 *
 * @param {AdminCategoryNode[]} nodes - Category tree.
 * @param {string} keyword - Text searched in name and slug, accents ignored.
 * @param {CategoryStatusFilter} status - Visibility to keep.
 * @returns {AdminCategoryNode[]} A new pruned tree; the input is not mutated.
 */
export function filterCategoryTree(
  nodes: AdminCategoryNode[],
  keyword: string,
  status: CategoryStatusFilter,
): AdminCategoryNode[] {
  const query = normalizeSearchText(keyword);
  if (!query && status === 'ALL') {
    return nodes;
  }

  const visit = (list: AdminCategoryNode[]): AdminCategoryNode[] =>
    list.flatMap((node) => {
      const children = visit(node.children);
      const matchesKeyword =
        !query ||
        normalizeSearchText(node.name).includes(query) ||
        node.slug.toLowerCase().includes(query);
      if ((matchesKeyword && matchesStatus(node, status)) || children.length) {
        return [{ ...node, children }];
      }
      return [];
    });

  return visit(nodes);
}

/**
 * Lists tree nodes in display order with their depth, skipping collapsed subtrees.
 *
 * @param {AdminCategoryNode[]} nodes - Category tree, already sorted by the server.
 * @param {ReadonlySet<string>} [collapsedIds] - Categories whose children are hidden.
 * @returns {CategoryTreeRow[]} Rows ready to render as an indented table.
 */
export function flattenCategoryTree(
  nodes: AdminCategoryNode[],
  collapsedIds: ReadonlySet<string> = new Set(),
): CategoryTreeRow[] {
  const rows: CategoryTreeRow[] = [];

  const visit = (
    list: AdminCategoryNode[],
    depth: number,
    hiddenByAncestor: boolean,
  ) => {
    list.forEach((node, siblingIndex) => {
      rows.push({
        node,
        depth,
        siblingIndex,
        siblingCount: list.length,
        hiddenByAncestor,
      });
      if (!collapsedIds.has(node.id)) {
        visit(node.children, depth + 1, hiddenByAncestor || !node.isActive);
      }
    });
  };

  visit(nodes, 0, false);
  return rows;
}

/** Totals shown in the summary cards. */
export interface CategoryStats {
  total: number;
  active: number;
  hidden: number;
  roots: number;
}

/**
 * Counts categories in the whole tree.
 *
 * @param {AdminCategoryNode[]} nodes - Category tree.
 * @returns {CategoryStats} Totals by visibility and the number of root categories.
 */
export function countCategories(nodes: AdminCategoryNode[]): CategoryStats {
  const stats: CategoryStats = {
    total: 0,
    active: 0,
    hidden: 0,
    roots: nodes.length,
  };
  const visit = (list: AdminCategoryNode[]) => {
    list.forEach((node) => {
      stats.total += 1;
      if (node.isActive) stats.active += 1;
      else stats.hidden += 1;
      visit(node.children);
    });
  };
  visit(nodes);
  return stats;
}

/**
 * Finds a category anywhere in the tree.
 *
 * @param {AdminCategoryNode[]} nodes - Category tree.
 * @param {string} id - Category to find.
 * @returns {AdminCategoryNode | null} The node, or null when absent.
 */
export function findCategory(
  nodes: AdminCategoryNode[],
  id: string,
): AdminCategoryNode | null {
  for (const node of nodes) {
    if (node.id === id) return node;
    const found = findCategory(node.children, id);
    if (found) return found;
  }
  return null;
}

/**
 * Returns the sibling list that contains a category, roots included.
 *
 * @param {AdminCategoryNode[]} nodes - Category tree.
 * @param {string} id - Category whose siblings are wanted.
 * @returns {AdminCategoryNode[] | null} Its siblings in display order, itself included.
 */
export function findSiblings(
  nodes: AdminCategoryNode[],
  id: string,
): AdminCategoryNode[] | null {
  if (nodes.some((node) => node.id === id)) return nodes;
  for (const node of nodes) {
    const found = findSiblings(node.children, id);
    if (found) return found;
  }
  return null;
}

/** A selectable parent in the category form, indented by depth. */
export interface CategoryParentOption {
  id: string;
  label: string;
  depth: number;
  isActive: boolean;
}

/**
 * Lists categories that can become the parent of `excludeId`.
 *
 * The category itself and its descendants are left out, since the server
 * rejects circular references.
 *
 * @param {AdminCategoryNode[]} nodes - Category tree.
 * @param {string | null} excludeId - Category being edited, or null when creating.
 * @returns {CategoryParentOption[]} Options in display order.
 */
export function buildParentOptions(
  nodes: AdminCategoryNode[],
  excludeId: string | null,
): CategoryParentOption[] {
  const options: CategoryParentOption[] = [];
  const visit = (list: AdminCategoryNode[], depth: number) => {
    list.forEach((node) => {
      if (node.id === excludeId) return;
      options.push({
        id: node.id,
        label: `${'— '.repeat(depth)}${node.name}`,
        depth,
        isActive: node.isActive,
      });
      visit(node.children, depth + 1);
    });
  };
  visit(nodes, 0);
  return options;
}

/**
 * Computes the sort orders after moving a category one step among its siblings.
 *
 * The siblings' existing sort order values are reassigned in the new order, so
 * other categories keep their numbers. When values repeat, siblings are
 * renumbered from 0 to make the order unambiguous.
 *
 * @param {AdminCategoryNode[]} siblings - Sibling list in display order.
 * @param {string} id - Category to move.
 * @param {'up' | 'down'} direction - Move one place earlier or later.
 * @returns {CategoryReorderItem[]} Only the categories whose sort order changes;
 * empty when the move is not possible.
 */
export function buildSiblingReorder(
  siblings: AdminCategoryNode[],
  id: string,
  direction: 'up' | 'down',
): CategoryReorderItem[] {
  const from = siblings.findIndex((node) => node.id === id);
  const to = direction === 'up' ? from - 1 : from + 1;
  if (from < 0 || to < 0 || to >= siblings.length) {
    return [];
  }

  const reordered = [...siblings];
  [reordered[from], reordered[to]] = [reordered[to], reordered[from]];

  const values = siblings.map((node) => node.sortOrder).sort((a, b) => a - b);
  const unique = new Set(values).size === values.length;

  return reordered.flatMap((node, index) => {
    const sortOrder = unique ? values[index] : index;
    return node.sortOrder === sortOrder ? [] : [{ id: node.id, sortOrder }];
  });
}

/**
 * Accepts empty values, site-relative paths and absolute http(s) URLs without spaces.
 *
 * @param {string} raw - Typed image URL.
 * @returns {boolean} Whether the value can be saved and previewed.
 */
export function isAcceptableImageUrl(raw: string): boolean {
  const value = raw.trim();
  if (!value) return true;
  if (/\s/.test(value)) return false;
  if (value.startsWith('/') && !value.startsWith('//')) return true;
  return /^https?:\/\/[^/]+/i.test(value);
}

/**
 * Prefills the form from a category, or with defaults for a new one.
 *
 * @param {AdminCategoryNode | null} category - Category being edited, or null.
 * @param {string | null} [defaultParentId] - Parent preselected when creating a child.
 * @returns {CategoryFormValues} Initial form values.
 */
export function toCategoryFormValues(
  category: AdminCategoryNode | null,
  defaultParentId: string | null = null,
): CategoryFormValues {
  if (category) {
    return {
      name: category.name,
      slug: category.slug,
      parentId: category.parentId ?? '',
      imageUrl: category.imageUrl ?? '',
      sortOrder: String(category.sortOrder),
      isActive: category.isActive,
    };
  }
  return {
    name: '',
    slug: '',
    parentId: defaultParentId ?? '',
    imageUrl: '',
    sortOrder: '',
    isActive: true,
  };
}

/**
 * Validates the form against `CreateCategoryCommand` and `UpdateCategoryCommand`.
 *
 * @param {CategoryFormValues} values - Raw form values.
 * @returns {CategoryFormErrors} Messages by field; empty when the form is valid.
 */
export function validateCategoryForm(
  values: CategoryFormValues,
): CategoryFormErrors {
  const errors: CategoryFormErrors = {};
  const name = values.name.trim();

  if (!name) {
    errors.name = 'Vui lòng nhập tên danh mục.';
  } else if (name.length > NAME_MAX_LENGTH) {
    errors.name = `Tên danh mục tối đa ${NAME_MAX_LENGTH} ký tự.`;
  }

  const slugSource = values.slug.trim() || name;
  if (name && !toCategorySlug(slugSource)) {
    errors.slug = values.slug.trim()
      ? 'Slug cần có ít nhất một chữ cái hoặc chữ số.'
      : 'Không tạo được slug từ tên này, vui lòng nhập slug.';
  }

  if (!isAcceptableImageUrl(values.imageUrl)) {
    errors.imageUrl =
      'Đường dẫn ảnh phải bắt đầu bằng /, http:// hoặc https:// và không chứa khoảng trắng.';
  }

  const sortOrder = values.sortOrder.trim();
  if (sortOrder && !/^\d+$/.test(sortOrder)) {
    errors.sortOrder = 'Thứ tự hiển thị phải là số nguyên không âm.';
  } else if (sortOrder && Number(sortOrder) > 2147483647) {
    errors.sortOrder = 'Thứ tự hiển thị quá lớn.';
  }

  return errors;
}

/**
 * Converts valid form values into the request body.
 *
 * Empty slug and sort order are sent as null so the server derives them.
 *
 * @param {CategoryFormValues} values - Form values that passed validation.
 * @returns {CategoryUpsertPayload} Request body for create or update.
 */
export function toCategoryPayload(
  values: CategoryFormValues,
): CategoryUpsertPayload {
  const slug = values.slug.trim();
  const imageUrl = values.imageUrl.trim();
  const sortOrder = values.sortOrder.trim();
  return {
    name: values.name.trim(),
    slug: slug || null,
    parentId: values.parentId || null,
    imageUrl: imageUrl || null,
    sortOrder: sortOrder ? Number(sortOrder) : null,
    isActive: values.isActive,
  };
}

const ERROR_MESSAGES: Record<string, string> = {
  CATEGORY_SLUG_ALREADY_EXISTS:
    'Slug này đã được dùng cho danh mục khác. Vui lòng chọn slug khác.',
  CATEGORY_NOT_FOUND:
    'Không tìm thấy danh mục (hoặc danh mục cha). Có thể nó vừa bị xoá, hãy tải lại danh sách.',
  PARENT_CATEGORY_NOT_FOUND:
    'Không tìm thấy danh mục cha. Hãy tải lại danh sách và chọn lại.',
  CIRCULAR_CATEGORY_REFERENCE:
    'Không thể chuyển danh mục vào chính nó hoặc vào danh mục con của nó.',
  CANNOT_DELETE_CATEGORY_WITH_CHILDREN:
    'Không thể xoá danh mục đang có danh mục con. Hãy chuyển hoặc xoá các danh mục con trước.',
  CANNOT_DELETE_CATEGORY_WITH_PRODUCTS:
    'Không thể xoá danh mục đang có sản phẩm. Hãy chuyển sản phẩm sang danh mục khác, hoặc ẩn danh mục thay vì xoá.',
};

/**
 * Turns a request failure into a Vietnamese message for staff.
 *
 * @param {unknown} error - Failure from the category service.
 * @param {string} fallback - Message used when nothing more specific is known.
 * @returns {string} Message to display.
 */
export function getCategoryErrorMessage(
  error: unknown,
  fallback: string,
): string {
  if (error instanceof ApiRequestError) {
    if (ERROR_MESSAGES[error.code]) return ERROR_MESSAGES[error.code];
    if (error.status === 403) {
      return 'Bạn không có quyền thực hiện thao tác này với danh mục.';
    }
    if (error.fieldErrors.length > 0) {
      return error.fieldErrors.map((item) => item.message).join(' ');
    }
    return error.message || fallback;
  }
  if (error instanceof Error && error.message) {
    return error.message;
  }
  return fallback;
}
