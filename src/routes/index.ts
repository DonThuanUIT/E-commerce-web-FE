import { createBrowserRouter } from 'react-router-dom';
import { measurementRoutes } from './measurementRoutes';
import { addressRoutes } from './addressRoutes';
import { auditLogRoutes } from './auditLogRoutes';
import { authRoutes } from './authRoutes';
import { cartRoutes } from './cartRoutes';
import { checkoutRoutes } from './checkoutRoutes';
import { homeRoutes } from './homeRoutes';
import { orderRoutes } from './orderRoutes';
import { productAdminRoutes } from './productAdminRoutes';
import { productRoutes } from './productRoutes';
import { returnRoutes } from './returnRoutes';
import { staffRoutes } from './staffRoutes';
import { supportRoutes } from './supportRoutes';
import { wishlistRoutes } from './wishlistRoutes';

/**
 * Shared browser-history router composing all application routes.
 */
export const router = createBrowserRouter([
  ...homeRoutes,
  ...authRoutes,
  ...addressRoutes,
  ...measurementRoutes,
  ...productRoutes,
  ...productAdminRoutes,
  ...cartRoutes,
  ...checkoutRoutes,
  ...orderRoutes,
  ...returnRoutes,
  ...supportRoutes,
  ...wishlistRoutes,
  ...staffRoutes,
  ...auditLogRoutes,
]);
