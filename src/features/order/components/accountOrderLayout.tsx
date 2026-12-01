import type { ReactNode } from 'react';
import { Link, NavLink } from 'react-router-dom';

export function AccountOrderLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-[#faf9f6] text-neutral-900">
      <header className="border-b border-neutral-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
          <Link to="/" className="font-serif text-2xl tracking-[0.2em]">
            ATELIER
          </Link>
          <Link to="/cart" className="text-xs tracking-widest uppercase">
            Shopping Bag
          </Link>
        </div>
      </header>
      <div className="mx-auto grid max-w-6xl items-start gap-8 px-6 py-10 md:grid-cols-[11rem_1fr] md:py-16">
        <nav
          aria-label="My account"
          className="flex flex-wrap gap-4 border-b border-neutral-200 pb-4 text-sm md:flex-col md:border-b-0"
        >
          <span className="w-full text-xs tracking-widest text-neutral-500 uppercase">
            My account
          </span>
          {[
            { to: '/account/orders', label: 'Order History' },
            { to: '/account/addresses', label: 'Address Book' },
            { to: '/account/wishlist', label: 'Wishlist' },
          ].map(({ to, label }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                isActive
                  ? 'font-semibold underline underline-offset-4'
                  : 'text-neutral-600 hover:text-neutral-900'
              }
            >
              {label}
            </NavLink>
          ))}
        </nav>
        <main className="min-w-0">{children}</main>
      </div>
    </div>
  );
}
