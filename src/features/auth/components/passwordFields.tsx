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
      <label className="text-sm font-medium" htmlFor={name}>
        {label}
      </label>
      <div className="relative mt-1.5">
        <input
          className="w-full rounded-lg border border-neutral-300 py-3 pl-3 pr-12 text-base focus:ring-1 focus:ring-black"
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
        <button
          type="button"
          aria-label={
            (visible ? msg('Hide ') : msg('Show ')) + label.toLowerCase()
          }
          className="absolute inset-y-0 right-0 flex w-12 items-center justify-center text-neutral-600"
          onClick={() => setVisible(!visible)}
        >
          {visible ? <EyeOff size={17} /> : <Eye size={17} />}
        </button>
      </div>
      {guidance && <PasswordChecklist password={password} />}
    </div>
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
