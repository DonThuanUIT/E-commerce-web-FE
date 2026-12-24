import { msg } from '../i18n/language.ts';
import React from 'react';
import { Link, NavLink } from 'react-router-dom';
import { CustomerLogoutButton } from '../../features/auth/components/customerLogoutButton';
import {
  ArrowLeft,
  Heart,
  MapPin,
  MessageSquare,
  Package,
  RotateCcw,
  Ruler,
  User,
} from 'lucide-react';
import { customerTokenStorage } from '../../features/auth/utils/customerTokenStorage';
import { StorefrontLayout } from './StorefrontLayout';

interface AccountLayoutProps {
  children: React.ReactNode;
  contentFirstOnMobile?: boolean;
}

const ACCOUNT_NAV_ITEMS = [
  { label: msg('My profile'), to: '/account/profile', icon: User },
  {
    label: msg('Body measurements'),
    to: '/account/measurements',
    icon: Ruler,
  },
  {
    label: msg('Address book'),
    to: '/account/addresses',
    icon: MapPin,
  },
  {
    label: msg('Order history'),
    to: '/account/orders',
    icon: Package,
  },
  {
    label: msg('Returns & refunds'),
    to: '/account/returns',
    icon: RotateCcw,
  },
  {
    label: msg('Support requests'),
    to: '/account/support',
    icon: MessageSquare,
  },
  {
    label: msg('Wishlist'),
    to: '/account/wishlist',
    icon: Heart,
  },
];

/**
 * Customer account pages: StorefrontLayout with the account sections on the left,
 * or above the content on small screens.
 */
export const AccountLayout: React.FC<AccountLayoutProps> = ({
  children,
  contentFirstOnMobile,
}) => {
  const customer = customerTokenStorage.getCustomerProfile();

  return (
    <StorefrontLayout>
      <div className="page-frame grid grid-cols-1 gap-10 py-8 lg:grid-cols-[232px_minmax(0,1fr)] lg:gap-16 lg:py-14">
        <aside className="min-w-0">
          <div className="lg:sticky lg:top-28">
            <div className="min-w-0 pb-4">
              <p className="truncate font-semibold">
                {customer?.fullName || msg('ATELIER customer')}
              </p>
              <p className="truncate text-sm text-ink-soft">
                {customer?.email || msg('Signed in')}
              </p>
            </div>

            <nav
              aria-label={msg('Account')}
              className="grid grid-cols-2 gap-x-4 border-t border-line pt-2 lg:grid-cols-1"
            >
              {ACCOUNT_NAV_ITEMS.map(({ label, to, icon: Icon }) => (
                <NavLink
                  key={to}
                  to={to}
                  className="flex min-h-11 items-center gap-3 text-[15px] leading-5 hover:text-wine aria-[current=page]:font-semibold aria-[current=page]:text-wine"
                >
                  <Icon
                    aria-hidden="true"
                    className="size-4.5 shrink-0"
                    strokeWidth={1.6}
                  />
                  <span>{label}</span>
                </NavLink>
              ))}
            </nav>

            <div className="mt-2 grid grid-cols-2 items-center gap-x-4 border-t border-line pt-2 text-[15px] lg:grid-cols-1">
              <Link
                to="/products"
                className="flex min-h-11 items-center gap-3 hover:text-wine"
              >
                <ArrowLeft
                  aria-hidden="true"
                  className="size-4.5"
                  strokeWidth={1.6}
                />
                <span>{msg('Back to store')}</span>
              </Link>
              <div>
                <CustomerLogoutButton className="flex w-full cursor-pointer items-center gap-3 text-left hover:text-wine" />
              </div>
            </div>
          </div>
        </aside>

        <main
          className={
            contentFirstOnMobile
              ? 'order-first min-w-0 lg:order-none'
              : 'min-w-0'
          }
        >
          {children}
        </main>
      </div>
    </StorefrontLayout>
  );
};
