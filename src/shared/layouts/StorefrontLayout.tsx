import React from 'react';
import { StorefrontFooter } from './storefrontFooter';
import {
  StorefrontHeader,
  type StorefrontHeaderVariant,
} from './storefrontHeader';

interface StorefrontLayoutProps {
  children: React.ReactNode;
  /**
   * `overlay` puts the header on top of the first section, a dark or shaded photo. Mark every
   * full-width photo on that page with `data-header-photo`, so the header stays see-through
   * over it and turns white elsewhere. `checkout` shows a short header and no footer.
   */
  header?: StorefrontHeaderVariant;
}

/** Shell of every customer page: header, page content and footer. */
export const StorefrontLayout: React.FC<StorefrontLayoutProps> = ({
  children,
  header = 'default',
}) => {
  return (
    <div className="storefront-theme relative flex min-h-screen flex-col">
      <StorefrontHeader variant={header} />
      <div className="flex-1">{children}</div>
      {header !== 'checkout' && <StorefrontFooter />}
    </div>
  );
};
