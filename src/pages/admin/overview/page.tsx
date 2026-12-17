import React from 'react';
import { AdminSalesReportView } from '../../../features/adminReport';
import { StaffProtectedRoute } from '../../../features/staffAuth/components/staffProtectedRoute';
import { AdminLayout } from '../adminLayout';

export const AdminOverviewPage: React.FC = () => {
  return (
    <StaffProtectedRoute requiredPermission="report:read">
      <AdminLayout>
        <AdminSalesReportView />
      </AdminLayout>
    </StaffProtectedRoute>
  );
};
