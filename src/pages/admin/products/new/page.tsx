import { ProductCreate } from '../../../../features/product';
import { AdminLayout } from '../../adminLayout';

/**
 * Composes the standalone creation screen with shared admin navigation.
 * @returns {React.JSX.Element} Product creation page within the admin shell.
 */
export function ProductCreateAdminPage() {
  return (
    <AdminLayout>
      <ProductCreate />
    </AdminLayout>
  );
}
