import { useState, type FormEvent } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { Check, LockKeyhole, Info } from 'lucide-react';
import { AccountLayout } from '../../../shared/layouts/AccountLayout';
import { ApiRequestError } from '../../../shared/api/apiRequestError';
import { profileService } from '../services/profileService';
import { customerTokenStorage } from '../utils/customerTokenStorage';
import { passwordProblem } from '../utils/validation';
import { PasswordFields } from './passwordFields';

const panel = 'rounded-xl border border-zinc-200 bg-white p-5 sm:p-8';
const input =
  'mt-2 block w-full rounded-md border border-zinc-200 bg-zinc-50 px-3 py-3 text-base font-normal focus:ring-1 focus:ring-black';
const action =
  'flex min-h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-md bg-black px-6 text-sm font-semibold text-white hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-45 sm:w-fit sm:ml-auto';

function readContact(form: HTMLFormElement) {
  const values = new FormData(form);
  const fullName = String(values.get('fullName') ?? '').trim();
  const rawPhone = String(values.get('phone') ?? '').trim();
  const phone = rawPhone ? rawPhone.replace(/[ ()-]/g, '') : null;
  let error = '';
  if (!fullName) error = 'Vui lòng nhập họ tên.';
  else if (phone !== null && !/^\+?[0-9]{7,15}$/.test(phone))
    error = 'Nhập từ 7 đến 15 chữ số, có thể thêm dấu + ở đầu.';
  return { fullName, phone, error };
}

