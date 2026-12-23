import { Navigate } from 'react-router-dom';
import { StaffProtectedRoute } from '../../../features/staffAuth/components/staffProtectedRoute';
import { useStaffAuthStore } from '../../../features/staffAuth/stores/useStaffAuthStore';
import { getDefaultAdminRoute } from '../../../features/staffAuth/utils/rbacNavigation';

/** Sends `/admin` to the first section the signed-in staff member may open. */
export default function AdminIndexPage() {
  const permissions = useStaffAuthStore((state) => state.staff?.permissions);
  return (
    <StaffProtectedRoute>
      <Navigate to={getDefaultAdminRoute(permissions)} replace />
    </StaffProtectedRoute>
  );
}
