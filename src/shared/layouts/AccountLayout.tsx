import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { CustomerLogoutButton } from '../../features/auth/components/customerLogoutButton';
import { customerTokenStorage } from '../../features/auth/utils/customerTokenStorage';
import { msg } from '../i18n/language.ts';
import { StorefrontLayout } from './StorefrontLayout';

interface AccountLayoutProps {
  children: React.ReactNode;
}

const ACCOUNT_NAV_ITEMS = [
  { label: msg('My profile'), to: '/account/profile' },
  { label: msg('Body measurements'), to: '/account/measurements' },
  { label: msg('Address book'), to: '/account/addresses' },
  { label: msg('Order history'), to: '/account/orders' },
  { label: msg('Returns & refunds'), to: '/account/returns' },
  { label: msg('Support requests'), to: '/account/support' },
  { label: msg('Wishlist'), to: '/account/wishlist' },
];

const ROW =
  'flex min-h-12 w-full cursor-pointer items-center text-left underline-offset-4 hover:underline';

/**
 * Customer account frame: a text menu beside the page. Below the `desk` breakpoint the menu
 * folds into one button that names the current section, so the page content comes first.
 */
export const AccountLayout: React.FC<AccountLayoutProps> = ({ children }) => {
  const customer = customerTokenStorage.getCustomerProfile();
  const { pathname } = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const current = ACCOUNT_NAV_ITEMS.find((item) =>
    pathname.startsWith(item.to),
  );

  return (
    <StorefrontLayout>
      <div className="shop-wrap grid gap-6 pt-4 pb-14 sm:pt-6 desk:grid-cols-[240px_minmax(0,1fr)] desk:items-start desk:gap-18 desk:pt-10 desk:pb-22">
        <nav aria-label={msg('My account')}>
          <div className="pb-4 max-desk:hidden">
            <p className="text-lg leading-[26px] font-medium wrap-anywhere">
              {customer?.fullName || msg('ATELIER customer')}
            </p>
            <p className="shop-sub wrap-anywhere">
              {customer?.email || msg('Signed in')}
            </p>
          </div>

          <button
            type="button"
            aria-expanded={menuOpen}
            aria-controls="account-menu"
            onClick={() => setMenuOpen((value) => !value)}
            className="flex h-13 w-full cursor-pointer items-center justify-between border border-field px-3.5 text-left desk:hidden"
          >
            {current?.label ?? msg('My account')}
            <ChevronDown
              className={`size-4 transition-transform duration-200 ${menuOpen ? 'rotate-180' : ''}`}
              strokeWidth={1.6}
              aria-hidden
            />
          </button>

          <div
            id="account-menu"
            className={`max-desk:border max-desk:border-t-0 max-desk:border-field max-desk:px-3.5 max-desk:py-1 desk:block desk:border-t desk:border-line ${
              menuOpen ? 'max-desk:animate-[shop-fade_200ms]' : 'hidden'
            }`}
          >
            <ul>
              {ACCOUNT_NAV_ITEMS.map((item) => (
                <li key={item.to}>
                  <NavLink
                    to={item.to}
                    onClick={() => setMenuOpen(false)}
                    className={({ isActive }) =>
                      `${ROW} ${isActive ? 'font-semibold' : ''}`
                    }
                  >
                    {item.label}
                  </NavLink>
                </li>
              ))}
            </ul>
            <div className="border-t border-line text-ink-soft">
              <Link to="/products" className={ROW}>
                {msg('Back to store')}
              </Link>
              <CustomerLogoutButton
                className={ROW}
                errorClassName="px-5 desk:px-0"
              />
            </div>
          </div>
        </nav>

        <main className="min-w-0">{children}</main>
      </div>
    </StorefrontLayout>
  );
};
