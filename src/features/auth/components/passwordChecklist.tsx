import { msg } from '../../../shared/i18n/language.ts';
import { Check, Minus } from 'lucide-react';

export function PasswordChecklist({ password }: { password: string }) {
  const rules = [
    [msg('At least 8 characters'), password.length >= 8],
    [msg('Uppercase'), /[A-Z]/.test(password)],
    [msg('Lowercase'), /[a-z]/.test(password)],
    [msg('Digit'), /[0-9]/.test(password)],
  ] as const;
  return (
    <ul
      id="password-help"
      aria-label={msg('Password requirements')}
      className="grid grid-cols-2 gap-x-4 gap-y-1 pt-2.5 text-sm leading-5"
    >
      {rules.map(([label, met]) => {
        const Icon = met ? Check : Minus;
        return (
          <li
            key={label}
            className={`flex items-center gap-2 ${met ? 'text-ok' : 'text-ink-soft'}`}
          >
            <Icon aria-hidden size={14} strokeWidth={1.6} />
            <span className="sr-only">{met ? msg('Met') : msg('Not met')}</span>
            {label}
          </li>
        );
      })}
    </ul>
  );
}
