import { AddressBook } from '../../../features/address';
import { CustomerProtectedRoute } from '../../../features/auth';
import { AccountLayout } from '../../../shared/layouts/AccountLayout';

const AddressesPage = () => {
  return (
    <CustomerProtectedRoute>
      <AccountLayout>
        <AddressBook />
      </AccountLayout>
    </CustomerProtectedRoute>
  );
};

export default AddressesPage;
