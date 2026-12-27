import { categoryLabel, attributeLabel } from '../../../shared/i18n/labels.ts';
import { msg } from '../../../shared/i18n/language.ts';
import React, { useId, useState } from 'react';
import { Link } from 'react-router-dom';
import { Minus, Plus } from 'lucide-react';
import {
  formatVndInput,
  stripVndInput,
} from '../../../shared/utils/formatters';
import { sortSizes } from '../../../shared/utils/sizeOrder.ts';
import type {
  AttributeFilterOption,
  CategoryTreeNode,
  ProductFilterOptions,
} from '../types/catalogType';

interface CatalogFilterSidebarProps {
  categories: CategoryTreeNode[];
  activeCategorySlug?: string;
  /** Top category whose children are listed when the panel opens. */
  openCategorySlug?: string;
  filterOptions?: ProductFilterOptions;
  selectedAttributeIds: string[];
  minPrice?: number | null;
  maxPrice?: number | null;
  /** The applied price range in words, or null when there is none. */
  priceLabel: string | null;
  inStockOnly: boolean;
  onToggleAttribute: (valueId: string) => void;
  onApplyPriceRange: (min: number | null, max: number | null) => void;
  onToggleInStock: (checked: boolean) => void;
  /** Runs when a category link is followed. */
  onNavigate: () => void;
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
    <form onSubmit={handleSubmit} className="grid grid-cols-2 gap-3">
      <div>
        <label htmlFor={`${id}-min`} className="shop-label">
          {msg('From (VND)')}
        </label>
        <input
          id={`${id}-min`}
          type="text"
          inputMode="numeric"
          value={formatVndInput(minInput)}
          onChange={(e) => setMinInput(stripVndInput(e.target.value))}
          placeholder="0"
          className="shop-input"
        />
      </div>
      <div>
        <label htmlFor={`${id}-max`} className="shop-label">
          {msg('To (VND)')}
        </label>
        <input
          id={`${id}-max`}
          type="text"
          inputMode="numeric"
          value={formatVndInput(maxInput)}
          onChange={(e) => setMaxInput(stripVndInput(e.target.value))}
          placeholder="5.000.000"
          className="shop-input"
        />
      </div>
      <button
        type="submit"
        className="shop-btn shop-btn-outline col-span-2 w-full"
      >
        {msg('Apply price')}
      </button>
    </form>
  );
};

const SECTION =
  'mx-4 border-b border-line py-5 last-of-type:border-b-0 sm:mx-8';
const CATEGORY_LINK =
  'flex min-h-11 flex-1 items-center underline-offset-4 hover:underline';

const isColorAttribute = (attr: AttributeFilterOption) =>
  attr.values.some((v) => Boolean(v.colorHex)) ||
  attr.name.toLowerCase().includes('màu') ||
  attr.name.toLowerCase().includes('color');

const isSizeAttribute = (attr: AttributeFilterOption) =>
  attributeLabel(attr.name) === msg('Size');

function sortedValues(attr: AttributeFilterOption) {
  if (!isSizeAttribute(attr)) return attr.values;
  const order = sortSizes(attr.values.map((val) => val.value));
  return [...attr.values].sort(
    (a, b) => order.indexOf(a.value) - order.indexOf(b.value),
  );
}

