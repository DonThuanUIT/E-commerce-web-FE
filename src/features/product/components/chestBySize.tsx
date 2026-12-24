import { msg } from '../../../shared/i18n/language.ts';
import { findProductSize } from '../../measurements/utils/sizeRecommendation';
import { usePublicSizeChart, type SizeChartRow } from '../../sizeChart';

function chestRange({ chestMin, chestMax }: SizeChartRow): string | null {
  if (chestMin !== null && chestMax !== null) return `${chestMin}-${chestMax}`;
  if (chestMin !== null) return msg('From {0}', chestMin);
  if (chestMax !== null) return msg('Up to {0}', chestMax);
  return null;
}

/** Chest of every size on sale, from the size chart. Shows nothing when the chart has none. */
export function ChestBySize({
  sizeChartId,
  sizes,
  selectedSize,
}: {
  sizeChartId: string | null;
  sizes: string[];
  selectedSize: string;
}) {
  const { data: chart } = usePublicSizeChart(sizeChartId);
  const chests = sizes.flatMap((size) => {
    const row = chart?.rows.find((r) => findProductSize([size], r.sizeCode));
    const range = row && chestRange(row);
    return range ? [{ size, range }] : [];
  });
  if (chests.length === 0) return null;

  return (
    <p className="shop-sub pt-3">
      <span className="block">{msg('Chest by size (cm):')}</span>
      {chests.map(({ size, range }, index) => (
        <span key={size}>
          <span
            className={`whitespace-nowrap ${
              size === selectedSize ? 'font-medium text-ink' : ''
            }`}
          >
            {size} {range}
          </span>
          {index < chests.length - 1 && ', '}
        </span>
      ))}
    </p>
  );
}
