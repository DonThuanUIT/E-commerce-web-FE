import React from 'react';
import { AdminCustomerDetailView } from '../../../../features/adminCustomer';
import { StaffProtectedRoute } from '../../../../features/staffAuth/components/staffProtectedRoute';
import { AdminLayout } from '../../adminLayout';

export const AdminCustomerDetailPage: React.FC = () => {
  return (
    <StaffProtectedRoute requiredPermission="customer:read">
      <AdminLayout>
        <AdminCustomerDetailView />
      </AdminLayout>
    </StaffProtectedRoute>
  );
};
