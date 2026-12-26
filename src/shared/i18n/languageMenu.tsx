import { useId, useState } from 'react';
import { Globe } from 'lucide-react';
import { Dialog } from '../components/Dialog';
import { SelectMenu } from '../components/SelectMenu';
import {
  hasUnsavedForm,
  language,
  msg,
  switchLanguage,
  type Language,
} from './language.ts';

const OPTIONS: { value: Language; label: string }[] = [
  { value: 'vi', label: msg('Vietnamese') },
  { value: 'en', label: msg('English') },
];

/** Storefront language button: country and language in use, with a menu of both languages. */
export function LanguageMenu({ className = '' }: { className?: string }) {
  const id = useId();
  const [asked, setAsked] = useState<Language | null>(null);
  const [failed, setFailed] = useState(false);

  const apply = (next: Language) => {
    if (!switchLanguage(next)) setFailed(true);
  };
  const close = () => {
    setAsked(null);
    setFailed(false);
  };

  return (
    <>
      <SelectMenu
        id={id}
        label={msg('Language')}
        options={OPTIONS}
        value={language}
        onChange={(next) => (hasUnsavedForm() ? setAsked(next) : apply(next))}
        compact
        className={`inline-flex h-11 cursor-pointer items-center gap-1.5 rounded-full px-2.5 text-sm font-medium whitespace-nowrap ${className}`}
      >
        <Globe className="size-[22px]" strokeWidth={1.6} aria-hidden />
        {msg('VN-EN')}
      </SelectMenu>
      {(asked || failed) && (
        <Dialog title={msg('Switch language')} onClose={close}>
          <p role={failed ? 'alert' : undefined}>
            {failed
              ? msg('Allow browser storage to save your language.')
              : msg('What you typed on this page will be lost.')}
          </p>
          <div className="flex flex-wrap gap-3 pt-6">
            {asked && !failed && (
              <button
                type="button"
                className="shop-btn"
                onClick={() => apply(asked)}
              >
                {msg('Switch and reload')}
              </button>
            )}
            <button
              type="button"
              className="shop-btn shop-btn-outline"
              onClick={close}
            >
              {msg('Close')}
            </button>
          </div>
        </Dialog>
      )}
    </>
  );
}
