import type { RouteObject } from 'react-router-dom';
import MeasurementsPage from '../pages/account/measurements/page';

export const measurementRoutes: RouteObject[] = [
  { path: '/account/measurements', Component: MeasurementsPage },
];
