import { useEffect, useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Check, KeyRound, Mail } from 'lucide-react';
import { ApiRequestError } from '../../../shared/api/apiRequestError';
import { authService } from '../services/authService';
import { customerTokenStorage } from '../utils/customerTokenStorage';
import { passwordProblem } from '../utils/validation';
import { PasswordFields } from './passwordFields';

export function PasswordRecovery({ reset = false }: { reset?: boolean }) {
  const [params, setParams] = useSearchParams();
  const [token] = useState(() => params.get('token')?.trim());
  const [invalid, setInvalid] = useState(reset && !token);
  const [pending, setPending] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => {
    if (reset && params.has('token')) setParams({}, { replace: true });
  }, [params, reset, setParams]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const data = new FormData(event.currentTarget);
    const problem = reset && passwordProblem(data);
    if (problem) {
      setError(problem);
      return;
    }
    setPending(true);
    setError('');
    try {
      if (reset) {
        if (!token) {
          setInvalid(true);
          return;
        }
        await authService.resetPassword(token, String(data.get('newPassword')));
        customerTokenStorage.clear();
      } else await authService.forgotPassword(String(data.get('email')).trim());
      setDone(true);
    } catch (e) {
      if (e instanceof ApiRequestError && e.code === 'INVALID_RESET_TOKEN')
        setInvalid(true);
      else if (e instanceof ApiRequestError && e.code === 'PASSWORD_UNCHANGED')
        setError('Hãy chọn mật khẩu khác mật khẩu cũ.');
      else if (e instanceof ApiRequestError && e.status === 429)
        setError('Bạn đã gửi nhiều yêu cầu. Vui lòng thử lại sau.');
      else setError('Chưa thể xử lý yêu cầu. Vui lòng thử lại.');
    } finally {
      setPending(false);
    }
  }
  const action =
    'flex min-h-12 w-full cursor-pointer items-center justify-center rounded-lg bg-black px-5 text-sm font-semibold text-white hover:bg-neutral-800 disabled:opacity-60';
  return (
    <main className="font-sans flex min-h-screen flex-col bg-white lg:flex-row">
      <div className="relative hidden w-1/2 bg-neutral-100 lg:block">
        <img
          src="/images/atelier-hero.png"
          alt=""
          className="absolute inset-0 h-full w-full object-cover object-center"
        />
        <span className="absolute bottom-10 left-10 bg-white px-5 py-3 text-sm font-semibold tracking-[0.3em]">
          ATELIER
        </span>
      </div>
      <div className="flex w-full flex-1 flex-col px-6 py-8 sm:px-12 lg:w-1/2">
        <Link
          to="/auth/login"
          className="inline-flex w-fit items-center gap-2 text-xs font-medium tracking-wider text-neutral-600 uppercase hover:text-black"
        >
          <ArrowLeft size={16} />
          Quay lại đăng nhập
        </Link>
        <section className="m-auto w-full max-w-md py-10">
          <div className="mb-6 flex h-12 w-12 items-center justify-center rounded-full bg-neutral-100">
            {done ? <Check /> : reset ? <KeyRound /> : <Mail />}
          </div>
          <h1 className="text-3xl tracking-tight sm:text-4xl">
            {done
              ? reset
                ? 'Đã đặt lại mật khẩu'
                : 'Kiểm tra email của bạn'
              : invalid
                ? 'Liên kết không hợp lệ'
                : reset
                  ? 'Đặt lại mật khẩu'
                  : 'Quên mật khẩu?'}
          </h1>
          {invalid ? (
            <>
              <p role="alert" className="my-6 text-sm leading-6">
                Liên kết bị thiếu, đã hết hạn hoặc đã được sử dụng. Hãy yêu cầu
                liên kết mới.
              </p>
              <Link className={action} to="/auth/forgot-password">
                Yêu cầu liên kết mới
              </Link>
            </>
          ) : done ? (
            <>
              <p role="status" className="my-6 text-sm leading-6">
                {reset
                  ? 'Các phiên cũ đã kết thúc. Hãy đăng nhập bằng mật khẩu mới.'
                  : 'Nếu tài khoản đủ điều kiện, bạn sẽ nhận được liên kết đặt lại mật khẩu. Hãy kiểm tra cả thư rác.'}
              </p>
              {reset ? (
                <a className={action} href="/auth/login">
                  Đăng nhập
                </a>
              ) : (
                <button className={action} onClick={() => setDone(false)}>
                  Nhập lại email
                </button>
              )}
            </>
          ) : (
            <>
              <p className="mt-3 mb-7 text-sm leading-6 text-neutral-600">
                {reset
                  ? 'Chọn mật khẩu mới khác với mật khẩu cũ. Sau khi lưu, bạn cần đăng nhập lại trên mọi thiết bị.'
                  : 'Nhập email đã đăng ký để nhận liên kết đặt lại mật khẩu dùng một lần.'}
              </p>
              <form
                className="space-y-5"
                onSubmit={submit}
                onChange={() => setError('')}
              >
                <fieldset disabled={pending} className="space-y-5">
                  {reset ? (
                    <PasswordFields />
                  ) : (
                    <label className="block text-sm font-medium">
                      Địa chỉ email
                      <input
                        type="email"
                        name="email"
                        required
                        maxLength={255}
                        autoComplete="email"
                        placeholder="ten@example.com"
                        className="mt-2 block w-full rounded-lg border border-neutral-300 px-3 py-3 text-base focus:ring-1 focus:ring-black"
                      />
                    </label>
                  )}
                  {error && (
                    <p role="alert" className="text-sm text-rose-700">
                      {error}
                    </p>
                  )}
                  <button className={action} type="submit">
                    {pending
                      ? 'Đang xử lý…'
                      : reset
                        ? 'Lưu mật khẩu mới'
                        : 'Gửi liên kết'}
                  </button>
                </fieldset>
              </form>
            </>
          )}
        </section>
      </div>
    </main>
  );
}
