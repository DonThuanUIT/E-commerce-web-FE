import { AdminBannerManagement } from '../../../features/adminBanner';
import {
  StaffProtectedRoute,
  useStaffAuthStore,
} from '../../../features/staffAuth';
import { AdminLayout } from '../adminLayout';

export function AdminBannersPage() {
  const canWrite = useStaffAuthStore((state) =>
    state.hasPermission('banner:write'),
  );

  return (
    <StaffProtectedRoute requiredPermission={['banner:read', 'banner:write']}>
      <AdminLayout>
        <AdminBannerManagement canWrite={canWrite} />
      </AdminLayout>
    </StaffProtectedRoute>
  );
}
