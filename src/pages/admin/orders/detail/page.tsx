import React from 'react';
import { AdminOrderDetailView } from '../../../../features/adminOrder';
import { StaffProtectedRoute } from '../../../../features/staffAuth/components/staffProtectedRoute';
import { AdminLayout } from '../../adminLayout';

export const AdminOrderDetailPage: React.FC = () => {
  return (
    <StaffProtectedRoute requiredPermission={['order:read', 'order:write']}>
      <AdminLayout>
        <AdminOrderDetailView />
      </AdminLayout>
    </StaffProtectedRoute>
  );
};
