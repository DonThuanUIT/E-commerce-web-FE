import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  ChevronLeft,
  ChevronRight,
  Heart,
  Menu,
  Search,
  ShoppingBag,
  User,
  X,
} from 'lucide-react';
import { CustomerLogoutButton } from '../../features/auth/components/customerLogoutButton';
import { customerTokenStorage } from '../../features/auth/utils/customerTokenStorage';
import { useCart } from '../../features/cart/hooks/useCart';
import { useCategoryTree } from '../../features/catalog/hooks/useCatalog';
import { msg } from '../i18n/language.ts';
import { LanguagePicker } from '../i18n/languagePicker';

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
  { label: msg('Wishlist'), to: '/account/wishlist' },
];

const MORE_LINKS = [
  { label: msg('Wishlist'), to: '/account/wishlist' },
  { label: msg('Shopping cart'), to: '/cart' },
  { label: msg('Body measurements'), to: '/account/measurements' },
  { label: msg('Contact support'), to: '/support' },
];

const ICON = { className: 'size-6', strokeWidth: 1.6, 'aria-hidden': true };
const POPUP_ROW =
  'flex min-h-11 w-full cursor-pointer items-center px-5 text-left hover:bg-ground';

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
            <LanguagePicker storefront />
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
  const [open, setOpen] = useState<'menu' | 'account' | null>(null);
  const root = useRef<HTMLElement>(null);
  const menuButton = useRef<HTMLButtonElement>(null);
  const accountButton = useRef<HTMLButtonElement>(null);
  const panelSearch = useRef<HTMLInputElement>(null);

  const isAuthenticated = Boolean(customerTokenStorage.getAccessToken());
  const customer = customerTokenStorage.getCustomerProfile();
  const { data: categoryTree = [] } = useCategoryTree();
  const { itemCount: cartItemCount } = useCart();

  const navLinks = [
    { label: msg('All products'), to: '/products' },
    ...categoryTree.slice(0, 4).map((category) => ({
      label: category.name,
      to: `/categories/${category.slug}`,
    })),
    { label: msg('Track order'), to: '/track-order' },
  ];

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      if (event.target instanceof Node && !root.current?.contains(event.target))
        setOpen(null);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      setOpen(null);
      (open === 'menu' ? menuButton : accountButton).current?.focus();
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const close = () => setOpen(null);
  const toggle = (name: 'menu' | 'account') =>
    setOpen((current) => (current === name ? null : name));

  const handleSearchSubmit = (event: FormEvent) => {
    event.preventDefault();
    const trimmed = searchQuery.trim();
    close();
    navigate(
      trimmed ? `/products?q=${encodeURIComponent(trimmed)}` : '/products',
    );
  };

  // The phone menu is a white panel, so the bar above it turns white too.
  const onPhoto = useOverPhoto(overlay) && open !== 'menu';
  const iconButton = `shop-icon-btn relative ${onPhoto ? 'hover:bg-white/20' : ''}`;
  const searchForm = (inPanel: boolean) => (
    <form
      role="search"
      onSubmit={handleSearchSubmit}
      className={`h-11 min-w-0 items-center rounded-full text-ink focus-within:outline-2 focus-within:outline-offset-1 focus-within:outline-ink ${
        inPanel
          ? 'mb-3 flex w-full bg-ground'
          : `mr-3 hidden flex-[0_1_350px] desk:flex ${onPhoto ? 'bg-white' : 'bg-ground'}`
      }`}
    >
      <input
        ref={inPanel ? panelSearch : undefined}
        type="search"
        value={searchQuery}
        onChange={(event) => setSearchQuery(event.target.value)}
        placeholder={msg('Search products...')}
        aria-label={msg('Search products')}
        className="h-11 min-w-0 flex-1 bg-transparent pl-[18px] outline-none placeholder:text-ink-soft placeholder:opacity-100 focus-visible:outline-none"
      />
      <button
        type="submit"
        aria-label={msg('Search')}
        className="shop-icon-btn"
      >
        <Search className="size-[22px]" strokeWidth={1.6} aria-hidden />
      </button>
    </form>
  );

  return (
    <header
      ref={root}
      className={`shop-header top-0 z-20 ${overlay ? 'fixed inset-x-0' : 'sticky'} ${
        onPhoto ? 'text-white' : ''
      }`}
    >
      <div
        className={
          onPhoto ? 'bg-linear-to-b from-black/55 to-transparent' : 'bg-white'
        }
      >
        <div className="shop-wrap flex h-14 items-center justify-between gap-3 desk:h-18 desk:gap-8">
          <Brand />

          <nav
            aria-label={msg('Main navigation')}
            className="-ml-3.5 hidden desk:flex"
          >
            {navLinks.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `relative inline-flex min-h-11 items-center px-3.5 text-[15px] whitespace-nowrap uppercase after:absolute after:inset-x-3.5 after:bottom-1 after:h-0.5 after:bg-current hover:after:opacity-100 ${
                    isActive ? 'after:opacity-100' : 'after:opacity-0'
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
            {searchForm(false)}
            <button
              type="button"
              aria-label={msg('Search')}
              onClick={() => {
                setOpen('menu');
                // The panel renders after this handler.
                setTimeout(() => panelSearch.current?.focus());
              }}
              className={`${iconButton} desk:hidden`}
            >
              <Search {...ICON} />
            </button>
            <Link
              to="/account/wishlist"
              aria-label={msg('Wishlist')}
              className={`${iconButton} max-desk:hidden`}
            >
              <Heart {...ICON} />
            </Link>

            <div className="relative">
              <button
                ref={accountButton}
                type="button"
                aria-label={msg('Account')}
                aria-expanded={open === 'account'}
                onClick={() => toggle('account')}
                className={iconButton}
              >
                <User {...ICON} />
              </button>
              {open === 'account' && (
                <div className="absolute top-13 right-0 max-h-[calc(100dvh-6rem)] w-66 overflow-y-auto bg-white py-2 text-ink shadow-[0_8px_28px_rgb(0_0_0/0.14)] max-[400px]:-right-11">
                  {isAuthenticated ? (
                    <>
                      <p className="border-b border-line px-5 pt-2.5 pb-3 font-semibold wrap-anywhere">
                        {customer?.fullName || msg('ATELIER customer')}
                      </p>
                      {ACCOUNT_LINKS.map((item) => (
                        <Link
                          key={item.to}
                          to={item.to}
                          onClick={close}
                          className={POPUP_ROW}
                        >
                          {item.label}
                        </Link>
                      ))}
                      <CustomerLogoutButton
                        className={`${POPUP_ROW} border-t border-line`}
                      />
                    </>
                  ) : (
                    <>
                      <Link
                        to="/auth/login"
                        onClick={close}
                        className={POPUP_ROW}
                      >
                        {msg('Sign in')}
                      </Link>
                      <Link
                        to="/auth/register"
                        onClick={close}
                        className={POPUP_ROW}
                      >
                        {msg('Register')}
                      </Link>
                    </>
                  )}
                </div>
              )}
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
                  className={`absolute top-[3px] right-px h-[18px] min-w-[18px] rounded-full px-[5px] text-center text-xs leading-[18px] font-semibold ${
                    onPhoto ? 'bg-white text-ink' : 'bg-ink text-white'
                  }`}
                >
                  {cartItemCount > 99 ? '99+' : cartItemCount}
                </span>
              )}
            </Link>

            <button
              ref={menuButton}
              type="button"
              aria-label={
                open === 'menu' ? msg('Close menu') : msg('Open menu')
              }
              aria-expanded={open === 'menu'}
              onClick={() => toggle('menu')}
              className={`${iconButton} desk:hidden`}
            >
              {open === 'menu' ? <X {...ICON} /> : <Menu {...ICON} />}
            </button>
          </div>
        </div>
      </div>

      {open === 'menu' && (
        <div className="absolute inset-x-0 top-14 max-h-[calc(100dvh-3.5rem)] overflow-y-auto border-t border-line bg-white px-4 pt-3 pb-8 text-ink shadow-[0_16px_28px_rgb(0_0_0/0.14)] desk:hidden">
          {searchForm(true)}
          <nav aria-label={msg('Main navigation')}>
            {navLinks.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                onClick={close}
                className="flex min-h-13 items-center justify-between border-b border-line text-lg leading-6"
              >
                {item.label}
                <ChevronRight
                  className="size-4"
                  strokeWidth={1.6}
                  aria-hidden
                />
              </Link>
            ))}
            <div className="pt-3">
              {MORE_LINKS.map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={close}
                  className="flex min-h-12 items-center"
                >
                  {item.label}
                </Link>
              ))}
            </div>
          </nav>
          <div className="mt-3 flex items-center justify-between gap-3">
            <span aria-hidden>{msg('Language')}</span>
            <LanguagePicker storefront />
          </div>
        </div>
      )}
    </header>
  );
}
