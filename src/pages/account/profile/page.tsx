import {
  CustomerProfile,
  CustomerProtectedRoute,
} from '../../../features/auth';
export default function ProfilePage() {
  return (
    <CustomerProtectedRoute>
      <CustomerProfile />
    </CustomerProtectedRoute>
  );
}
