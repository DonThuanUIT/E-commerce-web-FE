import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { categoryService } from '../services/categoryService.ts';
import { productAdminService } from '../services/productAdminService.ts';
import type {
  CreateProductCommand,
  ProductAdminQueryParams,
  UpdateProductCommand,
  UpdateProductStatusCommand,
} from '../types/productAdmin';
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
 * Loads one page of the staff catalog, keeping the previous page visible meanwhile.
 * @param {ProductAdminQueryParams} params - Search and pagination.
 * @returns {UseQueryResult<PageResponse<ProductAdminSummary>, Error>} Page data,
 * pending/error state and refetch controls. Obsolete requests are cancelled.
 */
export function useAdminProducts(params: ProductAdminQueryParams) {
  return useQuery({
    queryKey: productAdminKeys.list(params),
    queryFn: ({ signal }) => productAdminService.listProducts(params, signal),
    placeholderData: keepPreviousData,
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

/** Product and chart sent by the size chart mutation. */
interface UpdateProductSizeChartInput {
  /** Product UUID. */
  id: string;
  /** Existing chart UUID, or null to clear the assignment. */
  sizeChartId: string | null;
}

/**
 * Sets or clears a product's size chart, then refreshes the staff list and the
 * public detail that feeds the storefront size guide.
 * @returns {UseMutationResult<ProductAdminDetail, Error, UpdateProductSizeChartInput>}
 * Mutation data, isPending, error and controls. Writes are never retried; failures
 * leave cached data untouched.
 */
export function useUpdateProductSizeChart() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, sizeChartId }: UpdateProductSizeChartInput) =>
      productAdminService.updateSizeChart(id, sizeChartId),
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

export function useAdminProductDetail(id: string | undefined, enabled = true) {
  return useQuery({
    queryKey: productAdminKeys.detail(id ?? ''),
    queryFn: ({ signal }) => productAdminService.getProduct(id!, signal),
    enabled: Boolean(id) && enabled,
    retry: false,
  });
}

export function useUpdateAdminProduct() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      command,
    }: {
      id: string;
      command: UpdateProductCommand;
    }) => productAdminService.updateProduct(id, command),
    retry: false,
    onSuccess: async (product) => {
      queryClient.setQueryData(productAdminKeys.detail(product.id), product);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: productAdminKeys.lists() }),
        queryClient.invalidateQueries({ queryKey: productKeys.all }),
      ]);
    },
  });
}

export function useUpdateProductStatus() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      status,
    }: {
      id: string;
      status: UpdateProductStatusCommand['status'];
    }) => productAdminService.updateProductStatus(id, status),
    retry: false,
    onSuccess: async (product) => {
      queryClient.setQueryData(productAdminKeys.detail(product.id), product);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: productAdminKeys.lists() }),
        queryClient.invalidateQueries({ queryKey: productKeys.all }),
      ]);
    },
  });
}

export function useDeleteAdminProduct() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => productAdminService.deleteProduct(id),
    retry: false,
    onSuccess: async (_data, id) => {
      await queryClient.cancelQueries({
        queryKey: productAdminKeys.detail(id),
      });
      queryClient.removeQueries({
        queryKey: productAdminKeys.detail(id),
        type: 'inactive',
      });
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: productAdminKeys.lists() }),
        queryClient.invalidateQueries({ queryKey: productKeys.all }),
      ]);
    },
  });
}

export function useAdminProductAttributes() {
  return useQuery({
    queryKey: ['product-admin', 'attribute-options'],
    queryFn: ({ signal }) => productAdminService.listAttributes(signal),
    staleTime: 5 * 60 * 1000,
  });
}

export function useCreateAttributeValue() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      attributeId,
      value,
      colorHex,
    }: {
      attributeId: string;
      value: string;
      colorHex?: string | null;
    }) =>
      productAdminService.createAttributeValue(attributeId, {
        value,
        colorHex,
      }),
    retry: false,
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: ['product-admin', 'attribute-options'],
      });
    },
  });
}
