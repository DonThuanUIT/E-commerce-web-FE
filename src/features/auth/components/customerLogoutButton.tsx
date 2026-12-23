import { useMutation } from '@tanstack/react-query';
import { LogOut } from 'lucide-react';
import { ApiRequestError } from '../../../shared/api/apiRequestError';
import { authService } from '../services/authService';
import { customerTokenStorage } from '../utils/customerTokenStorage';

export function CustomerLogoutButton({ className }: { className: string }) {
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
        className={className + ' min-h-11 font-medium disabled:opacity-60'}
      >
        <LogOut className="size-4" />
        <span>{logout.isPending ? 'Đang đăng xuất…' : 'Đăng xuất'}</span>
      </button>
      {logout.isError && (
        <p role="alert" className="px-2 py-1 text-xs text-rose-700">
          {logout.error instanceof ApiRequestError && logout.error.status !== 0
            ? 'Chưa thể đăng xuất. Vui lòng thử lại.'
            : 'Chưa xác nhận được việc đăng xuất. Kiểm tra kết nối rồi thử lại.'}
        </p>
      )}
    </>
  );
}
