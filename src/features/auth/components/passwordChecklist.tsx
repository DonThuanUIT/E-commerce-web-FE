import { CheckCircle2, Circle } from 'lucide-react';

export function PasswordChecklist({ password }: { password: string }) {
  const rules = [
    ['Ít nhất 8 ký tự', password.length >= 8],
    ['Chữ hoa', /[A-Z]/.test(password)],
    ['Chữ thường', /[a-z]/.test(password)],
    ['Chữ số', /[0-9]/.test(password)],
  ] as const;
  return (
    <ul
      id="password-help"
      aria-label="Yêu cầu mật khẩu"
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
            <span className="sr-only">{met ? 'Đạt' : 'Chưa đạt'}</span>
            {label}
          </li>
        );
      })}
    </ul>
  );
}
