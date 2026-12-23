import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { CustomerLogoutButton } from '../../features/auth/components/customerLogoutButton';
import {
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
import { useStoreSettings } from '../../features/systemSettings/hooks/useSystemSettings';
import { customerTokenStorage } from '../../features/auth/utils/customerTokenStorage';

interface StorefrontLayoutProps {
  children: React.ReactNode;
}

/**
 * Shared customer storefront shell following the Monochrome Atelier design system.
 * Includes sticky top navigation, search bar, account menu, cart/wishlist badges, and 4-column footer.
 */
export const StorefrontLayout: React.FC<StorefrontLayoutProps> = ({
  children,
}) => {
  const navigate = useNavigate();

  const [searchQuery, setSearchQuery] = useState('');
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isAccountMenuOpen, setIsAccountMenuOpen] = useState(false);
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterNotice, setNewsletterNotice] = useState<string | null>(null);

  const isAuthenticated = Boolean(customerTokenStorage.getAccessToken());
  const customer = customerTokenStorage.getCustomerProfile();
  const { data: categoryTree = [] } = useCategoryTree();
  const { itemCount: cartItemCount } = useCart();
  const { data: storeSettings } = useStoreSettings();

  const headerNavLinks = [
    { label: 'Tất cả sản phẩm', to: '/products' },
    ...categoryTree.slice(0, 4).map((cat) => ({
      label: cat.name,
      to: `/categories/${cat.slug}`,
    })),
    { label: 'Tra cứu đơn', to: '/track-order' },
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

  const handleNewsletterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newsletterEmail.trim()) return;
    setNewsletterNotice(
      'Cảm ơn bạn đã đăng ký nhận tin bộ sưu tập mới từ ATELIER.',
    );
    setNewsletterEmail('');
    setTimeout(() => setNewsletterNotice(null), 4000);
  };

  return (
    <div className="storefront-theme flex min-h-screen flex-col">
      {/* Top Header Bar */}
      <header className="sticky top-0 z-40 border-b border-[#eaeaea] bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-1 px-2 min-[360px]:px-3 sm:gap-4 sm:px-6 lg:px-10">
          {/* Left: Mobile toggle + Brand Logo + Primary Nav */}
          <div className="flex items-center gap-1.5 min-[390px]:gap-3 sm:gap-6 lg:gap-8">
            <button
              type="button"
              onClick={() => setIsMobileMenuOpen((prev) => !prev)}
              aria-label="Mở menu"
              className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-md border border-[#eaeaea] text-[#333333] hover:border-black lg:hidden"
            >
              {isMobileMenuOpen ? (
                <X className="h-4 w-4" />
              ) : (
                <Menu className="h-4 w-4" />
              )}
            </button>

            <Link
              to="/"
              className="text-base font-bold tracking-[0.14em] text-black uppercase min-[390px]:text-lg min-[390px]:tracking-[0.22em]"
            >
              ATELIER
            </Link>

            <nav className="hidden items-center gap-6 lg:flex">
              {headerNavLinks.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) =>
                    `text-[11px] font-semibold tracking-[0.08em] uppercase transition-colors ${
                      isActive
                        ? 'text-black'
                        : 'text-[#71717a] hover:text-black'
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              ))}
            </nav>
          </div>

          {/* Right: Search + Wishlist + Cart + Account */}
          <div className="flex items-center gap-0.5 min-[390px]:gap-1.5 sm:gap-4">
            <form
              onSubmit={handleSearchSubmit}
              className="relative hidden md:block"
            >
              <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#71717a]" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Tìm kiếm bộ sưu tập..."
                aria-label="Tìm kiếm sản phẩm"
                className="h-9 w-56 rounded-md border border-[#eaeaea] bg-[#fafafa] pr-3 pl-9 text-xs text-[#333333] placeholder-[#71717a] transition focus:border-black focus:bg-white focus:outline-none lg:w-64"
              />
            </form>

            <Link
              to="/account/wishlist"
              title="Danh sách yêu thích"
              className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-transparent text-[#333333] transition hover:border-[#eaeaea] hover:bg-[#fafafa] hover:text-black"
            >
              <Heart className="h-4 w-4" />
            </Link>

            <Link
              to="/cart"
              title="Giỏ hàng"
              className="relative inline-flex h-9 w-9 items-center justify-center rounded-md border border-transparent text-[#333333] transition hover:border-[#eaeaea] hover:bg-[#fafafa] hover:text-black"
            >
              <ShoppingBag className="h-4 w-4" />
              {cartItemCount > 0 && (
                <span className="absolute -top-1 -right-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-black px-1 text-[10px] font-semibold text-white">
                  {cartItemCount > 99 ? '99+' : cartItemCount}
                </span>
              )}
            </Link>

            {isAuthenticated ? (
              <div className="relative">
                <button
                  type="button"
                  aria-label="Tài khoản"
                  aria-expanded={isAccountMenuOpen}
                  onClick={() => setIsAccountMenuOpen((prev) => !prev)}
                  className="inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center gap-2 rounded-md border border-[#eaeaea] bg-white px-2 text-xs font-medium text-[#333333] transition hover:border-black"
                >
                  <User className="h-3.5 w-3.5" />
                  <span className="hidden max-w-[110px] truncate sm:inline">
                    {customer?.fullName || 'Tài khoản'}
                  </span>
                </button>

                {isAccountMenuOpen && (
                  <div
                    onMouseLeave={() => setIsAccountMenuOpen(false)}
                    className="absolute right-0 mt-2 max-h-[calc(100dvh-6rem)] w-56 overflow-y-auto rounded-lg border border-[#eaeaea] bg-white p-1.5 shadow-[0_4px_16px_rgba(0,0,0,0.06)]"
                  >
                    <div className="border-b border-[#eaeaea] px-3 py-2">
                      <p className="truncate text-xs font-semibold text-black">
                        {customer?.fullName || 'Khách hàng ATELIER'}
                      </p>
                      <p className="truncate text-[11px] text-[#71717a]">
                        {customer?.email}
                      </p>
                    </div>
                    <Link
                      to="/account/profile"
                      onClick={() => setIsAccountMenuOpen(false)}
                      className="mt-1 flex items-center gap-2.5 rounded-md px-3 py-2 text-xs text-[#333333] hover:bg-[#fafafa] hover:text-black"
                    >
                      <User className="h-3.5 w-3.5" />
                      <span>Hồ sơ cá nhân</span>
                    </Link>
                    <Link
                      to="/account/addresses"
                      onClick={() => setIsAccountMenuOpen(false)}
                      className="mt-1 flex items-center gap-2.5 rounded-md px-3 py-2 text-xs text-[#333333] hover:bg-[#fafafa] hover:text-black"
                    >
                      <MapPin className="h-3.5 w-3.5" />
                      <span>Sổ địa chỉ</span>
                    </Link>
                    <Link
                      to="/account/measurements"
                      onClick={() => setIsAccountMenuOpen(false)}
                      className="flex items-center gap-2.5 rounded-md px-3 py-2 text-xs text-[#333333] hover:bg-[#fafafa] hover:text-black"
                    >
                      <Ruler className="h-3.5 w-3.5" />
                      <span>Số đo cơ thể</span>
                    </Link>
                    <Link
                      to="/account/orders"
                      onClick={() => setIsAccountMenuOpen(false)}
                      className="flex items-center gap-2.5 rounded-md px-3 py-2 text-xs text-[#333333] hover:bg-[#fafafa] hover:text-black"
                    >
                      <Package className="h-3.5 w-3.5" />
                      <span>Lịch sử đơn hàng</span>
                    </Link>
                    <Link
                      to="/account/returns"
                      onClick={() => setIsAccountMenuOpen(false)}
                      className="flex items-center gap-2.5 rounded-md px-3 py-2 text-xs text-[#333333] hover:bg-[#fafafa] hover:text-black"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      <span>Đổi trả & Hoàn tiền</span>
                    </Link>
                    <Link
                      to="/account/wishlist"
                      onClick={() => setIsAccountMenuOpen(false)}
                      className="flex items-center gap-2.5 rounded-md px-3 py-2 text-xs text-[#333333] hover:bg-[#fafafa] hover:text-black"
                    >
                      <Heart className="h-3.5 w-3.5" />
                      <span>Danh sách yêu thích</span>
                    </Link>
                    <CustomerLogoutButton className="mt-2 flex w-full cursor-pointer items-center gap-2.5 rounded-md bg-rose-50 px-3 py-2 text-left text-sm text-rose-800 hover:bg-rose-100" />
                  </div>
                )}
              </div>
            ) : (
              <Link
                to="/auth/login"
                className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-md bg-black px-2 text-xs font-medium tracking-wide whitespace-nowrap text-white transition hover:bg-[#1f1f1f] sm:px-3.5"
              >
                <User className="hidden h-3.5 w-3.5 min-[390px]:block" />
                <span>Đăng nhập</span>
              </Link>
            )}
          </div>
        </div>

        {/* Mobile Dropdown Navigation */}
        {isMobileMenuOpen && (
          <div className="border-t border-[#eaeaea] bg-white px-4 py-4 lg:hidden">
            <form onSubmit={handleSearchSubmit} className="relative mb-3">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#71717a]" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Tìm kiếm sản phẩm..."
                className="h-10 w-full rounded-md border border-[#eaeaea] bg-[#fafafa] pr-3 pl-9 text-xs text-[#333333] focus:border-black focus:bg-white focus:outline-none"
              />
            </form>
            <div className="flex flex-col space-y-1">
              {headerNavLinks.map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="rounded-md px-3 py-2 text-xs font-semibold tracking-wider text-[#333333] uppercase hover:bg-[#fafafa]"
                >
                  {item.label}
                </Link>
              ))}
              <Link
                to="/cart"
                onClick={() => setIsMobileMenuOpen(false)}
                className="rounded-md px-3 py-2 text-xs font-semibold tracking-wider text-[#333333] uppercase hover:bg-[#fafafa]"
              >
                Giỏ hàng
              </Link>
            </div>
          </div>
        )}
      </header>

      {/* Main Page Content */}
      <div className="flex-1">{children}</div>

      {/* Editorial 4-Column Footer */}
      <footer className="mt-20 border-t border-[#eaeaea] bg-white">
        <div className="mx-auto max-w-[1440px] px-4 py-12 sm:px-6 lg:px-10">
          <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
            {/* Newsletter Column */}
            <div className="space-y-3 md:col-span-4">
              <p className="text-[11px] font-semibold tracking-[0.08em] text-black uppercase">
                BẢN TIN ATELIER
              </p>
              <p className="text-xs leading-relaxed text-[#71717a]">
                Đăng ký nhận thông báo sớm về các bộ sưu tập may đo mới nhất và
                đặc quyền thành viên.
              </p>
              <form onSubmit={handleNewsletterSubmit} className="flex gap-2">
                <input
                  type="email"
                  value={newsletterEmail}
                  onChange={(e) => setNewsletterEmail(e.target.value)}
                  placeholder="Email của bạn"
                  className="h-10 flex-1 rounded-md border border-[#eaeaea] bg-white px-3 text-xs text-[#333333] placeholder-[#71717a] focus:border-black focus:outline-none"
                />
                <button
                  type="submit"
                  className="h-10 cursor-pointer rounded-md bg-black px-4 text-xs font-medium tracking-wider text-white uppercase transition hover:bg-[#1f1f1f]"
                >
                  Gửi
                </button>
              </form>
              {newsletterNotice && (
                <p className="text-[11px] text-emerald-700">
                  {newsletterNotice}
                </p>
              )}
            </div>

            {/* Client Care */}
            <div className="space-y-3 md:col-span-3 md:col-start-6">
              <p className="text-[11px] font-semibold tracking-[0.08em] text-black uppercase">
                CHĂM SÓC KHÁCH HÀNG
              </p>
              <ul className="space-y-2 text-xs text-[#71717a]">
                <li>
                  <Link
                    to="/track-order"
                    className="transition hover:text-black"
                  >
                    Tra cứu vận đơn
                  </Link>
                </li>
                <li>
                  <Link
                    to="/account/orders"
                    className="transition hover:text-black"
                  >
                    Lịch sử đơn hàng
                  </Link>
                </li>
                <li>
                  <Link
                    to="/account/returns"
                    className="transition hover:text-black"
                  >
                    Đổi trả & Hoàn tiền
                  </Link>
                </li>
                <li>
                  <Link to="/support" className="transition hover:text-black">
                    Liên hệ hỗ trợ
                  </Link>
                </li>
                <li>
                  <Link to="/products" className="transition hover:text-black">
                    Khám phá bộ sưu tập
                  </Link>
                </li>
              </ul>
            </div>

            {/* The Maison */}
            <div className="space-y-3 md:col-span-2">
              <p className="text-[11px] font-semibold tracking-[0.08em] text-black uppercase">
                ATELIER MAISON
              </p>
              <ul className="space-y-2 text-xs text-[#71717a]">
                <li>
                  <Link to="/products" className="transition hover:text-black">
                    Sản phẩm nổi bật
                  </Link>
                </li>
                <li>
                  <Link
                    to="/account/wishlist"
                    className="transition hover:text-black"
                  >
                    Danh sách yêu thích
                  </Link>
                </li>
                <li>
                  <Link
                    to="/account/addresses"
                    className="transition hover:text-black"
                  >
                    Sổ địa chỉ giao hàng
                  </Link>
                </li>
              </ul>
            </div>

            {/* Legal */}
            <div className="space-y-3 md:col-span-3">
              <p className="text-[11px] font-semibold tracking-[0.08em] text-black uppercase">
                CHÍNH SÁCH & BẢO MẬT
              </p>
              <ul className="space-y-2 text-xs text-[#71717a]">
                <li>
                  Chính sách đổi trả
                  {storeSettings && ` ${storeSettings.returnWindowDays} ngày`}
                </li>
                <li>Điều khoản dịch vụ</li>
                <li>Bảo mật thông tin khách hàng</li>
              </ul>
            </div>
          </div>

          <div className="mt-10 flex flex-col items-center justify-between gap-3 border-t border-[#eaeaea] pt-6 text-[11px] text-[#71717a] sm:flex-row">
            <p>© 2026 ATELIER MAISON. Disciplined Monochrome Minimalism.</p>
            <p className="tracking-[0.08em] uppercase">
              TP. HỒ CHÍ MINH • HÀ NỘI
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
};
