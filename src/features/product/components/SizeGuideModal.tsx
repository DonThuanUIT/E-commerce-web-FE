import { msg } from '../../../shared/i18n/language.ts';
import React, { useLayoutEffect, useRef } from 'react';
import { X } from 'lucide-react';
import { buildSizeChartTable, usePublicSizeChart } from '../../sizeChart';

/** Product shown in the size guide and the dialog's visibility. */
interface SizeGuideModalProps {
  isOpen: boolean;
  /** Runs on Escape, the backdrop or either close button. */
  onClose: () => void;
  productName: string;
  /** Size chart assigned to the product, or null when it has none. */
  sizeChartId: string | null;
  /** Size to highlight in the chart. */
  selectedSize?: string;
}

const MEASURING_TIPS = [
  [
    msg('Chest'),
    msg(
      'Measure around the fullest part of your chest, keeping the tape level.',
    ),
  ],
  [
    msg('Waistline'),
    msg('Measure your natural waist without tightening the tape.'),
  ],
  [
    msg('Hips'),
    msg('Stand with feet together and measure the fullest part of your hips.'),
  ],
];

/**
 * Size chart assigned to the product and how to take body measurements.
 *
 * @param {SizeGuideModalProps} props - Product, its size chart and visibility.
 * @returns {React.JSX.Element | null} Modal, or null while closed.
 */
export const SizeGuideModal: React.FC<SizeGuideModalProps> = ({
  isOpen,
  ...guide
}) => (isOpen ? <SizeGuideDialog {...guide} /> : null);

/** The open dialog; it sits in the top layer, above the sticky page header. */
function SizeGuideDialog({
  onClose,
  productName,
  sizeChartId,
  selectedSize,
}: Omit<SizeGuideModalProps, 'isOpen'>) {
  const dialog = useRef<HTMLDialogElement>(null);

  // Closing before React detaches the dialog lets the browser restore focus.
  useLayoutEffect(() => {
    const node = dialog.current;
    node?.showModal();
    document.body.style.overflow = 'hidden';
    return () => {
      node?.close();
      document.body.style.overflow = 'unset';
    };
  }, []);

  return (
    <dialog
      ref={dialog}
      aria-labelledby="size-guide-title"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      className="dialog-panel m-auto max-h-[92dvh] w-[min(94vw,760px)] max-w-none overscroll-contain"
    >
      <div className="sticky top-0 z-10 flex items-start justify-between gap-4 bg-white pt-4 pr-2.5 pb-3 pl-5 sm:pt-6 sm:pr-5 sm:pl-8">
        <div className="min-w-0">
          <h2 id="size-guide-title" className="type-h2">
            {msg('Size & Fit Guide')}
          </h2>
          <p className="pt-1 wrap-break-word text-ink-soft">{productName}</p>
        </div>
        <button
          type="button"
          aria-label={msg('Close')}
          onClick={onClose}
          className="btn-icon"
        >
          <X aria-hidden="true" className="size-5.5" strokeWidth={1.6} />
        </button>
      </div>

      <div className="px-5 pb-6 sm:px-8 sm:pb-8">
        <p className="pt-1 pb-3 text-sm text-ink-soft">
          {msg('Body measurements in cm, weight in kg.')}
        </p>
        <SizeChartSection
          sizeChartId={sizeChartId}
          selectedSize={selectedSize}
        />

        <h3 className="type-h3 pt-9 pb-3">
          {msg('How to take your measurements')}
        </h3>
        <dl className="grid gap-3 text-[15px] leading-5.5">
          {MEASURING_TIPS.map(([name, tip]) => (
            <div
              key={name}
              className="grid grid-cols-[56px_minmax(0,1fr)] gap-3"
            >
              <dt className="font-semibold">{name}</dt>
              <dd className="text-ink-mid">{tip}</dd>
            </div>
          ))}
        </dl>

        <button
          type="button"
          onClick={onClose}
          className="btn btn-primary mt-8 w-full sm:w-auto"
        >
          {msg('Back to size selection')}
        </button>
      </div>
    </dialog>
  );
}

/**
 * Loads and prints one product's size chart.
 *
 * Mount it only while the guide is open; mounting starts the request.
 *
 * @param {{ sizeChartId: string | null; selectedSize?: string }} props - Chart
 * assigned to the product and the size to highlight.
 * @returns {React.JSX.Element} Table, or a loading, error or "no chart" message.
 * A chart without rows counts as no chart.
 */
function SizeChartSection({
  sizeChartId,
  selectedSize,
}: {
  sizeChartId: string | null;
  selectedSize?: string;
}) {
  const chart = usePublicSizeChart(sizeChartId);

  if (!sizeChartId || chart.data?.rows.length === 0) {
    return (
      <p className="border-y border-line py-6 text-ink-soft">
        {msg('No size chart available.')}
      </p>
    );
  }

  if (chart.data) {
    const { columns, rows } = buildSizeChartTable(chart.data.rows);
    return (
      <div className="overflow-x-auto">
        <table className="w-full text-left whitespace-nowrap">
          <thead className="border-b border-ink text-sm text-ink-mid">
            <tr>
              {[msg('Size'), ...columns].map((label) => (
                <th key={label} scope="col" className="px-3 py-2.5 font-medium">
                  {label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map(({ size, cells }) => (
              <tr
                key={size}
                className={`border-b border-line ${size === selectedSize ? 'bg-wine text-white' : ''}`}
              >
                <th scope="row" className="px-3 py-3 font-semibold">
                  {size}
                </th>
                {cells.map((cell, index) => (
                  <td key={columns[index]} className="px-3 py-3">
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
      <div role="alert" className="notice text-danger">
        <p>{msg('Could not load size chart.')}</p>
        <button
          type="button"
          disabled={chart.isFetching}
          onClick={() => void chart.refetch()}
          className="btn btn-text px-0"
        >
          {chart.isFetching ? msg('Loading…') : msg('Retry')}
        </button>
      </div>
    );
  }

  return (
    <p role="status" className="border-y border-line py-6 text-ink-soft">
      {msg('Loading size chart…')}
    </p>
  );
}
