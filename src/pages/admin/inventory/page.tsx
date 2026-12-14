import { InventoryView } from '../../../features/inventory';
import { StaffProtectedRoute } from '../../../features/staffAuth/components/staffProtectedRoute';
import { AdminLayout } from '../adminLayout';

export function InventoryPage() {
  return (
    <StaffProtectedRoute
      requiredPermission={['inventory:read', 'inventory:write']}
    >
      <AdminLayout>
        <InventoryView />
      </AdminLayout>
    </StaffProtectedRoute>
  );
}
