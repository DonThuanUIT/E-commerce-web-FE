import { RouteLoading } from './routeLoading';
import type { RouteObject } from 'react-router-dom';

export const measurementRoutes: RouteObject[] = [
  {
    path: '/account/measurements',
    HydrateFallback: RouteLoading,
    lazy: {
      Component: async () =>
        (await import('../pages/account/measurements/page')).default,
    },
  },
];
