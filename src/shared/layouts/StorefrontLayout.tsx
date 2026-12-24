import { LanguagePicker } from '../i18n/languagePicker';
import { msg } from '../i18n/language.ts';
import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { CustomerLogoutButton } from '../../features/auth/components/customerLogoutButton';
import {
  ArrowLeft,
  Heart,
  MapPin,
  Menu,
  Package,
  RotateCcw,
  Ruler,
  Search,
  ShoppingBag,
  User,
  X,
} from 'lucide-react';
import { useCategoryTree } from '../../features/catalog/hooks/useCatalog';
import { useCart } from '../../features/cart/hooks/useCart';
import { customerTokenStorage } from '../../features/auth/utils/customerTokenStorage';
import { MeasurementTape } from '../../features/measurements';
import { StorefrontFooter } from './storefrontFooter';

interface StorefrontLayoutProps {
  children: React.ReactNode;
  /** `checkout` keeps only the logo, the language picker and a way back to the cart. */
  variant?: 'full' | 'checkout';
}

const ACCOUNT_LINKS = [
  { label: msg('My profile'), to: '/account/profile', icon: User },
  { label: msg('Body measurements'), to: '/account/measurements', icon: Ruler },
  { label: msg('Address book'), to: '/account/addresses', icon: MapPin },
  { label: msg('Order history'), to: '/account/orders', icon: Package },
  { label: msg('Returns & refunds'), to: '/account/returns', icon: RotateCcw },
  { label: msg('Wishlist'), to: '/account/wishlist', icon: Heart },
];

const LOGO_CLASS =
  'inline-flex min-h-11 items-center text-[21px] font-[650] tracking-[-0.03em] text-ink font-stretch-expanded lg:text-[25px]';
const SEARCH_CLASS =
  'relative flex h-11 items-center rounded-xs border border-transparent bg-mist-light focus-within:border-wine focus-within:bg-white';
const SEARCH_INPUT_CLASS =
  'h-full w-full min-w-0 bg-transparent pr-3 pl-10 text-sm text-ink placeholder:text-ink-soft focus:outline-none';

/**
 * Shared customer storefront shell: measuring tape, sticky navigation with
 * search, account menu and cart badge, the page itself and the footer.
 *
 * @param {StorefrontLayoutProps} props - Page content and header variant.
 * @returns {React.JSX.Element} Page inside the storefront theme.
 */
