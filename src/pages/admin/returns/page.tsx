import React from 'react';
import { ReturnManagement } from '../../../features/adminReturn';
import { StaffProtectedRoute } from '../../../features/staffAuth/components/staffProtectedRoute';
import { AdminLayout } from '../adminLayout';

export const AdminReturnsPage: React.FC = () => {
  return (
    <StaffProtectedRoute requiredPermission={['return:read', 'return:write']}>
      <AdminLayout>
        <ReturnManagement />
      </AdminLayout>
    </StaffProtectedRoute>
  );
};
