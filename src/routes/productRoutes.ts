import type { RouteObject } from 'react-router-dom';
import ProductCatalogPage from '../pages/product/catalog/page';
import ProductDetailPage from '../pages/product/detail/page';

/**
 * Route definitions for product catalog browsing, category filtering (US-06/US-07),
 * and product detail pages (US-09).
 */
export const productRoutes: RouteObject[] = [
  { path: '/products', Component: ProductCatalogPage },
  { path: '/categories/:slug', Component: ProductCatalogPage },
  { path: '/products/:slug', Component: ProductDetailPage },
];
