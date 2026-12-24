import { Link } from 'react-router-dom';
import { useStoreSettings } from '../../features/systemSettings/hooks/useSystemSettings';
import { msg } from '../i18n/language.ts';
import { LanguageMenu } from '../i18n/languageMenu';

const GROUPS = [
  {
    title: msg('Shopping'),
    links: [
      { label: msg('All products'), to: '/products' },
      { label: msg('Wishlist'), to: '/account/wishlist' },
      { label: msg('Shopping cart'), to: '/cart' },
    ],
    notes: [],
  },
  {
    title: msg('Customer care'),
    links: [
      { label: msg('Track shipment'), to: '/track-order' },
      { label: msg('Order history'), to: '/account/orders' },
      { label: msg('Returns & refunds'), to: '/account/returns' },
      { label: msg('Contact support'), to: '/support' },
    ],
    notes: [],
  },
  {
    title: msg('Account and policies'),
    links: [
      { label: msg('Body measurements'), to: '/account/measurements' },
      { label: msg('Shipping addresses'), to: '/account/addresses' },
    ],
    // These pages do not exist yet.
    notes: [msg('Terms of service'), msg('Customer privacy')],
  },
];

/** Storefront footer: link groups, return terms and the language setting. */
export function StorefrontFooter() {
  const { data: storeSettings } = useStoreSettings();

  return (
    <footer className="border-t border-line bg-white">
      <div className="shop-wrap pt-10 pb-8 desk:pt-14">
        <div className="grid grid-cols-2 gap-x-4 gap-y-9 desk:grid-cols-3 desk:gap-x-10">
          {GROUPS.map((group) => (
            <div key={group.title}>
              <h3 className="pb-2 font-semibold">{group.title}</h3>
              <ul>
                {group.links.map((link) => (
                  <li key={link.to}>
                    <Link
                      to={link.to}
                      className="inline-flex min-h-11 items-center underline-offset-4 hover:underline"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
                {group.notes.map((note) => (
                  <li key={note} className="flex min-h-11 items-center">
                    {note}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-10 flex flex-wrap items-center gap-x-8 gap-y-3 border-t border-line pt-5 text-sm text-ink-soft">
          <strong className="text-xl leading-7 font-bold tracking-[-0.01em] text-ink">
            ATELIER
          </strong>
          <span>{msg('Ho Chi Minh City, Hanoi')}</span>
          <span>
            © 2026 <span>ATELIER</span>
          </span>
          {storeSettings && (
            <span>
              {msg(
                'Returns accepted within {0} days of delivery.',
                storeSettings.returnWindowDays,
              )}
            </span>
          )}
          <div className="-mx-2.5 desk:ml-auto">
            <LanguageMenu className="text-ink hover:bg-ground" />
          </div>
        </div>
      </div>
    </footer>
  );
}
