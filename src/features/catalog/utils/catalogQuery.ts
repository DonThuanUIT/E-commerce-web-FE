import type { CatalogQueryParams } from '../types/catalogType';

/** The API rejects longer keywords. */
export const MAX_KEYWORD_LENGTH = 100;

/**
 * Serializes catalog filters using repeated `attributeValueIds` params so Spring MVC
 * binds `List<UUID>` cleanly without bracket notation.
 */
export function buildCatalogQueryString(
  params: CatalogQueryParams = {},
): string {
  const search = new URLSearchParams();

  if (typeof params.page === 'number') {
    search.set('page', String(params.page));
  }
  if (typeof params.size === 'number') {
    search.set('size', String(params.size));
  }
  if (params.sort) {
    search.set('sort', params.sort);
  }
  if (typeof params.minPrice === 'number' && !Number.isNaN(params.minPrice)) {
    search.set('minPrice', String(params.minPrice));
  }
  if (typeof params.maxPrice === 'number' && !Number.isNaN(params.maxPrice)) {
    search.set('maxPrice', String(params.maxPrice));
  }
  if (params.inStock) {
    search.set('inStock', 'true');
  }
  if (params.keyword) {
    search.set('keyword', params.keyword.slice(0, MAX_KEYWORD_LENGTH));
  }
  if (params.attributeValueIds && params.attributeValueIds.length > 0) {
    for (const id of params.attributeValueIds) {
      if (id) {
        search.append('attributeValueIds', id);
      }
    }
  }

  return search.toString();
}
