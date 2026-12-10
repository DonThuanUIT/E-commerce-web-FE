import React from 'react';
import { AdminOrderManagement } from '../../../features/adminOrder';
import { StaffProtectedRoute } from '../../../features/staffAuth/components/staffProtectedRoute';
import { AdminLayout } from '../adminLayout';

export const AdminOrdersPage: React.FC = () => {
  return (
    <StaffProtectedRoute requiredPermission={['order:read', 'order:write']}>
      <AdminLayout>
        <AdminOrderManagement />
      </AdminLayout>
    </StaffProtectedRoute>
  );
};
