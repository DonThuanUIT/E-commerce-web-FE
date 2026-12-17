import { ProductCreate } from '../../../../features/product';
import { StaffProtectedRoute } from '../../../../features/staffAuth/components/staffProtectedRoute';
import { AdminLayout } from '../../adminLayout';

/**
 * Composes the standalone creation screen with shared admin navigation.
 * @returns {React.JSX.Element} Product creation page within the admin shell.
 */
export function ProductCreateAdminPage() {
  return (
    <StaffProtectedRoute requiredPermission="product:write">
      <AdminLayout>
        <ProductCreate />
      </AdminLayout>
    </StaffProtectedRoute>
  );
}
