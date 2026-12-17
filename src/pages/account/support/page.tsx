import { CustomerProtectedRoute } from '../../../features/auth';
import { SupportTicketsView } from '../../../features/support';
import { AccountLayout } from '../../../shared/layouts/AccountLayout';

const AccountSupportPage = () => {
  return (
    <CustomerProtectedRoute>
      <AccountLayout contentFirstOnMobile>
        <SupportTicketsView />
      </AccountLayout>
    </CustomerProtectedRoute>
  );
};

export default AccountSupportPage;
