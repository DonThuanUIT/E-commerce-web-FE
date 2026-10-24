/** Public product cache identity, preserving the existing US-09 detail key. */
export const productKeys = {
  all: ['product'] as const,
  /**
   * Identifies the public detail for a slug, including a disabled missing slug.
   * @param {string | undefined} slug - Public slug, or undefined before routing resolves.
   * @returns {readonly ['product', string | undefined]} Existing public query key.
   */
  detail: (slug: string | undefined) => [...productKeys.all, slug] as const,
};

/** Admin detail cache stores mutation responses; no admin GET is assumed. */
export const productAdminKeys = {
  all: ['product-admin'] as const,
  /**
   * Identifies the list family invalidated when products change.
   * @returns {readonly ['product-admin', 'list']} List prefix for future readers.
   */
  lists: () => [...productAdminKeys.all, 'list'] as const,
  /**
   * Identifies a saved create/publish response independently of public details.
   * @param {string} id - Persisted product UUID.
   * @returns {readonly ['product-admin', 'detail', string]} Saved admin detail key.
   */
  detail: (id: string) => [...productAdminKeys.all, 'detail', id] as const,
};

/** Admin-only category key; public trees exclude inactive nodes and must not share it. */
export const categoryKeys = {
  all: ['categories'] as const,
  /**
   * Identifies the full tree including inactive categories.
   * @returns {readonly ['categories', 'admin', 'tree']} Admin tree query key.
   */
  adminTree: () => [...categoryKeys.all, 'admin', 'tree'] as const,
};
