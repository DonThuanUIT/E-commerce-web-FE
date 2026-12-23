import { msg } from '../shared/i18n/language.ts';
export function RouteLoading() {
  return (
    <div
      role="status"
      className="grid min-h-[50vh] place-items-center text-sm text-neutral-600"
    >
      {msg('Loading page…')}
    </div>
  );
}
