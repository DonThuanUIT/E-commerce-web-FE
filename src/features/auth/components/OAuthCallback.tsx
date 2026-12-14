import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { axiosInstance } from '../../../config/axios';
import type { ApiResponse } from '../../../shared/types/apiType';
import type { CustomerSessionResponse } from '../types/auth';
import { customerTokenStorage } from '../utils/customerTokenStorage';

const fallback = 'Đăng nhập chưa hoàn tất. Vui lòng thử lại.';
function message(result: string | null) {
  switch (result) {
    case 'EMAIL_VERIFICATION_REQUIRED':
      return 'Hãy mở email xác thực tài khoản trước khi đăng nhập lại.';
    case 'OAUTH_ACCOUNT_LINK_REQUIRED':
      return 'Email này đã có tài khoản. Hãy đăng nhập bằng phương thức ban đầu.';
    case 'OAUTH_EMAIL_REQUIRED':
      return 'Cần chia sẻ địa chỉ email để tiếp tục.';
    default:
      return fallback;
  }
}
export function OAuthCallback() {
  const navigate = useNavigate();
  const [error, setError] = useState('');
  const started = useRef(false);
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    const result = new URLSearchParams(window.location.search).get('result');
    const age = Date.now() - Number(sessionStorage.getItem('oauth-start'));
    sessionStorage.removeItem('oauth-start');
    async function finish() {
      if (result !== 'success' || age < 0 || age > 900000) throw new Error();
      const { data } = await axiosInstance.post<
        ApiResponse<CustomerSessionResponse>
      >('/v1/auth/refresh', null, { withCredentials: true });
      if (!data.success || !data.data?.accessToken || !data.data.customer?.id)
        throw new Error();
      customerTokenStorage.setSession(
        data.data.accessToken,
        data.data.customer,
      );
      navigate('/', { replace: true });
    }
    void finish().catch(() => setError(message(result)));
  }, [navigate]);
  return (
    <main className="mx-auto flex min-h-[60vh] max-w-md flex-col justify-center gap-5 px-6 text-center">
      <h1 className="text-2xl font-semibold">Đăng nhập tài khoản</h1>
      <p role="status" className="text-sm leading-6 text-neutral-600">
        {error || 'Đang xác nhận phiên đăng nhập…'}
      </p>
      {error && (
        <Link
          replace
          to="/auth/login"
          className="rounded-lg bg-black px-4 py-3 text-sm font-medium text-white"
        >
          Quay lại đăng nhập
        </Link>
      )}
    </main>
  );
}
