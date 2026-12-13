import { CustomerProtectedRoute } from '../../../../features/auth';
import { OrderDetailView } from '../../../../features/order';
import { AccountLayout } from '../../../../shared/layouts/AccountLayout';

const AccountOrderDetailPage = () => {
  return (
    <CustomerProtectedRoute>
      <AccountLayout>
        <OrderDetailView />
      </AccountLayout>
    </CustomerProtectedRoute>
  );
};

export default AccountOrderDetailPage;
