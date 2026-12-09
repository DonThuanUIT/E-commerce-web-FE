import { WishlistGrid } from '../../../features/wishlist';
import { CustomerProtectedRoute } from '../../../features/auth';
import { AccountLayout } from '../../../shared/layouts/AccountLayout';

const WishlistPage = () => {
  return (
    <CustomerProtectedRoute>
      <AccountLayout>
        <WishlistGrid />
      </AccountLayout>
    </CustomerProtectedRoute>
  );
};

export default WishlistPage;