/** Content of the filter drawer. Every choice applies at once and is kept in the URL. */
export const CatalogFilterSidebar: React.FC<CatalogFilterSidebarProps> = ({
  categories,
  activeCategorySlug,
  openCategorySlug,
  filterOptions,
  selectedAttributeIds,
  minPrice,
  maxPrice,
  priceLabel,
  inStockOnly,
  onToggleAttribute,
  onApplyPriceRange,
  onToggleInStock,
  onNavigate,
}) => {
  const [openSlug, setOpenSlug] = useState(openCategorySlug);

  const categoryLink = (label: string, slug?: string) => (
    <Link
      to={slug ? `/categories/${slug}` : '/products'}
      onClick={onNavigate}
      aria-current={activeCategorySlug === slug ? 'page' : undefined}
      className={`${CATEGORY_LINK} ${
        activeCategorySlug === slug ? 'font-semibold' : ''
      }`}
    >
      {label}
    </Link>
  );

  // Colors first, as shoppers narrow by color before size.
  const attributes = [...(filterOptions?.attributes ?? [])].sort(
    (a, b) => Number(isColorAttribute(b)) - Number(isColorAttribute(a)),
  );

  return (
    <>
      <section className={SECTION}>
        <h3 className="shop-h3 pb-2.5">{msg('Clothing categories')}</h3>
        <ul>
          <li className="flex">{categoryLink(msg('All products'))}</li>
          {categories.map((cat) => {
            const open = openSlug === cat.slug;
            return (
              <li key={cat.id}>
                <div className="flex items-center">
                  {categoryLink(categoryLabel(cat.name), cat.slug)}
                  {cat.children.length > 0 && (
                    <button
                      type="button"
                      aria-label={msg(
                        'Subcategories: {0}',
                        categoryLabel(cat.name),
                      )}
                      aria-expanded={open}
                      onClick={() => setOpenSlug(open ? undefined : cat.slug)}
                      className="shop-icon-btn -mr-2.5"
                    >
                      {open ? (
                        <Minus
                          className="size-5"
                          strokeWidth={1.6}
                          aria-hidden
                        />
                      ) : (
                        <Plus
                          className="size-5"
                          strokeWidth={1.6}
                          aria-hidden
                        />
                      )}
                    </button>
                  )}
                </div>
                {open && cat.children.length > 0 && (
                  <div className="shop-expand">
                    <ul className="pl-4">
                      {cat.children.map((child) => (
                        <li key={child.id} className="flex">
                          {categoryLink(categoryLabel(child.name), child.slug)}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      </section>

      <section className={SECTION}>
        <h3 className="shop-h3 flex justify-between gap-4 pb-2.5">
          {msg('Price range')}
          <span className="text-sm font-normal text-ink-soft">
            {priceLabel ?? msg('Any price')}
          </span>
        </h3>
        <PriceRangeForm
          key={`${minPrice ?? ''}-${maxPrice ?? ''}`}
          initialMin={minPrice}
          initialMax={maxPrice}
          onApply={onApplyPriceRange}
        />
      </section>

      {/* The API only knows the attributes of a chosen category. */}
      {attributes.map((attr) => {
        const label = attributeLabel(attr.name);
        const isColor = isColorAttribute(attr);
        return (
          <section key={attr.id} className={SECTION}>
            <h3 className="shop-h3 pb-2.5">{label}</h3>
            <div
              role="group"
              aria-label={label}
              className={
                isColor
                  ? 'grid grid-cols-2 gap-x-3'
                  : 'flex flex-wrap gap-3 pt-1 pb-1.5'
              }
            >
              {sortedValues(attr).map((val) => {
                const active = selectedAttributeIds.includes(val.id);
                return isColor ? (
                  <button
                    key={val.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => onToggleAttribute(val.id)}
                    className={`group flex min-h-12 cursor-pointer items-center gap-3 pl-[5px] text-left ${
                      active ? 'font-semibold' : ''
                    }`}
                  >
                    {val.colorHex && (
                      <span
                        className={`size-7 flex-none rounded-full border border-black/20 ${
                          active ? 'ring-2 ring-ink ring-offset-3' : ''
                        }`}
                        style={{ backgroundColor: val.colorHex }}
                      />
                    )}
                    <span className="min-w-0 underline-offset-4 wrap-anywhere group-hover:underline">
                      {attributeLabel(val.value)}
                    </span>
                  </button>
                ) : (
                  <button
                    key={val.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => onToggleAttribute(val.id)}
                    className={`h-12 min-w-15 cursor-pointer border px-3 ${
                      isSizeAttribute(attr)
                        ? 'font-price text-lg leading-6 font-bold'
                        : ''
                    } ${
                      active
                        ? 'border-ink bg-ink text-white ring-2 ring-ink ring-offset-2 focus-visible:outline-ink focus-visible:outline-offset-5'
                        : 'border-field hover:border-ink'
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

      <section className={SECTION}>
        <h3 className="shop-h3 pb-2.5">{msg('Availability')}</h3>
        <label className="shop-check">
          <input
            type="checkbox"
            checked={inStockOnly}
            onChange={(e) => onToggleInStock(e.target.checked)}
          />
          {msg('In stock only')}
        </label>
      </section>
    </>
  );
};
