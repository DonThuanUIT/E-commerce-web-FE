import type { RouteObject } from 'react-router-dom';
import { lazyPage } from './lazyPage';

export const measurementRoutes: RouteObject[] = [
  {
    path: '/account/measurements',
    ...lazyPage(
      async () => (await import('../pages/account/measurements/page')).default,
    ),
  },
];
