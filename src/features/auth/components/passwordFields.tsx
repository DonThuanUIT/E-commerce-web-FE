import { msg } from '../../../shared/i18n/language.ts';
import { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { PasswordChecklist } from './passwordChecklist';

function PasswordInput({ name, label }: { name: string; label: string }) {
  const [visible, setVisible] = useState(false);
  const [password, setPassword] = useState('');
  const guidance = name === 'newPassword';
  const current = name === 'currentPassword';
  return (
    <div>
      <label className="shop-label" htmlFor={name}>
        {label}
      </label>
      <div className="relative">
        <input
          className="shop-input pr-14"
          id={name}
          onChange={guidance ? (e) => setPassword(e.target.value) : undefined}
          name={name}
          type={visible ? 'text' : 'password'}
          required
          autoComplete={current ? 'current-password' : 'new-password'}
          aria-describedby={
            name === 'newPassword' ? 'password-help' : undefined
          }
        />
        <PasswordToggle
          visible={visible}
          label={(visible ? msg('Hide ') : msg('Show ')) + label.toLowerCase()}
          onClick={() => setVisible(!visible)}
        />
      </div>
      {guidance && <PasswordChecklist password={password} />}
    </div>
  );
}

/** Eye button inside the right edge of a password `shop-input` with `pr-14`. */
export function PasswordToggle({
  visible,
  label,
  onClick,
}: {
  visible: boolean;
  label: string;
  onClick: () => void;
}) {
  const Icon = visible ? EyeOff : Eye;
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className="shop-icon-btn absolute top-1 right-1 rounded-none"
    >
      <Icon aria-hidden size={24} strokeWidth={1.6} />
    </button>
  );
}
export function PasswordFields({ current = false }: { current?: boolean }) {
  return (
    <>
      {current && (
        <PasswordInput name="currentPassword" label={msg('Current password')} />
      )}
      <PasswordInput name="newPassword" label={msg('New password')} />
      <PasswordInput
        name="confirmPassword"
        label={msg('Confirm new password')}
      />
    </>
  );
}
