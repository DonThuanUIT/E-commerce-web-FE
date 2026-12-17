import { CustomerProtectedRoute } from '../../../features/auth';
import { ReturnListView } from '../../../features/returns';
import { AccountLayout } from '../../../shared/layouts/AccountLayout';

const AccountReturnsPage = () => {
  return (
    <CustomerProtectedRoute>
      <AccountLayout>
        <ReturnListView />
      </AccountLayout>
    </CustomerProtectedRoute>
  );
};

export default AccountReturnsPage;
