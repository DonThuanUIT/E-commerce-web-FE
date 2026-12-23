import { msg } from '../../../shared/i18n/language.ts';
import { useState, type FormEvent } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { Check, LockKeyhole, Info } from 'lucide-react';
import { AccountLayout } from '../../../shared/layouts/AccountLayout';
import { ApiRequestError } from '../../../shared/api/apiRequestError';
import { profileService } from '../services/profileService';
import { customerTokenStorage } from '../utils/customerTokenStorage';
import { passwordProblem } from '../utils/validation';
import { LinkedAccounts } from './linkedAccounts';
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
  if (!fullName) error = msg('Enter your full name.');
  else if (phone !== null && !/^\+?[0-9]{7,15}$/.test(phone))
    error = msg('Enter 7–15 digits, optionally starting with +.');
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
        setContactError(msg('No changes.'));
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
          ? msg('Session expired. Sign in again.')
          : msg('Could not save profile. Try again.'),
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
          ? msg('Incorrect current password.')
          : code === 'PASSWORD_UNCHANGED'
            ? msg('Choose a different password.')
            : msg('Could not change password. Try again.'),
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
          <h1 className="text-2xl font-semibold">{msg('Password changed')}</h1>
          <p role="status" className="my-5 text-sm">
            {msg('Sign in again with your new password on your devices.')}
          </p>
          <a className={action} href="/auth/login">
            {msg('Sign in')}
          </a>
        </section>
      </main>
    );

  return (
    <AccountLayout contentFirstOnMobile>
      {profile.isPending ? (
        <p role="status">{msg('Loading profile…')}</p>
      ) : profile.isError ? (
        <div className={panel} role="alert">
          {msg('Could not load profile.')}{' '}
          {profile.error instanceof ApiRequestError &&
          profile.error.status === 401 ? (
            <Link to="/auth/login" className="underline">
              {msg('Sign in again')}
            </Link>
          ) : (
            <button
              className="underline"
              onClick={() => void profile.refetch()}
            >
              {msg('Retry')}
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
                    {msg('My profile')}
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
                    {msg('Full name')}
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
                    {msg('Phone number')}{' '}
                    <span className="text-xs font-normal text-zinc-500">
                      {msg('(optional)')}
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
                      {msg('Profile saved.')}
                    </p>
                  )}
                  <button
                    type="submit"
                    disabled={!!pending || !canSaveContact}
                    className={action}
                  >
                    <Check size={16} />
                    {pending === 'contact'
                      ? msg('Saving…')
                      : msg('Save profile')}
                  </button>
                </div>
              </form>
            </section>
            <LinkedAccounts
              profile={data}
              className={panel}
              sameAccount={sameAccount}
              onUpdated={(updated) =>
                client.setQueryData(['customer-profile', data.id], updated)
              }
            />
            {data.hasPassword && (
              <section className={panel}>
                <h2 className="flex items-center gap-3 text-xl font-semibold">
                  <LockKeyhole size={20} />
                  {msg('Change password')}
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
                    {msg('Sign in again after changing your password.')}
                  </div>
                  <button
                    type="submit"
                    disabled={!!pending || !passwordReady}
                    className={action}
                  >
                    {pending === 'password'
                      ? msg('Changing…')
                      : msg('Change password')}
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
