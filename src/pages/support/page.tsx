import { msg } from '../../shared/i18n/language.ts';
import { SupportForm } from '../../features/support';
import { StorefrontLayout } from '../../shared/layouts/StorefrontLayout';

const SupportPage = () => {
  return (
    <StorefrontLayout>
      <main className="mx-auto max-w-2xl px-4 py-12 sm:px-6">
        <h1 className="text-3xl font-medium tracking-tight text-black">
          {msg('Contact support')}
        </h1>
        <p className="mt-2 mb-8 text-sm text-[#71717a]">
          {msg('Send a question or complaint. We will reply by email.')}
        </p>
        <SupportForm />
      </main>
    </StorefrontLayout>
  );
};

export default SupportPage;
