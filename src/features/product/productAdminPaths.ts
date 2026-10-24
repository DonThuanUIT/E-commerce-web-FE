/** Admin catalog locations shared by route registration and product navigation. */
export const productAdminPaths = {
  /** Catalog entry and listing availability state. */
  list: '/admin/products',
  /** Standalone product creation page, matching the Figma Create/Edit screen. */
  create: '/admin/products/new',
} as const;
