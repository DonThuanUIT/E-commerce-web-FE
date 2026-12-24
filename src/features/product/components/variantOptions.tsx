import { attributeLabel } from '../../../shared/i18n/labels.ts';
import { msg } from '../../../shared/i18n/language.ts';

/** Color circles; the name of the chosen one is written above them. */
export function ColorOptions({
  options,
  selected,
  onSelect,
}: {
  options: { value: string; colorHex: string | null }[];
  selected: string;
  onSelect: (value: string) => void;
}) {
  return (
    <>
      <p className="mt-5 pb-1.5 text-sm leading-5 text-ink-soft">
        {msg('Color')}:{' '}
        <span className="text-ink">{attributeLabel(selected)}</span>
      </p>
      <div
        role="group"
        aria-label={msg('Color')}
        className="-ml-1 flex flex-wrap gap-2"
      >
        {options.map((opt) => {
          const isSelected = selected === opt.value;
          return (
            <button
              key={opt.value}
              type="button"
              title={attributeLabel(opt.value)}
              aria-label={attributeLabel(opt.value)}
              aria-pressed={isSelected}
              onClick={() => onSelect(opt.value)}
              className="flex size-11 cursor-pointer items-center justify-center rounded-full"
            >
              <span
                className={`rounded-full border border-black/20 ${
                  isSelected ? 'size-8 ring-2 ring-ink ring-offset-3' : 'size-9'
                }`}
                style={{
                  backgroundColor: opt.colorHex || 'var(--color-ink)',
                }}
              />
            </button>
          );
        })}
      </div>
    </>
  );
}

// A sold-out size is crossed out. The line is a gradient, so it follows the button size.
const SIZE_BUTTON =
  'block h-12 w-full min-w-15 cursor-pointer border border-field px-2 font-price text-lg leading-6 font-bold hover:border-ink aria-pressed:border-ink aria-pressed:ring-2 aria-pressed:ring-ink aria-pressed:ring-offset-2 aria-pressed:not-disabled:bg-ink aria-pressed:not-disabled:text-white focus-visible:outline-ink aria-pressed:focus-visible:outline-offset-5 disabled:cursor-default disabled:border-field disabled:text-ink-soft disabled:bg-[linear-gradient(to_top_right,transparent_calc(50%-0.7px),var(--color-field)_calc(50%-0.7px),var(--color-field)_calc(50%+0.7px),transparent_calc(50%+0.7px))]';

/** Size buttons. A size without stock in the chosen color cannot be picked. */
export function SizeOptions({
  sizes,
  selected,
  colorLabel,
  stockOfSize,
  onSelect,
}: {
  sizes: string[];
  selected: string;
  colorLabel: string;
  stockOfSize: (size: string) => number;
  onSelect: (size: string) => void;
}) {
  return (
    <>
      <p className="mt-5 pb-2.5 text-sm leading-5 text-ink-soft">
        {msg('Size')}: <span className="text-ink">{selected}</span>
      </p>
      <div
        role="group"
        aria-label={msg('Size')}
        className="flex flex-wrap gap-x-3 gap-y-2"
      >
        {sizes.map((size) => {
          const stock = stockOfSize(size);
          const isSizeOutOfStock = stock <= 0;
          const isLowStock = stock > 0 && stock <= 5;
          const title = isSizeOutOfStock
            ? msg('Size {0} in {1} is currently out of stock', size, colorLabel)
            : msg('Size {0} — {1} pieces in stock', size, stock);

          return (
            <div key={size} className="min-w-15 text-center">
              <button
                type="button"
                disabled={isSizeOutOfStock}
                aria-pressed={selected === size}
                aria-label={title}
                title={title}
                onClick={() => onSelect(size)}
                className={SIZE_BUTTON}
              >
                {size}
              </button>
              {(isSizeOutOfStock || isLowStock) && (
                <span className="block pt-[7px] text-[13px] leading-[18px] whitespace-nowrap text-ink-soft">
                  {isSizeOutOfStock ? msg('Sold Out') : msg('{0} left', stock)}
                </span>
              )}
            </div>
          );
        })}
      </div>
    </>
  );
}