export function CustomerProfile() {
  const customer = customerTokenStorage.getCustomerProfile();
  const client = useQueryClient();
  const [changed, setChanged] = useState(false);
  const profile = useQuery({
    enabled: !changed,
    queryKey: ['customer-profile', customer?.id],
    queryFn: ({ signal }) => profileService.get(signal),
    retry: false,
    staleTime: Infinity,
    gcTime: 0,
  });
  const [pending, setPending] = useState<'contact' | 'password'>();
  const [contactError, setContactError] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [saved, setSaved] = useState(false);
  const [canSaveContact, setCanSaveContact] = useState(false);
  const [passwordReady, setPasswordReady] = useState(false);
  const data = profile.data;
  function sameAccount() {
    if (data && customerTokenStorage.getCustomerProfile()?.id === data.id)
      return true;
    window.location.reload();
    return false;
  }
  async function update(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!data || pending || !sameAccount()) return;
    const { fullName, phone, error } = readContact(event.currentTarget);
    if (error) {
      setContactError(error);
      return;
    }
    setPending('contact');
    setSaved(false);
    setContactError('');
    try {
      if (fullName === data.fullName && phone === data.phone) {
        setContactError('Thông tin chưa thay đổi.');
        return;
      }
      const updated = await profileService.update({
        ...(fullName !== data.fullName && { fullName }),
        ...(phone !== data.phone && { phone }),
      });
      if (!sameAccount()) return;
      const token = customerTokenStorage.getAccessToken();
      if (customer && token)
        customerTokenStorage.setSession(token, {
          ...customer,
          fullName: updated.fullName,
        });
      client.setQueryData(['customer-profile', data.id], updated);
      setCanSaveContact(false);
      setSaved(true);
    } catch (e) {
      setContactError(
        e instanceof ApiRequestError && e.status === 401
          ? 'Phiên đã hết hạn. Hãy đăng nhập lại.'
          : 'Không lưu được hồ sơ. Vui lòng thử lại.',
      );
    } finally {
      setPending(undefined);
    }
  }
  async function change(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending || !sameAccount()) return;
    const values = new FormData(event.currentTarget);
    const problem = passwordProblem(values);
    if (problem) {
      setPasswordError(problem);
      return;
    }
    setPasswordError('');
    setPending('password');
    try {
      await profileService.changePassword(
        String(values.get('currentPassword')),
        String(values.get('newPassword')),
      );
      if (!sameAccount()) return;
      customerTokenStorage.clear();
      setChanged(true);
    } catch (e) {
      const code = e instanceof ApiRequestError ? e.code : '';
      setPasswordError(
        code === 'CURRENT_PASSWORD_INVALID'
          ? 'Mật khẩu hiện tại không đúng.'
          : code === 'PASSWORD_UNCHANGED'
            ? 'Hãy chọn mật khẩu khác mật khẩu hiện tại.'
            : 'Chưa đổi được mật khẩu. Vui lòng thử lại.',
      );
    } finally {
      setPending(undefined);
    }
  }
  if (changed)
    return (
      <main className="flex min-h-screen items-center justify-center bg-zinc-50 px-5 font-sans">
        <section className={panel}>
          <Check className="mb-4" />
          <h1 className="text-2xl font-semibold">Đã đổi mật khẩu</h1>
          <p role="status" className="my-5 text-sm">
            Hãy đăng nhập lại bằng mật khẩu mới trên các thiết bị của bạn.
          </p>
          <a className={action} href="/auth/login">
            Đăng nhập
          </a>
        </section>
      </main>
    );

  return (
    <AccountLayout contentFirstOnMobile>
      {profile.isPending ? (
        <p role="status">Đang tải hồ sơ…</p>
      ) : profile.isError ? (
        <div className={panel} role="alert">
          Không tải được hồ sơ.{' '}
          {profile.error instanceof ApiRequestError &&
          profile.error.status === 401 ? (
            <Link to="/auth/login" className="underline">
              Đăng nhập lại
            </Link>
          ) : (
            <button
              className="underline"
              onClick={() => void profile.refetch()}
            >
              Thử lại
            </button>
          )}
        </div>
      ) : (
        data && (
          <div className="space-y-6">
            <section className={panel}>
              <div className="flex items-center gap-4 border-b border-zinc-200 pb-5">
                <span
                  aria-hidden
                  className="grid size-14 shrink-0 place-items-center rounded-full bg-stone-900 text-xl font-semibold text-white"
                >
                  {Array.from(data.fullName.trim())[0]?.toLocaleUpperCase('vi')}
                </span>
                <div className="min-w-0">
                  <h1 className="text-xl font-semibold tracking-tight sm:text-2xl">
                    Hồ sơ cá nhân
                  </h1>
                  <p className="mt-1 [overflow-wrap:anywhere] text-sm font-medium">
                    {data.fullName}
                  </p>
                  <p className="[overflow-wrap:anywhere] text-sm text-zinc-600">
                    {data.email.slice(0, data.email.lastIndexOf('@'))}
                    <wbr />
                    {data.email.slice(data.email.lastIndexOf('@'))}
                  </p>
                </div>
              </div>
              <form
                onSubmit={update}
                onChange={(event) => {
                  const { fullName, phone, error } = readContact(
                    event.currentTarget,
                  );
                  setSaved(false);
                  setContactError(error);
                  setCanSaveContact(
                    !error &&
                      (fullName !== data.fullName || phone !== data.phone),
                  );
                }}
                className="mt-6 space-y-5"
              >
                <fieldset
                  key={JSON.stringify([data.fullName, data.phone])}
                  disabled={!!pending}
                  className="grid gap-5 text-sm font-medium sm:grid-cols-2"
                >
                  <label>
                    Họ và tên
                    <input
                      className={input}
                      name="fullName"
                      autoComplete="name"
                      defaultValue={data.fullName}
                      required
                      maxLength={255}
                    />
                  </label>
                  <label>
                    Số điện thoại{' '}
                    <span className="text-xs font-normal text-zinc-500">
                      (không bắt buộc)
                    </span>
                    <input
                      className={input}
                      name="phone"
                      type="tel"
                      autoComplete="tel"
                      maxLength={50}
                      defaultValue={data.phone ?? ''}
                    />
                  </label>
                </fieldset>
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                  {contactError && (
                    <p role="alert" className="text-sm text-rose-700">
                      {contactError}
                    </p>
                  )}
                  {saved && (
                    <p role="status" className="text-sm text-emerald-800">
                      Đã lưu hồ sơ.
                    </p>
                  )}
                  <button
                    type="submit"
                    disabled={!!pending || !canSaveContact}
                    className={action}
                  >
                    <Check size={16} />
                    {pending === 'contact' ? 'Đang lưu…' : 'Lưu hồ sơ'}
                  </button>
                </div>
              </form>
            </section>
            {data.hasPassword && (
              <section className={panel}>
                <h2 className="flex items-center gap-3 text-xl font-semibold">
                  <LockKeyhole size={20} />
                  Đổi mật khẩu
                </h2>

                <form
                  onSubmit={change}
                  onChange={(event) => {
                    const values = new FormData(event.currentTarget);
                    const issue = passwordProblem(values);
                    setPasswordReady(
                      Boolean(values.get('currentPassword')) && !issue,
                    );
                    setPasswordError(
                      values.get('confirmPassword') ? (issue ?? '') : '',
                    );
                  }}
                  className="mt-5 space-y-5"
                >
                  <fieldset disabled={!!pending} className="space-y-4">
                    <PasswordFields current />
                  </fieldset>
                  {passwordError && (
                    <p role="alert" className="text-sm text-rose-700">
                      {passwordError}
                    </p>
                  )}
                  <div className="flex items-start gap-2 rounded-lg bg-stone-100 p-3 text-sm leading-5 text-stone-700">
                    <Info size={17} className="mt-0.5 shrink-0" />
                    Sau khi đổi mật khẩu, bạn cần đăng nhập lại trên tất cả
                    thiết bị.
                  </div>
                  <button
                    type="submit"
                    disabled={!!pending || !passwordReady}
                    className={action}
                  >
                    {pending === 'password' ? 'Đang đổi…' : 'Đổi mật khẩu'}
                  </button>
                </form>
              </section>
            )}
          </div>
        )
      )}
    </AccountLayout>
  );
}
