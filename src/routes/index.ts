import { createBrowserRouter } from 'react-router-dom';
import { addressRoutes } from './addressRoutes';
import { auditLogRoutes } from './auditLogRoutes';
import { authRoutes } from './authRoutes';
import { cartRoutes } from './cartRoutes';
import { homeRoutes } from './homeRoutes';
import { productRoutes } from './productRoutes';
import { staffRoutes } from './staffRoutes';
import { wishlistRoutes } from './wishlistRoutes';

/**
 * Shared browser-history router composing all application routes.
 */
export const router = createBrowserRouter([
  ...homeRoutes,
  ...authRoutes,
  ...addressRoutes,
  ...productRoutes,
  ...cartRoutes,
  ...wishlistRoutes,
  ...staffRoutes,
  ...auditLogRoutes,
]);
