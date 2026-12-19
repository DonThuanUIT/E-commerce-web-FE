import {
  StaffProtectedRoute,
  useStaffAuthStore,
} from '../../../features/staffAuth';
import { SystemSettingsManagement } from '../../../features/systemSettings';
import { AdminLayout } from '../adminLayout';

/**
 * `/admin/settings` route: store shipping, return and payment settings (US-40).
 * Requires `settings:read` or `settings:write`; editing requires `settings:write`.
 *
 * @returns {JSX.Element} The protected settings page.
 */
export function AdminSettingsPage() {
  const canWrite = useStaffAuthStore((state) =>
    state.hasPermission('settings:write'),
  );

  return (
    <StaffProtectedRoute
      requiredPermission={['settings:read', 'settings:write']}
    >
      <AdminLayout>
        <SystemSettingsManagement canWrite={canWrite} />
      </AdminLayout>
    </StaffProtectedRoute>
  );
}
