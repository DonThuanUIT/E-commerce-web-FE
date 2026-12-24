import { msg } from '../../../shared/i18n/language.ts';
import { useState } from 'react';
import { RevealButton } from './authShell';
import { PasswordChecklist } from './passwordChecklist';

function PasswordInput({ name, label }: { name: string; label: string }) {
  const [visible, setVisible] = useState(false);
  const [password, setPassword] = useState('');
  const guidance = name === 'newPassword';
  const current = name === 'currentPassword';
  return (
    <div>
      <label className="field-label" htmlFor={name}>
        {label}
      </label>
      <div className="relative">
        <input
          className="field pr-14 font-normal"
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
        <RevealButton
          shown={visible}
          label={(visible ? msg('Hide ') : msg('Show ')) + label.toLowerCase()}
          onClick={() => setVisible(!visible)}
        />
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
