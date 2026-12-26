import { msg } from '../../shared/i18n/language.ts';
import { SupportForm } from '../../features/support';
import { StorefrontLayout } from '../../shared/layouts/StorefrontLayout';

const SupportPage = () => {
  return (
    <StorefrontLayout>
      <main className="shop-wrap shop-page">
        <div className="shop-title">
          <h1 className="shop-h1">{msg('Contact support')}</h1>
          <p className="pt-2 text-ink-soft">
            {msg('Send a question or complaint. We will reply by email.')}
          </p>
        </div>
        <div className="max-w-140 pt-8">
          <SupportForm />
        </div>
      </main>
    </StorefrontLayout>
  );
};

export default SupportPage;
