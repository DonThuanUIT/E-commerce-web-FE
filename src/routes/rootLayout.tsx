import { Outlet, ScrollRestoration, useLocation } from 'react-router-dom';

/**
 * Root of every route. A new store page starts at the top and Back returns to the old place.
 * Pages that only change the query string pass `preventScrollReset`.
 */
export function RootLayout() {
  const isAdmin = useLocation().pathname.startsWith('/admin');
  return (
    <>
      <Outlet />
      {!isAdmin && <ScrollRestoration />}
    </>
  );
}
