import { attributeLabel } from '../../../shared/i18n/labels.ts';
import { msg, uiLocale } from '../../../shared/i18n/language.ts';
import React, { useId, useState } from 'react';
import { Link } from 'react-router-dom';
import { Minus, Plus } from 'lucide-react';
import { Tape } from '../../../shared/components/tape';
import { formatVND } from '../../../shared/utils/formatters';
import { sortBySize } from '../../../shared/utils/sizeOrder';
import type {
  CategoryTreeNode,
  ProductFilterOptions,
} from '../types/catalogType';

interface CatalogFilterSidebarProps {
  categories: CategoryTreeNode[];
  activeCategorySlug?: string;
  filterOptions?: ProductFilterOptions;
  selectedAttributeIds: string[];
  minPrice?: number | null;
  maxPrice?: number | null;
  inStockOnly: boolean;
  onToggleAttribute: (valueId: string) => void;
  onApplyPriceRange: (min: number | null, max: number | null) => void;
  onToggleInStock: (checked: boolean) => void;
}

const HEADING_CLASS = 'pb-2 font-semibold';
const SECTION_CLASS = 'border-t border-line pt-4 pb-5';
const MILLION = 1_000_000;

/** Short price printed on the tape, such as "2 triệu". */
const priceMark = (value: number) =>
  value >= MILLION
    ? msg('{0} million', (value / MILLION).toLocaleString(uiLocale))
    : formatVND(value);

/** Selected price range in words. */
function priceSummary(min?: number | null, max?: number | null): string {
  const hasMin = min !== null && min !== undefined;
  const hasMax = max !== null && max !== undefined;
  if (hasMin && hasMax) return `${formatVND(min)} – ${formatVND(max)}`;
  if (hasMin) return msg('From {0}', formatVND(min));
  if (hasMax) return msg('Up to {0}', formatVND(max));
  return msg('All prices');
}

/**
 * Selected price range on a tape that ends just above the dearest product of
 * the category.
 */
function PriceTape({
  dearest,
  min,
  max,
}: {
  dearest: number;
  min?: number | null;
  max?: number | null;
}) {
  const step = dearest > MILLION ? MILLION : MILLION / 10;
  const end = Math.ceil(dearest / step) * step;
  const marks = [min, max].filter(
    (value): value is number => typeof value === 'number',
  );
  // A mark would cross the printed number it lands on.
  const free = (from: number, to: number) =>
    !marks.some((mark) => mark / end >= from && mark / end <= to);

  return (
    <Tape
      label={`${msg('Price scale up to {0}', formatVND(end))}. ${priceSummary(min, max)}`}
      max={end}
      ticks={20}
      majorTicks={4}
      labels={[
        ...(free(0, 0.1) ? [{ at: 0, text: '0' }] : []),
        ...(end >= MILLION * 2 && free(0.48, 0.72)
          ? [{ at: end / 2, text: priceMark(end / 2) }]
          : []),
        ...(free(0.72, 1)
          ? [{ at: end, text: priceMark(end), side: 'left' as const }]
          : []),
      ]}
      marks={marks}
      fill={
        typeof max === 'number' && typeof min !== 'number' ? max : undefined
      }
    />
  );
}

interface PriceRangeFormProps {
  initialMin: number | null | undefined;
  initialMax: number | null | undefined;
  onApply: (min: number | null, max: number | null) => void;
}

const PriceRangeForm: React.FC<PriceRangeFormProps> = ({
  initialMin,
  initialMax,
  onApply,
}) => {
  const id = useId();
  const [minInput, setMinInput] = useState(
    initialMin !== null && initialMin !== undefined ? String(initialMin) : '',
  );
  const [maxInput, setMaxInput] = useState(
    initialMax !== null && initialMax !== undefined ? String(initialMax) : '',
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedMin = minInput.trim() ? Number(minInput.trim()) : null;
    const parsedMax = maxInput.trim() ? Number(maxInput.trim()) : null;
    onApply(
      parsedMin !== null && !Number.isNaN(parsedMin) && parsedMin >= 0
        ? parsedMin
        : null,
      parsedMax !== null && !Number.isNaN(parsedMax) && parsedMax >= 0
        ? parsedMax
        : null,
    );
  };

  return (
    <form onSubmit={handleSubmit} className="pt-4">
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label htmlFor={`${id}-min`} className="field-label">
            {msg('From (VND)')}
          </label>
          <input
            id={`${id}-min`}
            type="number"
            min={0}
            step={10000}
            value={minInput}
            onChange={(e) => setMinInput(e.target.value)}
            placeholder="0"
            className="field px-2.5"
          />
        </div>
        <div>
          <label htmlFor={`${id}-max`} className="field-label">
            {msg('To (VND)')}
          </label>
          <input
            id={`${id}-max`}
            type="number"
            min={0}
            step={10000}
            value={maxInput}
            onChange={(e) => setMaxInput(e.target.value)}
            placeholder="5.000.000"
            className="field px-2.5"
          />
        </div>
      </div>
      <button type="submit" className="btn btn-outline mt-3 min-h-11 w-full">
        {msg('Apply price')}
      </button>
    </form>
  );
};

/**
 * Product filters: category tree, price range, colors, sizes and stock. The
 * heading and the reset button belong to the place that shows them.
 *
 * @param {CatalogFilterSidebarProps} props - Current filters and their handlers.
 * @returns {React.JSX.Element} Unframed column of filter groups.
 */
