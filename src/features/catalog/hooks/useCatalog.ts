import { useQuery } from '@tanstack/react-query';
import { catalogService } from '../services/catalogService';
import { orderCategories } from '../utils/categoryOrder';
import type { CatalogQueryParams } from '../types/catalogType';

export function useCategoryTree() {
  return useQuery({
    queryKey: ['categories', 'tree'],
    queryFn: ({ signal }) => catalogService.getCategoryTree(signal),
    select: orderCategories,
    staleTime: 1000 * 60 * 5,
    retry: 1,
  });
}

export function useCategoryDetail(slug: string | undefined) {
  return useQuery({
    queryKey: ['categories', 'detail', slug],
    queryFn: ({ signal }) => catalogService.getCategoryBySlug(slug!, signal),
    enabled: Boolean(slug),
    staleTime: 1000 * 60 * 2,
    retry: 1,
  });
}

export function useCategoryFilters(categorySlug: string | undefined) {
  return useQuery({
    queryKey: ['categories', 'filters', categorySlug],
    queryFn: ({ signal }) =>
      catalogService.getCategoryFilters(categorySlug!, signal),
    enabled: Boolean(categorySlug),
    staleTime: 1000 * 60 * 2,
    retry: 1,
  });
}

export function useCatalogProducts(
  categorySlug: string | undefined,
  params: CatalogQueryParams,
) {
  return useQuery({
    queryKey: ['products', 'catalog', categorySlug ?? 'all', params],
    queryFn: ({ signal }) =>
      categorySlug
        ? catalogService.getCategoryProducts(categorySlug, params, signal)
        : catalogService.getProducts(params, signal),
    // Sorting, filters and paging keep the old products on screen until the new ones arrive.
    placeholderData: (previous, previousQuery) =>
      previousQuery?.queryKey[2] === (categorySlug ?? 'all')
        ? previous
        : undefined,
    staleTime: 1000 * 30,
    retry: 1,
  });
}
