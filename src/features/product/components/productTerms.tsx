import type { ReactNode } from 'react';
import { msg } from '../../../shared/i18n/language.ts';
import { describeShippingFee, useStoreSettings } from '../../systemSettings';

/** Shipping and return policy from the store settings, and the code of the chosen variant. */
export function ProductTerms({ sku }: { sku?: string }) {
  const { data: storeSettings } = useStoreSettings();
  return (
    <dl className="mt-6 border-t border-line text-sm leading-5 empty:hidden">
      {storeSettings && (
        <>
          <DetailRow label={msg('Delivery terms')}>
            {describeShippingFee(storeSettings)}
          </DetailRow>
          <DetailRow label={msg('Return terms')}>
            {msg(
              'Returns accepted within {0} days of delivery.',
              storeSettings.returnWindowDays,
            )}
          </DetailRow>
        </>
      )}
      {sku && <DetailRow label={msg('Product code')}>{sku}</DetailRow>}
    </dl>
  );
}

function DetailRow({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="grid grid-cols-[88px_minmax(0,1fr)] gap-4 border-b border-line py-3">
      <dt className="text-ink-soft">{label}</dt>
      <dd className="wrap-anywhere">{children}</dd>
    </div>
  );
}
