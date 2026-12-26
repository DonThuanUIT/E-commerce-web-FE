import { msg } from '../../../shared/i18n/language.ts';
import { useState, type FormEvent } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { AccountLayout } from '../../../shared/layouts/AccountLayout';
import { ApiRequestError } from '../../../shared/api/apiRequestError';
import { profileService } from '../services/profileService';
import { customerTokenStorage } from '../utils/customerTokenStorage';
import { passwordProblem } from '../utils/validation';
import { AuthShell } from './authShell';
import { LinkedAccounts } from './linkedAccounts';
import { PasswordFields } from './passwordFields';

const section = 'border-b border-line pt-8 pb-12 last:border-b-0 last:pb-0';
const action = 'shop-btn w-full sm:w-60';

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
      // The header leads on without a page load, so drop this customer's cached data.
      client.clear();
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
      <AuthShell title={msg('Password changed')}>
        <div className="grid gap-5">
          <p role="status">
            {msg('Sign in again with your new password on your devices.')}
          </p>
          <a className="shop-btn w-full" href="/auth/login">
            {msg('Sign in')}
          </a>
        </div>
      </AuthShell>
    );

  return (
    <AccountLayout>
      <h1 className="shop-h1 shop-title">{msg('My profile')}</h1>
      {profile.isPending ? (
        <div className="grid max-w-[480px] gap-4 pt-8">
          <p role="status" className="shop-sub">
            {msg('Loading profile…')}
          </p>
          <div aria-hidden className="shop-skeleton h-13" />
          <div aria-hidden className="shop-skeleton h-13" />
          <div aria-hidden className="shop-skeleton h-13" />
        </div>
      ) : profile.isError ? (
        <div className="grid justify-items-start gap-4 pt-8" role="alert">
          <p>{msg('Could not load profile.')}</p>
          {profile.error instanceof ApiRequestError &&
          profile.error.status === 401 ? (
            <Link to="/auth/login" className="shop-btn">
              {msg('Sign in again')}
            </Link>
          ) : (
            <button
              type="button"
              className="shop-btn"
              onClick={() => void profile.refetch()}
            >
              {msg('Retry')}
            </button>
          )}
        </div>
      ) : (
        data && (
          <>
            <section className={section}>
              <dl className="grid gap-1 pb-5 sm:grid-cols-[160px_minmax(0,1fr)] sm:gap-4">
                <dt className="text-ink-soft">{msg('Email address')}</dt>
                <dd className="wrap-anywhere">
                  {data.email.slice(0, data.email.lastIndexOf('@'))}
                  <wbr />
                  {data.email.slice(data.email.lastIndexOf('@'))}
                </dd>
              </dl>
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
                className="grid max-w-[480px] gap-5"
              >
                <fieldset
                  key={JSON.stringify([data.fullName, data.phone])}
                  disabled={!!pending}
                  className="grid gap-5"
                >
                  <label className="block">
                    <span className="shop-label">{msg('Full name')}</span>
                    <input
                      className="shop-input"
                      name="fullName"
                      autoComplete="name"
                      defaultValue={data.fullName}
                      required
                      maxLength={255}
                    />
                  </label>
                  <label className="block">
                    <span className="shop-label">
                      {msg('Phone number')} <em>{msg('(optional)')}</em>
                    </span>
                    <input
                      className="shop-input"
                      name="phone"
                      type="tel"
                      autoComplete="tel"
                      maxLength={50}
                      defaultValue={data.phone ?? ''}
                    />
                  </label>
                </fieldset>
                {contactError && (
                  <p role="alert" className="shop-note shop-note-alert">
                    {contactError}
                  </p>
                )}
                {saved && (
                  <p role="status" className="shop-note shop-note-ok">
                    {msg('Profile saved.')}
                  </p>
                )}
                <div>
                  <button
                    type="submit"
                    disabled={!!pending || !canSaveContact}
                    className={action}
                  >
                    {pending === 'contact'
                      ? msg('Saving…')
                      : msg('Save profile')}
                  </button>
                  {!canSaveContact && !contactError && !saved && !pending && (
                    <p className="shop-hint">{msg('No changes.')}</p>
                  )}
                </div>
              </form>
            </section>
            <LinkedAccounts
              profile={data}
              className={section}
              sameAccount={sameAccount}
              onUpdated={(updated) =>
                client.setQueryData(['customer-profile', data.id], updated)
              }
            />
            {data.hasPassword && (
              <section className={section}>
                <h2 className="shop-h2">{msg('Change password')}</h2>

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
                  className="mt-5 grid max-w-[480px] gap-5"
                >
                  <fieldset disabled={!!pending} className="grid gap-5">
                    <PasswordFields current />
                  </fieldset>
                  {passwordError && (
                    <p role="alert" className="shop-note shop-note-alert">
                      {passwordError}
                    </p>
                  )}
                  <p className="shop-sub">
                    {msg('Sign in again after changing your password.')}
                  </p>
                  <button
                    type="submit"
                    disabled={!!pending || !passwordReady}
                    className={`${action} shop-btn-outline`}
                  >
                    {pending === 'password'
                      ? msg('Changing…')
                      : msg('Change password')}
                  </button>
                </form>
              </section>
            )}
          </>
        )
      )}
    </AccountLayout>
  );
}
