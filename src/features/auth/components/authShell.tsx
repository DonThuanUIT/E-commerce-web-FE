import { Eye, EyeOff } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { LanguagePicker } from '../../../shared/i18n/languagePicker';
import { msg } from '../../../shared/i18n/language.ts';

interface AuthShellProps {
  children: ReactNode;
  /** Link in the top bar, next to the language picker. */
  back?: { to: string; label: string };
  footer?: ReactNode;
}

/**
 * Frame of the customer account screens: one photo beside the content on wide
 * screens, above it on small ones. These screens skip StorefrontLayout, so the
 * frame sets the storefront theme itself.
 */
export function AuthShell({ children, back, footer }: AuthShellProps) {
  return (
    <main className="storefront-theme grid min-h-screen grid-cols-1 content-start lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:content-stretch">
      <div className="relative h-58 bg-mist lg:sticky lg:top-0 lg:h-screen">
        <img
          src="/images/auth-tailoring.webp"
          alt={msg(
            'Model in a belted cream wool suit beside an arched studio window',
          )}
          className="absolute inset-0 h-full w-full object-cover object-[50%_14%] lg:object-[62%_0]"
        />
      </div>
      <div className="flex min-w-0 flex-col px-5 pt-3 pb-6 lg:px-[clamp(20px,4vw,64px)] lg:pt-6">
        <div className="flex flex-wrap items-center justify-between gap-x-4">
          <Link
            to="/"
            className="inline-flex min-h-11 items-center text-[21px] font-[650] tracking-[-0.03em] font-stretch-expanded lg:text-[25px]"
          >
            ATELIER
          </Link>
          <div className="flex items-center gap-3">
            <LanguagePicker />
            {back && (
              <Link
                to={back.to}
                className="btn-text inline-flex items-center text-sm"
              >
                {back.label}
              </Link>
            )}
          </div>
        </div>
        <div className="m-auto w-full max-w-105 py-6 lg:py-10">{children}</div>
        {footer}
      </div>
    </main>
  );
}

/** Eye button inside a password field; the field's wrapper must be relative. */
export function RevealButton({
  shown,
  label,
  onClick,
  tabIndex,
}: {
  shown: boolean;
  label: string;
  onClick: () => void;
  tabIndex?: number;
}) {
  const Icon = shown ? EyeOff : Eye;
  return (
    <span className="absolute top-1 right-1">
      <button
        type="button"
        tabIndex={tabIndex}
        onClick={onClick}
        aria-label={label}
        className="btn-icon"
      >
        <Icon aria-hidden="true" className="size-5" strokeWidth={1.6} />
      </button>
    </span>
  );
}
