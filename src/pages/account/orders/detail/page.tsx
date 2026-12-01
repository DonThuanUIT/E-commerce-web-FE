import { useParams } from 'react-router-dom';
import { CustomerProtectedRoute } from '../../../../features/auth';
import { CustomerOrderDetail } from '../../../../features/order';

export function AccountOrderDetailPage() {
  const { orderId } = useParams();
  return (
    <CustomerProtectedRoute>
      {orderId && <CustomerOrderDetail orderId={orderId} />}
    </CustomerProtectedRoute>
  );
}
