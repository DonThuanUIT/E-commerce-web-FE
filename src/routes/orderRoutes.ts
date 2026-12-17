import React from 'react';
import { Navigate, type RouteObject } from 'react-router-dom';
import AccountOrderDetailPage from '../pages/account/orders/detail/page';
import AccountOrdersPage from '../pages/account/orders/page';
import ShipmentTrackingPage from '../pages/tracking/page';

/**
 * Registers customer order management and public shipment tracking routes.
 */
export const orderRoutes: RouteObject[] = [
  { path: '/account/orders', Component: AccountOrdersPage },
  { path: '/account/orders/:orderId', Component: AccountOrderDetailPage },
  { path: '/track-order', Component: ShipmentTrackingPage },
  { path: '/track-order/:trackingCode', Component: ShipmentTrackingPage },
  {
    path: '/tracking',
    element: React.createElement(Navigate, {
      to: '/track-order',
      replace: true,
    }),
  },
];
