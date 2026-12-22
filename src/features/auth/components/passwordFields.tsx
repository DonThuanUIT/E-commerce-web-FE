import { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { PasswordChecklist } from './passwordChecklist';
function PasswordInput({
  name,
  label,
  guidance = false,
}: {
  name: string;
  label: string;
  guidance?: boolean;
}) {
  const [visible, setVisible] = useState(false);
  const [password, setPassword] = useState('');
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
          aria-label={(visible ? 'Ẩn ' : 'Hiện ') + label.toLowerCase()}
          className="absolute inset-y-0 right-0 flex w-12 items-center justify-center text-neutral-600"
          onClick={() => setVisible(!visible)}
        >
          {visible ? <EyeOff size={17} /> : <Eye size={17} />}
        </button>
      </div>
      {guidance ? (
        <PasswordChecklist password={password} />
      ) : (
        name === 'newPassword' && (
          <p
            id="password-help"
            className="mt-1.5 text-xs leading-5 text-neutral-600"
          >
            Ít nhất 8 ký tự, gồm chữ hoa, chữ thường và số.
          </p>
        )
      )}
    </div>
  );
}
export function PasswordFields({ current = false }: { current?: boolean }) {
  return (
    <>
      {current && (
        <PasswordInput name="currentPassword" label="Mật khẩu hiện tại" />
      )}
      <PasswordInput
        name="newPassword"
        guidance={!current}
        label="Mật khẩu mới"
      />
      <PasswordInput name="confirmPassword" label="Xác nhận mật khẩu mới" />
    </>
  );
}
