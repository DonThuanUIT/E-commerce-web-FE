import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { categoryService } from '../services/categoryService.ts';
import { productAdminService } from '../services/productAdminService.ts';
import type { CreateProductCommand } from '../types/productAdmin';
import { categoryKeys, productAdminKeys, productKeys } from './productKeys.ts';

/**
 * Loads the full admin category tree with the application's freshness defaults.
 * @param {boolean} [enabled=true] - Controls whether category fetching is enabled.
 * @returns {UseQueryResult<CategoryTreeResponse[], Error>} Tree data (possibly empty),
 * pending/error state and refetch controls. Obsolete requests are cancelled.
 */
export function useCategoryTree(enabled = true) {
  return useQuery({
    queryKey: categoryKeys.adminTree(),
    queryFn: ({ signal }) => categoryService.getAdminCategoryTree(signal),
    enabled,
  });
}

/**
 * Creates a DRAFT, caches its detail and invalidates the admin list family.
 * @returns {UseMutationResult<ProductAdminDetail, Error, CreateProductCommand>}
 * Mutation data, isPending, error and submission controls; writes are never retried.
 * Callers guard duplicate submissions and keep their draft after failures.
 */
export function useCreateProduct() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (command: CreateProductCommand) =>
      productAdminService.createProduct(command),
    retry: false,
    onSuccess: async (product) => {
      queryClient.setQueryData(productAdminKeys.detail(product.id), product);
      await queryClient.invalidateQueries({
        queryKey: productAdminKeys.lists(),
      });
    },
  });
}

/**
 * Publishes a DRAFT, replaces cached admin detail and refreshes affected readers.
 * @returns {UseMutationResult<ProductAdminDetail, Error, string>} Mutation data,
 * isPending, error and controls accepting a product UUID. Writes are never retried;
 * failures leave the previous admin detail intact for another manual attempt.
 */
export function usePublishProduct() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => productAdminService.publishProduct(id),
    retry: false,
    onSuccess: async (product) => {
      queryClient.setQueryData(productAdminKeys.detail(product.id), product);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: productAdminKeys.lists() }),
        queryClient.invalidateQueries({
          queryKey: productKeys.detail(product.slug),
        }),
      ]);
    },
  });
}
