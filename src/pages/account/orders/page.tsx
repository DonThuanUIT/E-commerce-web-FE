import { CustomerProtectedRoute } from '../../../features/auth';
import { OrderHistoryView } from '../../../features/order';
import { AccountLayout } from '../../../shared/layouts/AccountLayout';

const AccountOrdersPage = () => {
  return (
    <CustomerProtectedRoute>
      <AccountLayout>
        <OrderHistoryView />
      </AccountLayout>
    </CustomerProtectedRoute>
  );
};

export default AccountOrdersPage;
