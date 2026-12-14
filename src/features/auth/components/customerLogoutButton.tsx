import { useMutation } from '@tanstack/react-query';
import { LogOut } from 'lucide-react';
import { authService } from '../services/authService';
import { customerTokenStorage } from '../utils/customerTokenStorage';

export function CustomerLogoutButton({ className }: { className: string }) {
  const logout = useMutation({
    mutationFn: authService.logout,
    networkMode: 'always',
    retry: false,
    onSuccess: () => {
      customerTokenStorage.clear();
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
        className={className}
      >
        <LogOut className="h-3.5 w-3.5" />
        <span>{logout.isPending ? 'Đang đăng xuất…' : 'Đăng xuất'}</span>
      </button>
      {logout.isError && (
        <p role="alert" className="px-2 py-1 text-xs text-rose-700">
          Chưa thể đăng xuất. Vui lòng thử lại.
        </p>
      )}
    </>
  );
}
