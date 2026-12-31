import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  ChevronLeft,
  Heart,
  Menu,
  Search,
  ShoppingBag,
  User,
} from 'lucide-react';
import { CustomerLogoutButton } from '../../features/auth/components/customerLogoutButton';
import { customerTokenStorage } from '../../features/auth/utils/customerTokenStorage';
import { useCart } from '../../features/cart/hooks/useCart';
import { CategoryMenu } from '../../features/catalog/components/categoryMenu';
import { useCategoryTree } from '../../features/catalog/hooks/useCatalog';
import { categoryLabel } from '../i18n/labels.ts';
import { msg } from '../i18n/language.ts';
import { LanguageMenu } from '../i18n/languageMenu';
import { bump } from '../utils/motion.ts';

/**
 * `overlay` is see-through while a `data-header-photo` section is behind it; `checkout` only
 * leads back to the cart.
 */
export type StorefrontHeaderVariant = 'default' | 'overlay' | 'checkout';

const ACCOUNT_LINKS = [
  { label: msg('My profile'), to: '/account/profile' },
  { label: msg('Body measurements'), to: '/account/measurements' },
  { label: msg('Address book'), to: '/account/addresses' },
  { label: msg('Order history'), to: '/account/orders' },
  { label: msg('Returns & refunds'), to: '/account/returns' },
  { label: msg('Customer support'), to: '/account/support' },
  { label: msg('Wishlist'), to: '/account/wishlist' },
];

const ICON = { className: 'size-6', strokeWidth: 1.6, 'aria-hidden': true };

/** Whether the middle of the header is over a section marked `data-header-photo`. */
function useOverPhoto(enabled: boolean): boolean {
  // An overlay page opens with a photo at the top.
  const [overPhoto, setOverPhoto] = useState(true);

  useEffect(() => {
    if (!enabled) return;
    const update = () => {
      const line = window.innerWidth >= 961 ? 36 : 28;
      setOverPhoto(
        [...document.querySelectorAll('[data-header-photo]')].some(
          (section) => {
            const { top, bottom } = section.getBoundingClientRect();
            return top <= line && bottom > line;
          },
        ),
      );
    };
    update();
    window.addEventListener('scroll', update, { passive: true });
    // Content that loads late moves the sections without a scroll.
    const observer = new ResizeObserver(update);
    observer.observe(document.body);
    return () => {
      window.removeEventListener('scroll', update);
      observer.disconnect();
    };
  }, [enabled]);

  return enabled && overPhoto;
}

/** Storefront header: brand, category links, search, wishlist, account menu and cart. */
export function StorefrontHeader({
  variant = 'default',
}: {
  variant?: StorefrontHeaderVariant;
}) {
  if (variant === 'checkout') {
    return (
      <header className="bg-white">
        <div className="shop-wrap flex h-14 items-center justify-between gap-3 desk:h-18">
          <Brand />
          <div className="flex items-center gap-3 desk:gap-5">
            <Link
              to="/cart"
              className="inline-flex min-h-11 items-center gap-1.5 underline-offset-4 min-[375px]:whitespace-nowrap hover:underline"
            >
              <ChevronLeft className="size-4" strokeWidth={1.6} aria-hidden />
              {msg('Back to cart')}
            </Link>
            <LanguageMenu className="-mr-2.5 hover:bg-ground" />
          </div>
        </div>
      </header>
    );
  }
  return <FullHeader overlay={variant === 'overlay'} />;
}

function Brand() {
  return (
    <Link
      to="/"
      className="inline-flex min-h-11 items-center text-[21px] leading-7 font-bold tracking-[-0.01em] desk:text-2xl"
    >
      ATELIER
    </Link>
  );
}

