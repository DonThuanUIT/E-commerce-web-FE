import type { RouteObject } from 'react-router-dom';
import { ProductAdminPage } from '../pages/admin/products/page';
import { ProductCreateAdminPage } from '../pages/admin/products/new/page';
import { productAdminPaths } from '../features/product';

/** Admin catalog routes, registered separately from staff and public products. */
export const productAdminRoutes: RouteObject[] = [
  { path: productAdminPaths.list, Component: ProductAdminPage },
  { path: productAdminPaths.create, Component: ProductCreateAdminPage },
];
