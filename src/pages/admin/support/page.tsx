import React from 'react';
import { SupportManagement } from '../../../features/adminSupport';
import { StaffProtectedRoute } from '../../../features/staffAuth/components/staffProtectedRoute';
import { AdminLayout } from '../adminLayout';

export const AdminSupportPage: React.FC = () => {
  return (
    <StaffProtectedRoute requiredPermission={['support:read', 'support:write']}>
      <AdminLayout>
        <SupportManagement />
      </AdminLayout>
    </StaffProtectedRoute>
  );
};
