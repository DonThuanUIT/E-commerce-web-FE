import React, { useSyncExternalStore } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { customerTokenStorage } from '../utils/customerTokenStorage';

interface CustomerProtectedRouteProps {
  children: React.ReactNode;
}

/**
 * Route guard ensuring the visitor has an active customer access token.
 * Redirects unauthenticated visitors to `/auth/login?redirect=...`, including when
 * the session turns out to be expired while the page is open.
 */
export const CustomerProtectedRoute: React.FC<CustomerProtectedRouteProps> = ({
  children,
}) => {
  const location = useLocation();
  const token = useSyncExternalStore(
    customerTokenStorage.subscribeToExpiry,
    customerTokenStorage.getAccessToken,
  );

  if (!token) {
    const redirectTarget = `${location.pathname}${location.search}`;
    return (
      <Navigate
        to={`/auth/login?redirect=${encodeURIComponent(redirectTarget)}`}
        replace
      />
    );
  }

  return <>{children}</>;
};
