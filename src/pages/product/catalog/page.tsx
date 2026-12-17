import React from 'react';
import { ProductCatalog } from '../../../features/catalog';
import { StorefrontLayout } from '../../../shared/layouts/StorefrontLayout';

/**
 * Product Catalog & Filtered Browsing Page implementing US-06 and US-07.
 */
const ProductCatalogPage: React.FC = () => {
  return (
    <StorefrontLayout>
      <ProductCatalog />
    </StorefrontLayout>
  );
};

export default ProductCatalogPage;
