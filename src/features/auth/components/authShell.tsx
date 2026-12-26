import type { ReactNode } from 'react';
import { StorefrontLayout } from '../../../shared/layouts/StorefrontLayout';

interface AuthShellProps {
  title: ReactNode;
  children: ReactNode;
  /** Second half of the page, such as the invitation to create an account. */
  aside?: ReactNode;
}

/**
 * Frame for sign-in, registration, password recovery and email verification: the storefront
 * header and footer, a page title, and one or two 440px columns.
 */
export function AuthShell({ title, children, aside }: AuthShellProps) {
  return (
    <StorefrontLayout>
      <main className="shop-wrap shop-page min-h-[440px]">
        <h1 className="shop-h1 shop-title">{title}</h1>
        {aside ? (
          <div className="grid pt-8 desk:grid-cols-2 desk:pt-10">
            <section className="min-w-0 border-b border-line pb-10 desk:border-r desk:border-b-0 desk:pr-22 desk:pb-0">
              <div className="sm:max-w-[440px]">{children}</div>
            </section>
            <section className="min-w-0 pt-8 desk:pt-0 desk:pl-22">
              <div className="sm:max-w-[440px]">{aside}</div>
            </section>
          </div>
        ) : (
          <div className="pt-6 sm:max-w-[440px] sm:pt-8">{children}</div>
        )}
      </main>
    </StorefrontLayout>
  );
}
