import { ProductImage } from '../../../shared/components/ProductImage';
import { msg } from '../../../shared/i18n/language.ts';
import { formatVND } from '../../../shared/utils/formatters';

interface SummaryItemProps {
  imageUrl: string | null;
  name: string;
  options: string;
  quantity: number;
  lineTotal: number;
}

/** One product line in the order summary of checkout and the confirmation page. */
export function SummaryItem({
  imageUrl,
  name,
  options,
  quantity,
  lineTotal,
}: SummaryItemProps) {
  return (
    <li className="grid grid-cols-[72px_minmax(0,1fr)_auto] gap-3.5 border-b border-line py-3.5 text-sm leading-5">
      <ProductImage
        src={imageUrl}
        alt={name}
        className="h-24 w-18 bg-white object-cover"
      />
      <div className="wrap-anywhere">
        <p>{name}</p>
        <p className="text-ink-soft">{options}</p>
        <p className="text-ink-soft">{msg('Quantity: {0}', quantity)}</p>
      </div>
      <p className="shop-price text-[17px] leading-[22px]">
        {formatVND(lineTotal)}
      </p>
    </li>
  );
}
