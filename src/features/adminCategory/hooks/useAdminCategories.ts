import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { staffAxios } from '../../staffAuth/services/staffAxios';
import { createAdminCategoryService } from '../services/adminCategoryService';
import type {
  CategoryReorderItem,
  CategoryUpsertPayload,
} from '../types/adminCategoryType';

export const adminCategoryService = createAdminCategoryService(staffAxios);

export const adminCategoryKeys = {
  all: ['admin-categories'] as const,
  tree: () => [...adminCategoryKeys.all, 'tree'] as const,
};

/** Every category change reshapes the tree, so each mutation refetches it. */
function useInvalidateTree() {
  const queryClient = useQueryClient();
  return () =>
    queryClient.invalidateQueries({ queryKey: adminCategoryKeys.tree() });
}

/** Loads the full admin category tree, hidden categories included. */
export function useAdminCategoryTree() {
  return useQuery({
    queryKey: adminCategoryKeys.tree(),
    queryFn: ({ signal }) => adminCategoryService.getTree(signal),
  });
}

export function useCreateCategory() {
  const invalidate = useInvalidateTree();
  return useMutation({
    mutationFn: (payload: CategoryUpsertPayload) =>
      adminCategoryService.createCategory(payload),
    onSuccess: invalidate,
  });
}

export function useUpdateCategory() {
  const invalidate = useInvalidateTree();
  return useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload: CategoryUpsertPayload;
    }) => adminCategoryService.updateCategory(id, payload),
    onSuccess: invalidate,
  });
}

export function useSetCategoryStatus() {
  const invalidate = useInvalidateTree();
  return useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) =>
      adminCategoryService.setStatus(id, isActive),
    onSuccess: invalidate,
  });
}

export function useReorderCategories() {
  const invalidate = useInvalidateTree();
  return useMutation({
    mutationFn: (items: CategoryReorderItem[]) =>
      adminCategoryService.reorder(items),
    onSettled: invalidate,
  });
}

export function useDeleteCategory() {
  const invalidate = useInvalidateTree();
  return useMutation({
    mutationFn: (id: string) => adminCategoryService.deleteCategory(id),
    onSuccess: invalidate,
  });
}
