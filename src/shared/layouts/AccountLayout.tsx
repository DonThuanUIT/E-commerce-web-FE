import { LanguagePicker } from '../i18n/languagePicker';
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
 * Shared Customer Account Portal layout matching Stitch Screens 6, 7, 9.
 * Composes StorefrontLayout with a persistent left sidebar for account sections.
 */
export const AccountLayout: React.FC<AccountLayoutProps> = ({
  children,
  contentFirstOnMobile,
}) => {
  const customer = customerTokenStorage.getCustomerProfile();

  return (
    <StorefrontLayout>
      <div className="mx-auto max-w-[1440px] px-4 py-8 sm:px-6 lg:px-10">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Left Account Portal Sidebar */}
          <aside className="lg:col-span-3">
            <div className="sticky top-24 rounded-md border border-[#eaeaea] bg-white p-5">
              <div className="mb-4 border-b border-[#eaeaea] pb-4">
                <p className="text-[10px] font-semibold tracking-[0.08em] text-[#71717a] uppercase">
                  {msg('Customer area')}
                </p>
                <p className="mt-0.5 text-sm font-semibold text-black">
                  {msg('My account')}
                </p>
              </div>

              <div className="mb-5 flex items-center gap-3 border-b border-[#eaeaea] pb-4">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-black text-white">
                  <User className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-[#1a1c1c]">
                    {customer?.fullName || msg('ATELIER customer')}
                  </p>
                  <p className="truncate text-[11px] text-[#71717a]">
                    {customer?.email || msg('Signed in')}
                  </p>
                </div>
              </div>

              <nav className="space-y-1 text-xs font-medium">
                {ACCOUNT_NAV_ITEMS.map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      className={({ isActive }) =>
                        `flex items-center gap-2.5 rounded-md px-3.5 py-2.5 transition ${
                          isActive
                            ? 'bg-black text-white'
                            : 'text-[#333333] hover:bg-[#fafafa] hover:text-black'
                        }`
                      }
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      <span>{item.label}</span>
                    </NavLink>
                  );
                })}
              </nav>

              <div className="mt-5 space-y-2 border-t border-[#eaeaea] pt-4 text-xs">
                <Link
                  to="/products"
                  className="flex items-center gap-2 px-1 py-1 text-[#71717a] transition hover:text-black"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  <span>{msg('Back to store')}</span>
                </Link>
                <LanguagePicker />
                <CustomerLogoutButton className="flex w-full cursor-pointer items-center gap-2 rounded-md px-1 py-1 text-left text-rose-600 transition hover:text-rose-700" />
              </div>
            </div>
          </aside>

          {/* Main Account Panel */}
          <main
            className={
              contentFirstOnMobile
                ? 'order-first lg:order-none lg:col-span-9'
                : 'lg:col-span-9'
            }
          >
            {children}
          </main>
        </div>
      </div>
    </StorefrontLayout>
  );
};