export const StorefrontLayout: React.FC<StorefrontLayoutProps> = ({
  children,
  variant = 'full',
}) => {
  const navigate = useNavigate();

  const [searchQuery, setSearchQuery] = useState('');
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isAccountMenuOpen, setIsAccountMenuOpen] = useState(false);

  const isAuthenticated = Boolean(customerTokenStorage.getAccessToken());
  const customer = customerTokenStorage.getCustomerProfile();
  const { data: categoryTree = [] } = useCategoryTree();
  const { itemCount: cartItemCount } = useCart();

  const headerNavLinks = [
    { label: msg('All products'), to: '/products' },
    ...categoryTree.slice(0, 4).map((cat) => ({
      label: cat.name,
      to: `/categories/${cat.slug}`,
    })),
    { label: msg('Track order'), to: '/track-order' },
  ];

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = searchQuery.trim();
    setIsMobileMenuOpen(false);
    if (trimmed) {
      navigate(`/products?q=${encodeURIComponent(trimmed)}`);
    } else {
      navigate('/products');
    }
  };

  if (variant === 'checkout') {
    return (
      <div className="storefront-theme flex min-h-screen flex-col">
        <header className="border-b border-line bg-white">
          <div className="page-frame flex h-15 items-center justify-between gap-3 lg:h-19">
            <Link to="/" className={LOGO_CLASS}>
              ATELIER
            </Link>
            <div className="flex items-center gap-3 lg:gap-6">
              <Link
                to="/cart"
                className="inline-flex min-h-11 items-center gap-2 text-[15px] font-medium hover:text-wine"
              >
                <ArrowLeft aria-hidden="true" className="size-4.5" />
                {msg('Back to cart')}
              </Link>
              <LanguagePicker />
            </div>
          </div>
        </header>
        <div className="flex-1">{children}</div>
      </div>
    );
  }

  return (
    <div className="storefront-theme flex min-h-screen flex-col">
      <MeasurementTape />
      <header className="sticky top-0 z-40 bg-white">
        <div className="mx-auto flex h-15 w-full max-w-[1440px] items-center justify-between gap-2 px-2 sm:px-5 lg:h-19 lg:px-10">
          <div className="flex min-w-0 items-center gap-1 xl:gap-8">
            <button
              type="button"
              onClick={() => setIsMobileMenuOpen((prev) => !prev)}
              aria-label={
                isMobileMenuOpen ? msg('Close menu') : msg('Open menu')
              }
              aria-expanded={isMobileMenuOpen}
              className="btn-icon xl:hidden"
            >
              {isMobileMenuOpen ? (
                <X aria-hidden="true" className="size-5.5" strokeWidth={1.6} />
              ) : (
                <Menu
                  aria-hidden="true"
                  className="size-5.5"
                  strokeWidth={1.6}
                />
              )}
            </button>

            <Link to="/" className={LOGO_CLASS}>
              ATELIER
            </Link>

            <nav
              aria-label={msg('Main navigation')}
              className="hidden items-center gap-1 xl:flex"
            >
              {headerNavLinks.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className="group flex h-11 items-center px-2.5 text-[15px] font-medium whitespace-nowrap"
                >
                  <span className="border-b-2 border-transparent py-1 group-hover:border-line-muted group-aria-[current=page]:border-wine">
                    {item.label}
                  </span>
                </NavLink>
              ))}
            </nav>
          </div>

          <div className="flex min-w-0 items-center gap-0.5">
            <form
              onSubmit={handleSearchSubmit}
              role="search"
              className={`${SEARCH_CLASS} mr-2 hidden w-56 min-w-0 shrink md:flex`}
            >
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute left-3 size-4.5"
                strokeWidth={1.6}
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={msg('Search products...')}
                aria-label={msg('Search products')}
                className={SEARCH_INPUT_CLASS}
              />
            </form>
            <div className="mr-1 hidden xl:block">
              <LanguagePicker />
            </div>

            <Link
              to="/account/wishlist"
              title={msg('Wishlist')}
              aria-label={msg('Wishlist')}
              className="btn-icon"
            >
              <Heart
                aria-hidden="true"
                className="size-5.5"
                strokeWidth={1.6}
              />
            </Link>

            {isAuthenticated ? (
              <div className="relative">
                <button
                  type="button"
                  aria-label={msg('Account')}
                  aria-expanded={isAccountMenuOpen}
                  onClick={() => setIsAccountMenuOpen((prev) => !prev)}
                  className="btn-icon"
                >
                  <User
                    aria-hidden="true"
                    className="size-5.5"
                    strokeWidth={1.6}
                  />
                </button>

                {isAccountMenuOpen && (
                  <div
                    onMouseLeave={() => setIsAccountMenuOpen(false)}
                    className="absolute right-0 mt-2 max-h-[calc(100dvh-6rem)] w-66 overflow-y-auto bg-white py-2.5 shadow-[0_16px_48px_rgb(36_18_26/0.16)]"
                  >
                    <div className="px-5 pt-2.5 pb-3 text-sm text-ink-soft">
                      <p className="truncate font-semibold text-ink">
                        {customer?.fullName || msg('ATELIER customer')}
                      </p>
                      <p className="truncate">{customer?.email}</p>
                    </div>
                    {ACCOUNT_LINKS.map(({ label, to, icon: Icon }) => (
                      <Link
                        key={to}
                        to={to}
                        onClick={() => setIsAccountMenuOpen(false)}
                        className="flex min-h-11 items-center gap-3 px-5 text-[15px] hover:bg-mist-light"
                      >
                        <Icon
                          aria-hidden="true"
                          className="size-4.5"
                          strokeWidth={1.6}
                        />
                        <span>{label}</span>
                      </Link>
                    ))}
                    <CustomerLogoutButton className="flex w-full cursor-pointer items-center gap-3 px-5 text-left text-[15px] hover:bg-mist-light" />
                  </div>
                )}
              </div>
            ) : (
              <Link
                to="/auth/login"
                className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center gap-2 rounded-xs px-2 text-[15px] font-medium whitespace-nowrap hover:bg-mist-light"
              >
                <User
                  aria-hidden="true"
                  className="size-5.5"
                  strokeWidth={1.6}
                />
                <span className="sr-only sm:not-sr-only">{msg('Sign in')}</span>
              </Link>
            )}

            <Link
              to="/cart"
              title={msg('Shopping cart')}
              aria-label={
                cartItemCount > 0
                  ? msg('Shopping cart, {0} items', cartItemCount)
                  : msg('Shopping cart')
              }
              className="btn-icon"
            >
              <ShoppingBag
                aria-hidden="true"
                className="size-5.5"
                strokeWidth={1.6}
              />
              {cartItemCount > 0 && (
                <span
                  aria-hidden="true"
                  className="absolute top-[3px] right-px h-[19px] min-w-[19px] rounded-full bg-wine px-[5px] text-center text-xs leading-[19px] font-semibold text-white"
                >
                  {cartItemCount > 99 ? '99+' : cartItemCount}
                </span>
              )}
            </Link>
          </div>
        </div>

        {isMobileMenuOpen && (
          <div className="absolute inset-x-0 top-full max-h-[calc(100dvh-3.75rem)] overflow-y-auto bg-white px-5 pt-4 pb-7 shadow-[0_16px_48px_rgb(36_18_26/0.16)] xl:hidden">
            <form
              onSubmit={handleSearchSubmit}
              role="search"
              className={`${SEARCH_CLASS} mb-3 md:hidden`}
            >
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute left-3 size-4.5"
                strokeWidth={1.6}
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={msg('Search products...')}
                aria-label={msg('Search products')}
                className={SEARCH_INPUT_CLASS}
              />
            </form>
            <nav aria-label={msg('Main navigation')}>
              {headerNavLinks.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="type-h3 flex min-h-13 items-center aria-[current=page]:text-wine"
                >
                  {item.label}
                </NavLink>
              ))}
              <div className="mt-2.5 grid grid-cols-2 gap-x-4 border-t border-line pt-3 text-[15px]">
                <Link
                  to="/cart"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="flex min-h-11 items-center"
                >
                  {msg('Shopping cart')}
                </Link>
                <Link
                  to="/account/measurements"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="flex min-h-11 items-center"
                >
                  {msg('Body measurements')}
                </Link>
                <Link
                  to="/support"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="flex min-h-11 items-center"
                >
                  {msg('Contact support')}
                </Link>
              </div>
            </nav>
            <div className="mt-3">
              <LanguagePicker />
            </div>
          </div>
        )}
      </header>

      <div className="flex-1">{children}</div>

      <StorefrontFooter />
    </div>
  );
};
