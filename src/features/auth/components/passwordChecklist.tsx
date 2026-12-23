import { msg } from '../../../shared/i18n/language.ts';
import { CheckCircle2, Circle } from 'lucide-react';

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
      className="mt-2 grid grid-cols-2 gap-y-1 text-xs leading-5"
    >
      {rules.map(([label, met]) => {
        const Icon = met ? CheckCircle2 : Circle;
        return (
          <li
            key={label}
            className={
              met
                ? 'flex items-center gap-2 text-emerald-800'
                : 'flex items-center gap-2 text-neutral-600'
            }
          >
            <Icon aria-hidden size={14} />
            <span className="sr-only">{met ? msg('Met') : msg('Not met')}</span>
            {label}
          </li>
        );
      })}
    </ul>
  );
}
