import { CustomerProtectedRoute } from '../../../features/auth';
import { OrderHistory } from '../../../features/order';

export function AccountOrdersPage() {
  return (
    <CustomerProtectedRoute>
      <OrderHistory />
    </CustomerProtectedRoute>
  );
}
