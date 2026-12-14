import React from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  Heart,
  LogOut,
  MapPin,
  Package,
  RotateCcw,
  Ruler,
  User,
} from 'lucide-react';
import { customerTokenStorage } from '../../features/auth/utils/customerTokenStorage';
import { StorefrontLayout } from './StorefrontLayout';

interface AccountLayoutProps {
  children: React.ReactNode;
}

const ACCOUNT_NAV_ITEMS = [
  {
    label: 'Số đo cơ thể',
    to: '/account/measurements',
    icon: Ruler,
  },
  {
    label: 'Sổ địa chỉ',
    to: '/account/addresses',
    icon: MapPin,
  },
  {
    label: 'Lịch sử đơn hàng',
    to: '/account/orders',
    icon: Package,
  },
  {
    label: 'Đổi trả & Hoàn tiền',
    to: '/account/returns',
    icon: RotateCcw,
  },
  {
    label: 'Danh sách yêu thích',
    to: '/account/wishlist',
    icon: Heart,
  },
];

/**
 * Shared Customer Account Portal layout matching Stitch Screens 6, 7, 9.
 * Composes StorefrontLayout with a persistent left sidebar for account sections.
 */
export const AccountLayout: React.FC<AccountLayoutProps> = ({ children }) => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const customer = customerTokenStorage.getCustomerProfile();

  const handleLogout = () => {
    customerTokenStorage.clear();
    queryClient.removeQueries({ queryKey: ['wishlist'] });
    queryClient.removeQueries({ queryKey: ['orders'] });
    queryClient.removeQueries({ queryKey: ['returns'] });
    queryClient.invalidateQueries({ queryKey: ['cart'] });
    navigate('/');
  };

  return (
    <StorefrontLayout>
      <div className="mx-auto max-w-[1440px] px-4 py-8 sm:px-6 lg:px-10">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Left Account Portal Sidebar */}
          <aside className="lg:col-span-3">
            <div className="sticky top-24 rounded-md border border-[#eaeaea] bg-white p-5">
              <div className="mb-4 border-b border-[#eaeaea] pb-4">
                <p className="text-[10px] font-semibold tracking-[0.08em] text-[#71717a] uppercase">
                  MAISON CLIENT
                </p>
                <p className="mt-0.5 text-sm font-semibold text-black">
                  Cổng Tài Khoản
                </p>
              </div>

              <div className="mb-5 flex items-center gap-3 border-b border-[#eaeaea] pb-4">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-black text-white">
                  <User className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-[#1a1c1c]">
                    {customer?.fullName || 'Khách hàng ATELIER'}
                  </p>
                  <p className="truncate text-[11px] text-[#71717a]">
                    {customer?.email || 'Phiên đã xác thực'}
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
                  <span>Quay lại cửa hàng</span>
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="flex w-full cursor-pointer items-center gap-2 rounded-md px-1 py-1 text-left text-rose-600 transition hover:text-rose-700"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span>Đăng xuất</span>
                </button>
              </div>
            </div>
          </aside>

          {/* Main Account Panel */}
          <main className="lg:col-span-9">{children}</main>
        </div>
      </div>
    </StorefrontLayout>
  );
};
