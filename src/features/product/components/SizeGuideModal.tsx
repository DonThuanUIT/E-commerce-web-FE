import { msg } from '../../../shared/i18n/language.ts';
import { Dialog } from '../../../shared/components/Dialog';
import { buildSizeChartTable, usePublicSizeChart } from '../../sizeChart';

interface SizeGuideModalProps {
  /** Runs on Escape, the backdrop or either close button. */
  onClose: () => void;
  productName: string;
  /** Size chart assigned to the product, or null when it has none. */
  sizeChartId: string | null;
  /** Its row stands out in the table. */
  selectedSize: string;
}

const HOW_TO = [
  [
    msg('Chest'),
    msg(
      'Measure around the fullest part of your chest, keeping the tape level.',
    ),
  ],
  [
    msg('Waist'),
    msg('Measure your natural waist without tightening the tape.'),
  ],
  [
    msg('Hips'),
    msg('Stand with feet together and measure the fullest part of your hips.'),
  ],
];

/** Size chart of the product and how to take measurements. Mount it only while open. */
export function SizeGuideModal({
  onClose,
  productName,
  sizeChartId,
  selectedSize,
}: SizeGuideModalProps) {
  return (
    <Dialog title={msg('Size & Fit Guide')} variant="wide" onClose={onClose}>
      <p className="shop-sub -mt-3 pb-5 wrap-anywhere">{productName}</p>
      <SizeChartSection sizeChartId={sizeChartId} selectedSize={selectedSize} />

      <h3 className="shop-h3 pt-6 pb-2">{msg('How to take measurements')}</h3>
      <dl className="text-sm leading-5">
        {HOW_TO.map(([area, text]) => (
          <div
            key={area}
            className="grid grid-cols-[72px_minmax(0,1fr)] gap-2 py-1"
          >
            <dt className="font-medium">{area}</dt>
            <dd className="text-ink-soft">{text}</dd>
          </div>
        ))}
      </dl>

      <button
        type="button"
        onClick={onClose}
        className="shop-btn mt-6 max-sm:w-full"
      >
        {msg('Back to size selection')}
      </button>
    </Dialog>
  );
}

/** Table, or a loading, error or "no chart" message. A chart without rows is no chart. */
function SizeChartSection({
  sizeChartId,
  selectedSize,
}: {
  sizeChartId: string | null;
  selectedSize: string;
}) {
  const chart = usePublicSizeChart(sizeChartId);

  if (!sizeChartId || chart.data?.rows.length === 0) {
    return <p className="shop-note">{msg('No size chart available.')}</p>;
  }

  if (chart.data) {
    const { columns, rows } = buildSizeChartTable(chart.data.rows);
    const isSelected = (size: string) =>
      size.trim().toLowerCase() === selectedSize.trim().toLowerCase();
    return (
      <div className="overflow-x-auto">
        <table className="w-full text-center text-sm leading-5 tabular-nums">
          <caption className="pb-3 text-left text-[15px] font-medium">
            {chart.data.name}
          </caption>
          <thead className="border-y border-line text-ink-soft">
            <tr>
              {[msg('Size'), ...columns].map((label) => (
                <th
                  key={label}
                  scope="col"
                  className="px-2 py-2.5 align-bottom font-normal"
                >
                  {label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map(({ size, cells }) => (
              <tr
                key={size}
                className={`border-b border-line ${
                  isSelected(size) ? 'bg-ground font-semibold' : ''
                }`}
              >
                <th scope="row" className="px-2 py-3 font-semibold">
                  {size}
                </th>
                {cells.map((cell, index) => (
                  <td
                    key={columns[index]}
                    className="px-2 py-3 whitespace-nowrap"
                  >
                    {cell}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  if (chart.isError) {
    return (
      <div
        role="alert"
        className="shop-note flex flex-wrap items-center justify-between gap-x-4 py-2"
      >
        <p>{msg('Could not load size chart.')}</p>
        <button
          type="button"
          disabled={chart.isFetching}
          onClick={() => void chart.refetch()}
          className="shop-link"
        >
          {chart.isFetching ? msg('Loading…') : msg('Retry')}
        </button>
      </div>
    );
  }

  return (
    <p role="status" className="shop-note">
      {msg('Loading size chart…')}
    </p>
  );
}
