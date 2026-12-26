import { msg } from '../../../shared/i18n/language.ts';
import { PasswordChecklist } from './passwordChecklist';
import React, { useState, useRef, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useRegister } from '../hooks/useRegister';
import { AuthShell } from './authShell';
import { OAuthOptions } from './oauthOptions';
import { PasswordToggle } from './passwordFields';

/**
 * Customer registration screen.
 */
const Register: React.FC = () => {
  const {
    values,
    errors,
    isSubmitting,
    isSuccess,
    registeredUser,
    generalError,
    handleChange,
    handleSubmit,
    resetForm,
  } = useRegister();

  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [showConfirmPassword, setShowConfirmPassword] =
    useState<boolean>(false);

  const [searchParams] = useSearchParams();
  const form = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (generalError && !isSubmitting)
      form.current
        ?.querySelector<HTMLInputElement>('[aria-invalid="true"]')
        ?.focus();
  }, [generalError, errors, isSubmitting]);
  // The sign-in page keeps sending the customer where they were going.
  const redirect = searchParams.get('redirect');
  const loginPath = redirect
    ? `/auth/login?redirect=${encodeURIComponent(redirect)}`
    : '/auth/login';

  if (isSuccess && registeredUser)
    return (
      <AuthShell title={msg('Account created')}>
        <div role="status" className="grid gap-3">
          <p>
            {msg('Open the email sent to')}
            <strong className="block font-semibold break-all">
              {registeredUser.email}
            </strong>
          </p>
          <p className="pb-1">
            {msg(
              'Follow the verification link to sign in. Check spam if needed.',
            )}{' '}
            <Link
              to="/auth/verify-email"
              state={{ email: registeredUser.email }}
              className="-my-3 inline-block py-3 text-link underline underline-offset-4"
            >
              {msg('resend email')}
            </Link>
            .
          </p>
          <Link to={loginPath} className="shop-btn w-full">
            {msg('Go to sign in')}
          </Link>
          <button
            type="button"
            onClick={() => {
              setShowPassword(false);
              setShowConfirmPassword(false);
              resetForm();
            }}
            className="shop-btn shop-btn-outline w-full"
          >
            {msg('Register another account')}
          </button>
        </div>
      </AuthShell>
    );

  return (
    <AuthShell
      title={msg('Create account')}
      aside={
        <>
          <h2 className="pb-3 text-[22px] leading-[30px]">
            {msg('Already registered?')}
          </h2>
          <p className="pb-6">{msg('Save favorites and track orders.')}</p>
          <Link to={loginPath} className="shop-btn shop-btn-outline w-full">
            {msg('Sign in')}
          </Link>
        </>
      }
    >
      {generalError && (
        <div role="alert" className="shop-note shop-note-alert mb-5">
          {generalError}
        </div>
      )}

      <form
        ref={form}
        onSubmit={handleSubmit}
        className="grid gap-5"
        noValidate
      >
        <div>
          <label htmlFor="fullName" className="shop-label">
            {msg('Full name')}
          </label>
          <input
            id="fullName"
            aria-invalid={Boolean(errors.fullName)}
            aria-describedby={errors.fullName ? 'fullName-error' : undefined}
            name="fullName"
            type="text"
            value={values.fullName}
            onChange={handleChange}
            placeholder="Nguyễn Minh Anh"
            autoComplete="name"
            disabled={isSubmitting}
            className="shop-input"
          />
          {errors.fullName && (
            <p id="fullName-error" className="shop-error">
              {errors.fullName}
            </p>
          )}
        </div>
        <div>
          <label htmlFor="email" className="shop-label">
            {msg('Email address')}
          </label>
          <input
            id="email"
            aria-invalid={Boolean(errors.email)}
            aria-describedby={errors.email ? 'email-error' : undefined}
            name="email"
            type="email"
            value={values.email}
            onChange={handleChange}
            placeholder="ten@example.com"
            autoComplete="email"
            disabled={isSubmitting}
            className="shop-input"
          />
          {errors.email && (
            <p id="email-error" className="shop-error">
              {errors.email}
            </p>
          )}
        </div>
        <div>
          <label htmlFor="password" className="shop-label">
            {msg('Password')}
          </label>
          <div className="relative">
            <input
              id="password"
              aria-invalid={Boolean(errors.password)}
              aria-describedby={
                errors.password
                  ? 'password-help password-error'
                  : 'password-help'
              }
              name="password"
              type={showPassword ? 'text' : 'password'}
              value={values.password}
              onChange={handleChange}
              autoComplete="new-password"
              disabled={isSubmitting}
              className="shop-input pr-14"
            />
            <PasswordToggle
              visible={showPassword}
              label={showPassword ? msg('Hide password') : msg('Show password')}
              onClick={() => setShowPassword((prev) => !prev)}
            />
          </div>
          <PasswordChecklist password={values.password} />
          {errors.password && (
            <p id="password-error" className="shop-error">
              {errors.password}
            </p>
          )}
        </div>
        <div>
          <label htmlFor="confirmPassword" className="shop-label">
            {msg('Confirm password')}
          </label>
          <div className="relative">
            <input
              id="confirmPassword"
              aria-invalid={Boolean(errors.confirmPassword)}
              aria-describedby={
                errors.confirmPassword ? 'confirmPassword-error' : undefined
              }
              name="confirmPassword"
              type={showConfirmPassword ? 'text' : 'password'}
              value={values.confirmPassword}
              onChange={handleChange}
              autoComplete="new-password"
              disabled={isSubmitting}
              className="shop-input pr-14"
            />
            <PasswordToggle
              visible={showConfirmPassword}
              label={
                showConfirmPassword
                  ? msg('Hide confirmation')
                  : msg('Show confirmation')
              }
              onClick={() => setShowConfirmPassword((prev) => !prev)}
            />
          </div>
          {errors.confirmPassword && (
            <p id="confirmPassword-error" className="shop-error">
              {errors.confirmPassword}
            </p>
          )}
        </div>
        <button
          type="submit"
          disabled={isSubmitting}
          className="shop-btn w-full"
        >
          {isSubmitting ? msg('Creating account…') : msg('Create account')}
        </button>
      </form>
      <OAuthOptions />
      <p className="shop-sub pt-6">
        {msg(
          'By continuing, you agree to ATELIER’s terms of service and privacy policy.',
        )}
      </p>
    </AuthShell>
  );
};

export default Register;
