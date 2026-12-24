import { msg } from '../../shared/i18n/language.ts';
import { SupportForm } from '../../features/support';
import { StorefrontLayout } from '../../shared/layouts/StorefrontLayout';

const SupportPage = () => {
  return (
    <StorefrontLayout>
      <main className="page-frame py-10 lg:py-14">
        <div className="max-w-2xl">
          <h1 className="type-h1">{msg('Contact support')}</h1>
          <p className="mt-3 mb-8 text-ink-soft">
            {msg('Send a question or complaint. We will reply by email.')}
          </p>
          <SupportForm />
        </div>
      </main>
    </StorefrontLayout>
  );
};

export default SupportPage;