export const CatalogFilterSidebar: React.FC<CatalogFilterSidebarProps> = ({
  categories,
  activeCategorySlug,
  filterOptions,
  selectedAttributeIds,
  minPrice,
  maxPrice,
  inStockOnly,
  onToggleAttribute,
  onApplyPriceRange,
  onToggleInStock,
}) => {
  const linkClass = (active: boolean) =>
    `flex min-h-11 items-center justify-between gap-2 hover:text-wine ${
      active ? 'font-semibold text-wine' : ''
    }`;

  return (
    <aside aria-label={msg('Product filters')}>
      {/* 1. Category Tree */}
      <section className={SECTION_CLASS}>
        <h3 className={HEADING_CLASS}>{msg('Category')}</h3>
        <ul>
          <li>
            <Link
              to="/products"
              aria-current={!activeCategorySlug ? 'page' : undefined}
              className={linkClass(!activeCategorySlug)}
            >
              {msg('All products')}
            </Link>
          </li>
          {categories.map((cat) => {
            const hasChildren = cat.children && cat.children.length > 0;
            const isOpen =
              activeCategorySlug === cat.slug ||
              Boolean(
                cat.children?.some(({ slug }) => slug === activeCategorySlug),
              );
            const BranchIcon = isOpen ? Minus : Plus;

            return (
              <li key={cat.id}>
                <Link
                  to={`/categories/${cat.slug}`}
                  aria-current={
                    activeCategorySlug === cat.slug ? 'page' : undefined
                  }
                  className={linkClass(activeCategorySlug === cat.slug)}
                >
                  {cat.name}
                  {hasChildren && (
                    <BranchIcon
                      aria-hidden="true"
                      className="size-3.5 shrink-0"
                      strokeWidth={1.8}
                    />
                  )}
                </Link>
                {hasChildren && isOpen && (
                  <ul className="pl-4 max-lg:grid max-lg:grid-cols-2 max-lg:gap-x-5">
                    {cat.children.map((child) => (
                      <li key={child.id}>
                        <Link
                          to={`/categories/${child.slug}`}
                          aria-current={
                            activeCategorySlug === child.slug
                              ? 'page'
                              : undefined
                          }
                          className={`text-[15px] ${linkClass(activeCategorySlug === child.slug)}`}
                        >
                          {child.name}
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            );
          })}
        </ul>
      </section>

      {/* 2. Price Range */}
      <section className={SECTION_CLASS}>
        <div className="flex flex-wrap items-baseline justify-between gap-x-3">
          <h3 className={HEADING_CLASS}>{msg('Price range')}</h3>
          <p className="pb-2 text-sm text-ink-soft">
            {priceSummary(minPrice, maxPrice)}
          </p>
        </div>
        {filterOptions?.maxPrice ? (
          <PriceTape
            dearest={filterOptions.maxPrice}
            min={minPrice}
            max={maxPrice}
          />
        ) : null}
        <PriceRangeForm
          key={`${minPrice ?? ''}-${maxPrice ?? ''}`}
          initialMin={minPrice}
          initialMax={maxPrice}
          onApply={onApplyPriceRange}
        />
      </section>

      {/* 3. Dynamic Variant Attributes (available inside a category) */}
      {filterOptions &&
        filterOptions.attributes.map((attr) => {
          const isColorAttr =
            attr.values.some((v) => Boolean(v.colorHex)) ||
            attr.name.toLowerCase().includes('màu') ||
            attr.name.toLowerCase().includes('color');

          return (
            <section key={attr.id} className={SECTION_CLASS}>
              <h3 className={HEADING_CLASS}>{attributeLabel(attr.name)}</h3>

              <div
                className={
                  isColorAttr
                    ? 'grid grid-cols-3 gap-x-3 lg:grid-cols-2'
                    : 'grid grid-cols-4 pt-px pl-px'
                }
              >
                {sortBySize(attr.values, ({ value }) => value).map((val) => {
                  const active = selectedAttributeIds.includes(val.id);
                  if (isColorAttr && val.colorHex) {
                    return (
                      <button
                        key={val.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => onToggleAttribute(val.id)}
                        title={attributeLabel(val.value)}
                        className={`flex min-h-11 min-w-0 cursor-pointer items-center gap-2.5 text-left text-[15px] leading-5 hover:text-wine ${
                          active ? 'font-semibold' : ''
                        }`}
                      >
                        <span
                          aria-hidden="true"
                          className={`-ml-1 size-7 shrink-0 border p-[3px] ${
                            active ? 'border-ink' : 'border-transparent'
                          }`}
                        >
                          <span
                            className="block size-full border border-ink/30"
                            style={{ backgroundColor: val.colorHex }}
                          />
                        </span>
                        <span className="min-w-0 wrap-break-word">
                          {attributeLabel(val.value)}
                        </span>
                      </button>
                    );
                  }

                  return (
                    <button
                      key={val.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => onToggleAttribute(val.id)}
                      className={`-mt-px -ml-px min-h-11 min-w-0 cursor-pointer border px-1 text-[15px] leading-5 font-semibold wrap-break-word transition-colors ${
                        active
                          ? 'relative border-wine bg-wine text-white'
                          : 'border-field bg-white hover:bg-mist-light'
                      }`}
                    >
                      {attributeLabel(val.value)}
                    </button>
                  );
                })}
              </div>
            </section>
          );
        })}

      {/* 4. Availability Filter */}
      <section className={SECTION_CLASS}>
        <h3 className={HEADING_CLASS}>{msg('Availability')}</h3>
        <label className="flex min-h-11 cursor-pointer items-center gap-3 leading-5.5 select-none">
          <input
            type="checkbox"
            checked={inStockOnly}
            onChange={(e) => onToggleInStock(e.target.checked)}
            className="size-5 shrink-0 accent-wine"
          />
          <span>{msg('In stock only')}</span>
        </label>
      </section>
    </aside>
  );
};
