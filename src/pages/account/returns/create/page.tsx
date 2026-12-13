import { CustomerProtectedRoute } from '../../../../features/auth';
import { CreateReturnForm } from '../../../../features/returns';
import { AccountLayout } from '../../../../shared/layouts/AccountLayout';

const CreateReturnPage = () => {
  return (
    <CustomerProtectedRoute>
      <AccountLayout>
        <CreateReturnForm />
      </AccountLayout>
    </CustomerProtectedRoute>
  );
};

export default CreateReturnPage;
