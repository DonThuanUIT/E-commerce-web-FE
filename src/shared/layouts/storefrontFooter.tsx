import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { useStoreSettings } from '../../features/systemSettings/hooks/useSystemSettings';
import { msg } from '../i18n/language.ts';
import { LanguagePicker } from '../i18n/languagePicker';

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

/** Storefront footer: newsletter form, link groups and the language setting. */
export function StorefrontFooter() {
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterNotice, setNewsletterNotice] = useState<string | null>(null);
  const { data: storeSettings } = useStoreSettings();

  const handleNewsletterSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!newsletterEmail.trim()) return;
    setNewsletterNotice(
      msg('Thank you for subscribing to ATELIER collection updates.'),
    );
    setNewsletterEmail('');
    setTimeout(() => setNewsletterNotice(null), 4000);
  };

  return (
    <footer className="border-t border-line bg-white">
      <div className="shop-wrap pt-10 pb-8 desk:pt-14">
        <div className="grid grid-cols-2 gap-x-4 gap-y-9 desk:grid-cols-[minmax(0,1.5fr)_repeat(3,minmax(0,1fr))] desk:gap-x-10">
          <div className="col-span-2 desk:col-span-1">
            <h2 className="text-[22px] leading-[30px]">
              {msg('Hear about new products')}
            </h2>
            <form
              onSubmit={handleNewsletterSubmit}
              className="mt-5 flex max-w-[380px] gap-2"
            >
              <input
                type="email"
                value={newsletterEmail}
                onChange={(event) => setNewsletterEmail(event.target.value)}
                placeholder={msg('Your email')}
                aria-label={msg('Your email')}
                className="shop-input h-12 min-w-0 flex-1"
              />
              <button
                type="submit"
                className="shop-btn shop-btn-outline min-h-12 px-6"
              >
                {msg('Send')}
              </button>
            </form>
            <div role="status">
              {newsletterNotice && (
                <p className="max-w-[380px] pt-4 text-ink-soft">
                  {newsletterNotice}
                </p>
              )}
            </div>
            {storeSettings && (
              <p className="max-w-[380px] pt-4 text-ink-soft">
                {msg(
                  'Returns accepted within {0} days of delivery.',
                  storeSettings.returnWindowDays,
                )}
              </p>
            )}
          </div>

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
          <div className="flex items-center gap-2.5 max-desk:w-full max-desk:justify-between desk:ml-auto">
            <span aria-hidden>{msg('Language')}</span>
            <LanguagePicker storefront />
          </div>
        </div>
      </div>
    </footer>
  );
}
