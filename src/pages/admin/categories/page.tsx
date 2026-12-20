import { AdminCategoryManagement } from '../../../features/adminCategory';
import {
  StaffProtectedRoute,
  useStaffAuthStore,
} from '../../../features/staffAuth';
import { AdminLayout } from '../adminLayout';

/** Reads match the backend rule for `GET /api/v1/admin/categories/**`. */
const CATEGORY_READ_PERMISSIONS = [
  'category:read',
  'category:write',
  'product:read',
  'product:write',
];

export function AdminCategoriesPage() {
  const canWrite = useStaffAuthStore((state) =>
    state.hasPermission('category:write'),
  );

  return (
    <StaffProtectedRoute requiredPermission={CATEGORY_READ_PERMISSIONS}>
      <AdminLayout>
        <AdminCategoryManagement canWrite={canWrite} />
      </AdminLayout>
    </StaffProtectedRoute>
  );
}
