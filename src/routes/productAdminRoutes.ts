import type { RouteObject } from 'react-router-dom';
import { ProductAdminPage } from '../pages/admin/products/page';

/** Admin catalog routes, registered separately from staff and public products. */
export const productAdminRoutes: RouteObject[] = [
  { path: '/admin/products', Component: ProductAdminPage },
];
