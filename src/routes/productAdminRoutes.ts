import type { RouteObject } from 'react-router-dom';
import { lazyPage } from './lazyPage';
import { productAdminPaths } from '../features/product';

/** Admin catalog routes, registered separately from staff and public products. */
export const productAdminRoutes: RouteObject[] = [
  {
    path: productAdminPaths.list,
    ...lazyPage(
      async () =>
        (await import('../pages/admin/products/page')).ProductAdminPage,
    ),
  },
  {
    path: productAdminPaths.create,
    ...lazyPage(
      async () =>
        (await import('../pages/admin/products/new/page'))
          .ProductCreateAdminPage,
    ),
  },
];
