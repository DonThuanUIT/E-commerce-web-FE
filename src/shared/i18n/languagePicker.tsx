import { Languages } from 'lucide-react';
import { useState } from 'react';
import {
  hasUnsavedForm,
  language,
  msg,
  switchLanguage,
  type Language,
} from './language.ts';

interface LanguagePickerProps {
  /** Card with a title and an explanation, for the admin settings page. */
  settings?: boolean;
}

/** Language setting of the admin area. The storefront has its own, `LanguageMenu`. */
export function LanguagePicker({ settings = false }: LanguagePickerProps) {
  const [failed, setFailed] = useState(false);
  function choose(next: Language) {
    if (next === language) return;
    if (
      hasUnsavedForm() &&
      !window.confirm(
        msg('Save your changes before switching languages. Reload now?'),
      )
    )
      return;
    if (!switchLanguage(next)) setFailed(true);
  }
  const title = msg('Language settings');
  return (
    <div
      className={
        settings
          ? 'flex flex-wrap items-center justify-between gap-3 rounded-lg border border-neutral-200 bg-white p-4 text-neutral-900'
          : 'relative inline-flex shrink-0 items-center'
      }
    >
      {settings && (
        <div>
          <h2 className="flex items-center gap-2 text-sm font-semibold">
            <Languages size={17} />
            {title}
          </h2>
          <p className="mt-1 text-xs text-neutral-600">
            {msg(
              'Applies to this browser. Changing language reloads this page.',
            )}
          </p>
        </div>
      )}
      <label className="relative inline-flex min-h-10 items-center gap-1 rounded-lg border border-neutral-200 bg-white px-2 text-xs font-medium text-neutral-900 focus-within:ring-2 focus-within:ring-neutral-500">
        {!settings && <Languages aria-hidden size={16} />}
        <select
          data-language-picker=""
          aria-label={title}
          title={msg(
            'Applies to this browser. Changing language reloads this page.',
          )}
          className="min-h-10 cursor-pointer bg-transparent outline-none"
          value={language}
          onChange={(e) => choose(e.target.value === 'en' ? 'en' : 'vi')}
        >
          <option lang="vi" value="vi">
            {settings ? 'Tiếng Việt' : 'VI'}
          </option>
          <option lang="en" value="en">
            {settings ? 'English' : 'EN'}
          </option>
        </select>
      </label>
      {failed && (
        <span
          role="alert"
          className="absolute right-0 top-full z-50 w-48 rounded bg-white p-2 text-xs text-red-700"
        >
          {msg('Allow browser storage to save your language.')}
        </span>
      )}
    </div>
  );
}
