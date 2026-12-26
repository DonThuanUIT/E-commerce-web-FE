import { msg } from '../../../shared/i18n/language.ts';
import { useMutation } from '@tanstack/react-query';
import { ApiRequestError } from '../../../shared/api/apiRequestError';
import { authService } from '../services/authService';
import { customerTokenStorage } from '../utils/customerTokenStorage';

export function CustomerLogoutButton({
  className,
  errorClassName = 'px-5',
}: {
  className: string;
  errorClassName?: string;
}) {
  const logout = useMutation({
    mutationFn: authService.logout,
    networkMode: 'always',
    retry: false,
    onSuccess: () => {
      customerTokenStorage.clear();
      try {
        sessionStorage.setItem('customer-logout-notice', '1');
      } catch {
        // Storage may be unavailable. Still leave the private page.
      }
      // Leave the account page and discard in-memory customer queries.
      window.location.replace('/');
    },
  });

  return (
    <>
      <button
        type="button"
        onClick={() => logout.mutate()}
        disabled={logout.isPending}
        className={className + ' disabled:opacity-60'}
      >
        {logout.isPending ? msg('Signing out…') : msg('Sign out')}
      </button>
      {logout.isError && (
        <p role="alert" className={`py-2 text-sm text-alert ${errorClassName}`}>
          {logout.error instanceof ApiRequestError && logout.error.status !== 0
            ? msg('Could not sign out. Try again.')
            : msg('Sign-out not confirmed. Check your connection and retry.')}
        </p>
      )}
    </>
  );
}
