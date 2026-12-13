import React from 'react';
import { AdminCustomerManagement } from '../../../features/adminCustomer';
import { StaffProtectedRoute } from '../../../features/staffAuth/components/staffProtectedRoute';
import { AdminLayout } from '../adminLayout';

export const AdminCustomersPage: React.FC = () => {
  return (
    <StaffProtectedRoute requiredPermission="customer:read">
      <AdminLayout>
        <AdminCustomerManagement />
      </AdminLayout>
    </StaffProtectedRoute>
  );
};
