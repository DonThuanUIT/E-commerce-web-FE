import { msg } from '../../../shared/i18n/language.ts';
import React, { useEffect } from 'react';
import { X, Ruler, Info, CheckCircle2 } from 'lucide-react';
import { buildSizeChartTable, usePublicSizeChart } from '../../sizeChart';

/** Product shown in the size guide and the dialog's visibility. */
interface SizeGuideModalProps {
  isOpen: boolean;
  /** Runs on Escape, the backdrop or either close button. */
  onClose: () => void;
  productName: string;
  /** Size chart assigned to the product, or null when it has none. */
  sizeChartId: string | null;
}

/**
 * Size & Fit Guide Modal component.
 *
 * Shows the size chart assigned to the product, how to take measurements and
 * fit advice. The chart is requested when the modal first opens.
 *
 * @param {SizeGuideModalProps} props - Product, its size chart and visibility.
 * @returns {React.JSX.Element | null} Modal, or null while closed.
 */
export const SizeGuideModal: React.FC<SizeGuideModalProps> = ({
  isOpen,
  onClose,
  productName,
  sizeChartId,
}) => {
  // Support closing with Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };

    if (isOpen) {
      document.addEventListener('keydown', handleKeyDown);
      document.body.style.overflow = 'hidden';
    }

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = 'unset';
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/70 p-4 transition-opacity duration-300"
      onClick={onClose}
    >
      <div
        className="relative flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-xs border border-line bg-white shadow-[0_16px_48px_rgb(36_18_26/0.16)]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-line px-6 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xs bg-mist-light text-ink">
              <Ruler className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-base font-bold text-ink">
                {msg('Size conversion & selection')}
              </h3>
              <p className="text-sm text-ink-soft">
                {msg('Atelier measuring guide')} {productName}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-xs text-ink-soft transition-colors hover:bg-mist-light hover:text-ink"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Modal Content */}
        <div className="space-y-6 overflow-y-auto px-6 py-5">
          {/* Section 1: Size Measurement Table */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-ink">
                {msg('Size chart (cm)')}
              </span>
              <span className="text-[13px] font-medium text-ink-soft">
                {msg('Four-way stretch')}
              </span>
            </div>

            <SizeChartSection sizeChartId={sizeChartId} />
          </div>

          {/* Section 2: How to Measure */}
          <div className="rounded-xs border border-line bg-mist-light/70 p-4">
            <h4 className="flex items-center gap-1.5 text-sm font-bold text-ink">
              <Info className="h-3.5 w-3.5 text-ink" />
              <span>{msg('How to measure')}</span>
            </h4>

            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="space-y-1 rounded-xs bg-white p-3">
                <span className="text-[13px] font-bold text-ink">
                  {msg('1. Chest')}
                </span>
                <p className="text-[13px] leading-relaxed text-ink-soft">
                  {msg('Measure around the fullest part of your chest.')}
                </p>
              </div>

              <div className="space-y-1 rounded-xs bg-white p-3">
                <span className="text-[13px] font-bold text-ink">
                  {msg('2. Waist')}
                </span>
                <p className="text-[13px] leading-relaxed text-ink-soft">
                  {msg('Measure around the narrowest part of your waist.')}
                </p>
              </div>

              <div className="space-y-1 rounded-xs bg-white p-3">
                <span className="text-[13px] font-bold text-ink">
                  {msg('3. Back length')}
                </span>
                <p className="text-[13px] leading-relaxed text-ink-soft">
                  {msg('Measure from the top of the shoulder seam to the hem.')}
                </p>
              </div>
            </div>
          </div>

          {/* Section 3: Silhouette & Fit Recommendation */}
          <div className="flex items-start gap-3 rounded-xs border border-ink/10 bg-ink/5 p-4 text-sm text-ink">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-ink" />
            <div className="space-y-1">
              <span className="font-semibold text-ink">
                {msg('Fit recommendation')}
              </span>
              <p className="text-ink-soft">{msg('Polo shirt fit guide')}</p>
            </div>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="flex items-center justify-end border-t border-line bg-mist-light px-6 py-3.5">
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-xs bg-wine px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-wine-deep"
          >
            {msg('Back to size selection')}
          </button>
        </div>
      </div>
    </div>
  );
};

/**
 * Loads and prints one product's size chart.
 *
 * Mount it only while the guide is open; mounting starts the request.
 *
 * @param {{ sizeChartId: string | null }} props - Chart assigned to the product.
 * @returns {React.JSX.Element} Table, or a loading, error or "no chart" message.
 * A chart without rows counts as no chart.
 */
function SizeChartSection({ sizeChartId }: { sizeChartId: string | null }) {
  const chart = usePublicSizeChart(sizeChartId);

  if (!sizeChartId || chart.data?.rows.length === 0) {
    return (
      <p className="rounded-xs border border-line px-4 py-8 text-center text-sm text-ink-soft">
        {msg('No size chart available.')}
      </p>
    );
  }

  if (chart.data) {
    const { columns, rows } = buildSizeChartTable(chart.data.rows);
    return (
      <div className="overflow-x-auto rounded-xs border border-line">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-line bg-mist-light text-ink">
            <tr>
              {[msg('Size'), ...columns].map((label) => (
                <th key={label} scope="col" className="px-4 py-3 font-semibold">
                  {label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {rows.map(({ size, cells }) => (
              <tr
                key={size}
                className="transition-colors hover:bg-mist-light/80"
              >
                <td className="px-4 py-3 font-bold text-ink">{size}</td>
                {cells.map((cell, index) => (
                  <td key={columns[index]} className="px-4 py-3 text-ink-soft">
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
        className="rounded-xs border border-line px-4 py-6 text-center text-sm text-ink-soft"
      >
        <p>{msg('Could not load size chart.')}</p>
        <button
          type="button"
          disabled={chart.isFetching}
          onClick={() => void chart.refetch()}
          className="mt-2 min-h-11 cursor-pointer px-3 font-semibold text-ink underline underline-offset-2 disabled:opacity-60"
        >
          {chart.isFetching ? msg('Loading…') : msg('Retry')}
        </button>
      </div>
    );
  }

  return (
    <p
      role="status"
      className="rounded-xs border border-line px-4 py-8 text-center text-sm text-ink-soft"
    >
      {msg('Loading size chart…')}
    </p>
  );
}
