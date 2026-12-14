import { MeasurementForm } from '../../../features/measurements/components/measurementForm';
import { CustomerProtectedRoute } from '../../../features/auth';
import { AccountLayout } from '../../../shared/layouts/AccountLayout';

const MeasurementsPage = () => {
  return (
    <CustomerProtectedRoute>
      <AccountLayout contentFirstOnMobile>
        <MeasurementForm />
      </AccountLayout>
    </CustomerProtectedRoute>
  );
};

export default MeasurementsPage;
