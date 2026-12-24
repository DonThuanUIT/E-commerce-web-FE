import { LanguagePicker } from '../i18n/languagePicker';
import { msg } from '../i18n/language.ts';
import { useState, type FormEvent, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useStoreSettings } from '../../features/systemSettings/hooks/useSystemSettings';
import { Tape } from '../components/tape';

const LINK_CLASS =
  'flex min-h-11 items-center text-[15px] leading-5 text-mist underline-offset-4 hover:underline lg:min-h-9';

/** One titled list of footer links. */
function FooterColumn({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <div>
      <h3 className="pb-2.5 text-[15px] leading-5 font-semibold">{title}</h3>
      <ul>{children}</ul>
    </div>
  );
}

/**
 * Footer of every storefront page: newsletter form, link columns, the return
 * window drawn on a tape, and the language picker.
 *
 * @returns {React.JSX.Element} Wine-colored footer. The tape appears once the
 * store settings have loaded.
 */
export function StorefrontFooter() {
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterNotice, setNewsletterNotice] = useState<string | null>(null);
  const { data: storeSettings } = useStoreSettings();
  const returnDays = storeSettings?.returnWindowDays;

  const handleNewsletterSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!newsletterEmail.trim()) return;
    setNewsletterNotice(
      msg('Thank you for subscribing to ATELIER collection updates.'),
    );
    setNewsletterEmail('');
    setTimeout(() => setNewsletterNotice(null), 4000);
  };

  return (
    <footer className="mt-20 bg-wine text-white [&_:focus-visible]:outline-white">
      <div className="page-frame pt-12 pb-7 lg:pt-18">
        <div className="grid gap-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-24">
          <div>
            <h2 className="type-h2">{msg('Hear about new arrivals')}</h2>
            <form
              onSubmit={handleNewsletterSubmit}
              className="mt-6 flex max-w-[460px] border-b border-mist"
            >
              <input
                type="email"
                value={newsletterEmail}
                onChange={(e) => setNewsletterEmail(e.target.value)}
                placeholder={msg('Your email')}
                aria-label={msg('Your email')}
                className="h-13 min-w-0 flex-1 bg-transparent pr-2 text-base text-white placeholder:text-mist"
              />
              <button
                type="submit"
                className="h-13 cursor-pointer pr-1 pl-4 text-[15px] font-semibold underline-offset-4 hover:underline"
              >
                {msg('Send')}
              </button>
            </form>
            {newsletterNotice && (
              <p role="status" className="pt-3 text-sm text-mist">
                {newsletterNotice}
              </p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-x-5 gap-y-7 md:grid-cols-3 lg:gap-8">
            <FooterColumn title={msg('Shop')}>
              <li>
                <Link to="/products" className={LINK_CLASS}>
                  {msg('All products')}
                </Link>
              </li>
              <li>
                <Link to="/account/wishlist" className={LINK_CLASS}>
                  {msg('Wishlist')}
                </Link>
              </li>
              <li>
                <Link to="/cart" className={LINK_CLASS}>
                  {msg('Shopping cart')}
                </Link>
              </li>
            </FooterColumn>
            <FooterColumn title={msg('Customer care')}>
              <li>
                <Link to="/track-order" className={LINK_CLASS}>
                  {msg('Track shipment')}
                </Link>
              </li>
              <li>
                <Link to="/account/orders" className={LINK_CLASS}>
                  {msg('Order history')}
                </Link>
              </li>
              <li>
                <Link to="/account/returns" className={LINK_CLASS}>
                  {msg('Returns & refunds')}
                </Link>
              </li>
              <li>
                <Link to="/support" className={LINK_CLASS}>
                  {msg('Contact support')}
                </Link>
              </li>
            </FooterColumn>
            <FooterColumn title={msg('Account and policies')}>
              <li>
                <Link to="/account/measurements" className={LINK_CLASS}>
                  {msg('Body measurements')}
                </Link>
              </li>
              <li>
                <Link to="/account/addresses" className={LINK_CLASS}>
                  {msg('Shipping addresses')}
                </Link>
              </li>
              <li className="flex min-h-11 items-center text-[15px] leading-5 text-mist lg:min-h-9">
                {msg('Terms of service')}
              </li>
              <li className="flex min-h-11 items-center text-[15px] leading-5 text-mist lg:min-h-9">
                {msg('Customer privacy')}
              </li>
            </FooterColumn>
          </div>
        </div>

        {returnDays !== undefined && returnDays > 0 && (
          <div className="mt-11 grid items-end gap-x-10 gap-y-3 lg:mt-18 lg:grid-cols-[auto_minmax(0,1fr)]">
            <p className="max-w-64">
              {msg('Returns accepted within {0} days of delivery.', returnDays)}
            </p>
            <Tape
              label={msg(
                'Return window of {0} days, counted from delivery',
                returnDays,
              )}
              max={returnDays}
              ticks={returnDays}
              labels={[
                { at: 0, text: msg('Delivery day') },
                ...(returnDays >= 6 && returnDays % 2 === 0
                  ? [{ at: returnDays / 2, text: String(returnDays / 2) }]
                  : []),
                {
                  at: returnDays,
                  text: msg('Day {0}', returnDays),
                  side: 'left',
                },
              ]}
            />
          </div>
        )}

        <div className="mt-7 flex flex-wrap items-center justify-between gap-x-8 gap-y-3 text-sm text-mist">
          <Link
            to="/"
            className="inline-flex min-h-11 items-center text-[25px] font-[650] tracking-[-0.03em] text-white font-stretch-expanded"
          >
            ATELIER
          </Link>
          <LanguagePicker />
          <span>{msg('Ho Chi Minh City, Hanoi')}</span>
          <span>
            © 2026 <span>ATELIER</span>
          </span>
        </div>
      </div>
    </footer>
  );
}
