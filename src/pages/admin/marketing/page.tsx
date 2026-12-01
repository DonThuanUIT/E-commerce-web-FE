import { CouponManagement } from '../../../features/coupon';
import {
  StaffProtectedRoute,
  useStaffAuthStore,
} from '../../../features/staffAuth';
import { AdminLayout } from '../adminLayout';

export function CouponAdminPage() {
  const staffId = useStaffAuthStore((state) => state.staff?.id);

  return (
    <StaffProtectedRoute requiredPermission="coupon:write">
      <AdminLayout>
        {staffId && <CouponManagement key={staffId} staffId={staffId} />}
      </AdminLayout>
    </StaffProtectedRoute>
  );
}
