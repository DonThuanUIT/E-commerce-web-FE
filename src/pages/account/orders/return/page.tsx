import { useParams } from 'react-router-dom';
import { CustomerProtectedRoute } from '../../../../features/auth';
import { ReturnRequest } from '../../../../features/returns';

export function AccountOrderReturnPage() {
  const { orderId } = useParams();
  return (
    <CustomerProtectedRoute>
      {orderId && <ReturnRequest orderId={orderId} />}
    </CustomerProtectedRoute>
  );
}
