import { msg } from '../../../shared/i18n/language.ts';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import { useSizeCharts } from '../../sizeChart';
import { useUpdateProductSizeChart } from '../hooks/useProductAdmin';
import type { ProductAdminSummary } from '../types/productAdmin';
import { getSizeChartUpdateMessage } from '../utils/productErrors';
import { ProductFormField, productInputClassName } from './productFormField';

/** Same lookup as the creation form, so both share one cached request. */
const sizeChartLookupParams = { page: 0, size: 200 };

/** Product being edited and dialog callbacks. */
interface ProductSizeChartDialogProps {
  /** Catalog row whose chart is changed. */
  product: ProductAdminSummary;
  /** Closes without saving; never called while a save is pending. */
  onClose: () => void;
  /** Called once after the server saved the change. */
  onSaved: () => void;
}

/**
 * Lets staff assign, change or clear the size chart of an existing product.
 * The current chart stays selectable while options load or fail to load.
 * @param {ProductSizeChartDialogProps} props - Product and callbacks.
 * @returns {React.JSX.Element} Modal dialog with the chart selection.
 */
export function ProductSizeChartDialog({
  product,
  onClose,
  onSaved,
}: ProductSizeChartDialogProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [selected, setSelected] = useState(product.sizeChartId ?? '');
  const charts = useSizeCharts(sizeChartLookupParams);
  const update = useUpdateProductSizeChart();

  const options = (charts.data?.items ?? []).map(({ id, name }) => ({
    id,
    name,
  }));
  if (
    product.sizeChartId &&
    !options.some(({ id }) => id === product.sizeChartId)
  ) {
    options.unshift({
      id: product.sizeChartId,
      name: product.sizeChartName ?? msg('Current size chart'),
    });
  }
  const unchanged = selected === (product.sizeChartId ?? '');
  const error = update.error ? getSizeChartUpdateMessage(update.error) : '';

  useEffect(() => {
    const node = dialog.current;
    node?.showModal();
    return () => node?.close();
  }, []);

  /**
   * Saves the selection; an empty value clears the chart.
   * @param {FormEvent<HTMLFormElement>} event - Dialog form submission.
   * @returns {void} Keeps the dialog open with feedback when saving fails.
   */
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (update.isPending || unchanged) return;
    update.mutate(
      { id: product.id, sizeChartId: selected || null },
      { onSuccess: onSaved, onError: () => void charts.refetch() },
    );
  }

  return (
    <dialog
      ref={dialog}
      aria-labelledby="product-size-chart-title"
      onCancel={(event) => {
        event.preventDefault();
        if (!update.isPending) onClose();
      }}
      className="fixed inset-0 m-auto max-h-[94dvh] w-[min(94vw,460px)] rounded-lg border border-[#e5e7eb] bg-surface-container-lowest p-5 text-on-surface shadow-xl backdrop:bg-black/50 sm:p-7"
    >
      <div className="flex items-center justify-between gap-3">
        <h2 id="product-size-chart-title" className="font-headline-sm">
          {msg('Size chart')}
        </h2>
        <button
          type="button"
          aria-label={msg('Close')}
          disabled={update.isPending}
          onClick={onClose}
          className="cursor-pointer rounded-lg p-2 text-secondary hover:bg-surface-container disabled:opacity-50"
        >
          <X aria-hidden="true" className="h-4 w-4" />
        </button>
      </div>
      <p className="mt-2 font-body text-sm break-words text-secondary">
        {product.name}
      </p>

      <form className="mt-5 space-y-5" onSubmit={submit}>
        <ProductFormField
          id="product-size-chart"
          label={msg('Assigned chart')}
          hint={msg(
            'Shoppers see this chart in the size guide and get size recommendations from it.',
          )}
          error={error}
        >
          <select
            id="product-size-chart"
            value={selected}
            disabled={update.isPending}
            onChange={(event) => {
              setSelected(event.target.value);
              update.reset();
            }}
            aria-invalid={Boolean(error)}
            aria-describedby={`product-size-chart-hint${error ? ' product-size-chart-error' : ''}`}
            className={productInputClassName}
          >
            <option value="">{msg('No size chart')}</option>
            {options.map((chart) => (
              <option key={chart.id} value={chart.id}>
                {chart.name}
              </option>
            ))}
          </select>
        </ProductFormField>
        {charts.isPending && (
          <p role="status" className="font-body text-xs text-secondary">
            {msg('Loading size charts…')}
          </p>
        )}
        {charts.isError && (
          <div role="alert" className="space-y-2 font-body text-xs text-error">
            <p>{msg('Size charts could not be loaded.')}</p>
            <button
              type="button"
              disabled={charts.isFetching}
              onClick={() => void charts.refetch()}
              className="cursor-pointer underline underline-offset-4 disabled:opacity-50"
            >
              {charts.isFetching ? msg('Retrying…') : msg('Retry size charts')}
            </button>
          </div>
        )}
        <div className="flex justify-end gap-3">
          <button
            type="button"
            disabled={update.isPending}
            onClick={onClose}
            className="cursor-pointer rounded-lg border border-outline-variant px-4 py-2.5 font-label-md uppercase tracking-wider text-secondary hover:bg-surface-container disabled:opacity-50"
          >
            {msg('Cancel')}
          </button>
          <button
            type="submit"
            disabled={update.isPending || unchanged}
            className="cursor-pointer rounded-lg bg-primary px-4 py-2.5 font-label-md uppercase tracking-wider text-on-primary hover:bg-neutral-800 disabled:cursor-default disabled:opacity-50"
          >
            {update.isPending ? msg('Saving…') : msg('Save')}
          </button>
        </div>
      </form>
    </dialog>
  );
}
