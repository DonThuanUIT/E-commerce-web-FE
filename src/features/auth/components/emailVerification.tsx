import { useState, type FormEvent } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { useMutation, useQuery } from '@tanstack/react-query';
import { ArrowLeft, Check, Loader2, Mail } from 'lucide-react';
import { ApiRequestError } from '../../../shared/api/apiRequestError';
import { authService } from '../services/authService';
import { EditorialHero } from './editorialHero';

const ACTION =
  'flex min-h-12 w-full cursor-pointer items-center justify-center rounded-lg bg-black px-5 text-sm font-semibold text-white hover:bg-neutral-800 disabled:opacity-60';

/** Problem with the link itself, or null when the request failed and can be tried again. */
function linkProblem(error: unknown): string | null {
  switch (error instanceof ApiRequestError ? error.code : '') {
    case 'EXPIRED_VERIFICATION_TOKEN':
      return 'Liên kết đã quá 24 giờ nên hết hạn. Hãy nhận liên kết mới.';
    case 'TOKEN_ALREADY_USED':
      return 'Liên kết này đã được dùng hoặc đã có liên kết mới hơn. Hãy thử đăng nhập; nếu chưa được, nhận liên kết mới.';
    case 'INVALID_VERIFICATION_TOKEN':
    case 'VALIDATION_ERROR':
      return 'Liên kết không đúng hoặc bị thiếu ký tự. Hãy mở lại từ email hoặc nhận liên kết mới.';
    default:
      return null;
  }
}

/** Landing page of the link in the registration email; without a token it only offers a new link. */
export function EmailVerification() {
  const [params] = useSearchParams();
  const token = params.get('token')?.trim() ?? '';
  // A token works once, so the result is kept and never requested again on its own.
  const verification = useQuery({
    queryKey: ['verify-email', token],
    queryFn: () => authService.verifyEmail(token),
    enabled: Boolean(token),
    retry: false,
    staleTime: Infinity,
    refetchOnMount: false,
    refetchOnReconnect: false,
    refetchOnWindowFocus: false,
  });

  const verified =
    verification.isSuccess ||
    (verification.error instanceof ApiRequestError &&
      verification.error.code === 'EMAIL_ALREADY_VERIFIED');
  const problem = verification.isError ? linkProblem(verification.error) : null;

  let icon = <Mail />;
  let title = 'Nhận liên kết xác minh';
  let body = (
    <ResendForm hint="Nhập email đã đăng ký. Liên kết mới sẽ thay thế các liên kết cũ." />
  );
  if (token && verification.isFetching) {
    icon = <Loader2 className="motion-safe:animate-spin" />;
    title = 'Đang xác minh email';
    body = (
      <p role="status" className="mt-4 text-base leading-7 text-neutral-600">
        Vui lòng chờ trong giây lát.
      </p>
    );
  } else if (verified) {
    icon = <Check />;
    title = 'Email đã được xác minh';
    body = (
      <>
        <p role="status" className="my-6 text-base leading-7 text-neutral-600">
          Tài khoản đã sẵn sàng. Bạn có thể đăng nhập để mua hàng.
        </p>
        <Link className={ACTION} to="/auth/login">
          Đăng nhập
        </Link>
      </>
    );
  } else if (problem) {
    title = 'Cần liên kết mới';
    body = <ResendForm problem={problem} />;
  } else if (verification.isError) {
    title = 'Chưa xác minh được';
    body = (
      <>
        <p role="alert" className="my-6 text-base leading-7">
          Hiện chưa kết nối được tới máy chủ. Vui lòng thử lại.
        </p>
        <button
          type="button"
          className={ACTION}
          onClick={() => verification.refetch()}
        >
          Thử lại
        </button>
      </>
    );
  }

  return (
    <main className="flex min-h-screen flex-col bg-white lg:flex-row">
      <EditorialHero />
      <div className="flex w-full flex-1 flex-col px-6 py-5 sm:px-12 sm:py-7 lg:w-1/2">
        <Link
          to="/auth/login"
          className="inline-flex w-fit items-center gap-2 text-xs font-medium tracking-wider text-neutral-600 uppercase hover:text-black"
        >
          <ArrowLeft size={16} aria-hidden />
          Quay lại đăng nhập
        </Link>
        <section className="m-auto w-full max-w-md py-10">
          <div
            aria-hidden
            className="mb-6 flex h-12 w-12 items-center justify-center rounded-full bg-stone-100"
          >
            {icon}
          </div>
          <h1 className="text-3xl tracking-tight sm:text-4xl">{title}</h1>
          {body}
        </section>
      </div>
    </main>
  );
}

function ResendForm({ hint, problem }: { hint?: string; problem?: string }) {
  const location = useLocation();
  // Registration and login pass the address the customer just typed.
  const [email, setEmail] = useState(
    () => (location.state as { email?: string } | null)?.email ?? '',
  );
  const resend = useMutation({ mutationFn: authService.resendVerification });

  if (resend.isSuccess) {
    return (
      <>
        <p role="status" className="my-6 text-base leading-7 text-neutral-600">
          Nếu{' '}
          <strong className="break-all text-black">{resend.variables}</strong>{' '}
          thuộc tài khoản chưa xác minh, bạn sẽ nhận được liên kết mới. Hãy kiểm
          tra cả thư rác.
        </p>
        <button type="button" className={ACTION} onClick={() => resend.reset()}>
          Nhập lại email
        </button>
      </>
    );
  }

  return (
    <>
      {problem && (
        <p role="alert" className="mt-4 text-base leading-7">
          {problem}
        </p>
      )}
      {hint && (
        <p className="mt-4 text-base leading-7 text-neutral-600">{hint}</p>
      )}
      <form
        className="mt-6 space-y-5"
        onSubmit={(event: FormEvent) => {
          event.preventDefault();
          resend.mutate(email.trim());
        }}
      >
        <label className="block text-sm font-medium">
          Địa chỉ email
          <input
            type="email"
            name="email"
            required
            maxLength={255}
            autoComplete="email"
            placeholder="ten@example.com"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className="mt-2 block w-full rounded-lg border border-neutral-300 px-3 py-3 text-base focus:ring-1 focus:ring-black"
          />
        </label>
        {resend.isError && (
          <p role="alert" className="text-sm text-rose-700">
            {resend.error instanceof ApiRequestError &&
            resend.error.status === 429
              ? 'Bạn đã gửi nhiều yêu cầu. Vui lòng thử lại sau 15 phút.'
              : 'Chưa gửi được yêu cầu. Vui lòng thử lại.'}
          </p>
        )}
        <button className={ACTION} type="submit" disabled={resend.isPending}>
          {resend.isPending ? 'Đang gửi…' : 'Gửi liên kết mới'}
        </button>
      </form>
    </>
  );
}
