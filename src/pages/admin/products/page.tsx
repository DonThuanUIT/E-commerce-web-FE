import { ProductManagement } from '../../../features/product';
import { StaffProtectedRoute } from '../../../features/staffAuth/components/staffProtectedRoute';
import { AdminLayout } from '../adminLayout';

/**
 * Composes the catalog feature within the shared admin navigation and header.
 * @returns {React.JSX.Element} Admin Products page with the catalog entry shell.
 */
export function ProductAdminPage() {
  return (
    <StaffProtectedRoute requiredPermission={['product:read', 'product:write']}>
      <AdminLayout>
        <ProductManagement />
      </AdminLayout>
    </StaffProtectedRoute>
  );
}