function FullHeader({ overlay }: { overlay: boolean }) {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [menu, setMenu] = useState<'menu' | 'search' | null>(null);
  const [accountOpen, setAccountOpen] = useState(false);
  const account = useRef<HTMLDivElement>(null);
  const accountButton = useRef<HTMLButtonElement>(null);

  const isAuthenticated = Boolean(customerTokenStorage.getAccessToken());
  const customer = customerTokenStorage.getCustomerProfile();
  const { data: categoryTree = [] } = useCategoryTree();
  const { itemCount: cartItemCount, isLoading: cartLoading } = useCart();
  const badge = useRef<HTMLSpanElement>(null);
  const lastCount = useRef<number | null>(null);
  useEffect(() => {
    if (cartLoading) return;
    if (lastCount.current !== null && cartItemCount > lastCount.current)
      bump(badge.current);
    lastCount.current = cartItemCount;
  }, [cartItemCount, cartLoading]);

  const navLinks = [
    { label: msg('All products'), to: '/products', extra: false },
    ...categoryTree.slice(0, 4).map((category) => ({
      label: categoryLabel(category.name),
      to: `/categories/${category.slug}`,
      extra: false,
    })),
    // The menu has this link too, for windows with no room for it here.
    { label: msg('Track order'), to: '/track-order', extra: true },
  ];

  useEffect(() => {
    if (!accountOpen) return;
    const onPointerDown = (event: PointerEvent) => {
      if (
        event.target instanceof Node &&
        !account.current?.contains(event.target)
      )
        setAccountOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      setAccountOpen(false);
      accountButton.current?.focus();
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [accountOpen]);

  const closeAccount = () => setAccountOpen(false);

  const handleSearchSubmit = (event: FormEvent) => {
    event.preventDefault();
    const trimmed = searchQuery.trim();
    navigate(
      trimmed ? `/products?q=${encodeURIComponent(trimmed)}` : '/products',
    );
  };

  const onPhoto = useOverPhoto(overlay);
  const buttonHover = onPhoto ? 'hover:bg-white/20' : '';
  const iconButton = `shop-icon-btn relative ${buttonHover}`;

  return (
    <header
      className={`shop-header top-0 z-20 transition-colors duration-250 ${overlay ? 'fixed inset-x-0' : 'sticky'} ${
        onPhoto ? 'text-white' : ''
      }`}
    >
      <div
        // The shade over a photo is a layer of its own, because gradients cannot fade.
        className={`isolate transition-colors duration-250 before:absolute before:inset-0 before:-z-10 before:bg-linear-to-b before:from-black/55 before:to-transparent before:transition-opacity before:duration-250 ${
          onPhoto ? '' : 'bg-white before:opacity-0'
        }`}
      >
        <div className="shop-wrap flex h-14 items-center justify-between gap-3 desk:h-18 desk:gap-4 xl:gap-6">
          <Brand />

          <nav
            aria-label={msg('Main navigation')}
            // Links with no room wrap to a second row that is cut off. The category menu has them
            // too. Keyboard focus scrolls that row into view, and leaving it scrolls back.
            onBlur={(event) => {
              event.currentTarget.scrollTop = 0;
            }}
            className="-ml-2 hidden h-11 min-w-0 flex-wrap overflow-hidden desk:flex xl:-ml-2.5 xl:shrink-0"
          >
            {navLinks.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end
                className={({ isActive }) =>
                  `relative inline-flex min-h-11 items-center ${item.extra ? 'max-[1199px]:hidden' : ''} px-2 text-[13px] whitespace-nowrap uppercase focus-visible:-outline-offset-2 after:absolute after:inset-x-2 after:bottom-1 after:h-0.5 after:origin-left after:bg-current after:transition-[scale] after:duration-200 hover:after:scale-x-100 xl:px-2.5 xl:text-[13.5px] xl:after:inset-x-2.5 ${
                    isActive ? '' : 'after:scale-x-0'
                  } ${
                    onPhoto
                      ? ''
                      : isActive
                        ? 'text-ink'
                        : 'text-ink-soft hover:text-ink'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="-mr-2.5 flex min-w-0 flex-1 items-center justify-end desk:gap-1">
            <form
              role="search"
              onSubmit={handleSearchSubmit}
              className={`mr-2 hidden h-11 max-w-[260px] min-w-36 flex-1 items-center rounded-full text-ink focus-within:outline-2 focus-within:outline-offset-1 focus-within:outline-ink desk:flex xl:mr-3 ${
                onPhoto ? 'bg-white' : 'bg-ground'
              }`}
            >
              <input
                type="search"
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                placeholder={msg('Search products...')}
                aria-label={msg('Search products')}
                className="h-11 w-0 min-w-0 flex-1 bg-transparent pl-[18px] outline-none placeholder:text-ink-soft placeholder:opacity-100 focus-visible:outline-none"
              />
              <button
                type="submit"
                aria-label={msg('Search')}
                className="shop-icon-btn"
              >
                <Search className="size-[22px]" strokeWidth={1.6} aria-hidden />
              </button>
            </form>
            <button
              type="button"
              aria-label={msg('Search')}
              aria-haspopup="dialog"
              onClick={() => setMenu('search')}
              className={`${iconButton} desk:hidden`}
            >
              <Search {...ICON} />
            </button>
            <div className="max-desk:hidden">
              <LanguageMenu
                className={onPhoto ? buttonHover : 'hover:bg-black/6'}
              />
            </div>
            <Link
              to="/account/wishlist"
              aria-label={msg('Wishlist')}
              className={`${iconButton} max-desk:hidden`}
            >
              <Heart {...ICON} />
            </Link>

            <div ref={account} className="relative">
              <button
                ref={accountButton}
                type="button"
                aria-label={msg('Account')}
                aria-expanded={accountOpen}
                onClick={() => setAccountOpen(!accountOpen)}
                className={iconButton}
              >
                <User {...ICON} />
              </button>
              <div
                data-open={accountOpen}
                className="shop-pop shop-pop-box absolute top-13 right-0 max-h-[calc(100dvh-6rem)] w-66 max-[400px]:-right-11"
              >
                {isAuthenticated ? (
                  <>
                    <p className="border-b border-line px-5 pt-2.5 pb-3 font-semibold wrap-anywhere">
                      {customer?.fullName || msg('ATELIER customer')}
                    </p>
                    {ACCOUNT_LINKS.map((item) => (
                      <Link
                        key={item.to}
                        to={item.to}
                        onClick={closeAccount}
                        className="shop-pop-row"
                      >
                        {item.label}
                      </Link>
                    ))}
                    <CustomerLogoutButton className="shop-pop-row border-t border-line" />
                  </>
                ) : (
                  <>
                    <Link
                      to="/auth/login"
                      onClick={closeAccount}
                      className="shop-pop-row"
                    >
                      {msg('Sign in')}
                    </Link>
                    <Link
                      to="/auth/register"
                      onClick={closeAccount}
                      className="shop-pop-row"
                    >
                      {msg('Register')}
                    </Link>
                  </>
                )}
              </div>
            </div>

            <Link
              to="/cart"
              aria-label={
                cartItemCount > 0
                  ? msg('Shopping cart, {0} items', cartItemCount)
                  : msg('Shopping cart')
              }
              className={iconButton}
            >
              <ShoppingBag {...ICON} />
              {cartItemCount > 0 && (
                <span
                  ref={badge}
                  className={`absolute top-[3px] right-px h-[18px] min-w-[18px] rounded-full px-[5px] text-center text-xs leading-[18px] font-semibold ${
                    onPhoto ? 'bg-white text-ink' : 'bg-ink text-white'
                  }`}
                >
                  {cartItemCount > 99 ? '99+' : cartItemCount}
                </span>
              )}
            </Link>

            <button
              type="button"
              aria-label={msg('Open menu')}
              aria-haspopup="dialog"
              onClick={() => setMenu('menu')}
              className={iconButton}
            >
              <Menu {...ICON} />
            </button>
          </div>
        </div>
      </div>

      {menu && (
        <CategoryMenu
          focusSearch={menu === 'search'}
          onClose={() => setMenu(null)}
        />
      )}
    </header>
  );
}
