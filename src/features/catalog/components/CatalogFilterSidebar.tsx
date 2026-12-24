import { attributeLabel } from '../../../shared/i18n/labels.ts';
import { msg } from '../../../shared/i18n/language.ts';
import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { RotateCcw, SlidersHorizontal } from 'lucide-react';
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
  onResetFilters: () => void;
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
    <form onSubmit={handleSubmit} className="space-y-2.5">
      <div className="grid grid-cols-2 gap-2">
        <div>
          <label className="mb-1 block text-[13px] font-semibold text-ink-soft">
            {msg('From (VND)')}
          </label>
          <input
            type="number"
            min={0}
            step={10000}
            value={minInput}
            onChange={(e) => setMinInput(e.target.value)}
            placeholder="0"
            className="h-11 w-full rounded-xs border border-line bg-white px-2.5 text-sm text-ink focus:border-wine focus:outline-none"
          />
        </div>
        <div>
          <label className="mb-1 block text-[13px] font-semibold text-ink-soft">
            {msg('To (VND)')}
          </label>
          <input
            type="number"
            min={0}
            step={10000}
            value={maxInput}
            onChange={(e) => setMaxInput(e.target.value)}
            placeholder="5.000.000"
            className="h-11 w-full rounded-xs border border-line bg-white px-2.5 text-sm text-ink focus:border-wine focus:outline-none"
          />
        </div>
      </div>
      <button
        type="submit"
        className="h-11 w-full cursor-pointer rounded-xs bg-wine text-sm font-medium text-white transition hover:bg-wine-deep"
      >
        {msg('Apply price')}
      </button>
    </form>
  );
};

/**
 * Filter sidebar matching Stitch [UI-03] with category tree, price range,
 * dynamic color swatches & size chips, and stock availability filter.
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
  onResetFilters,
}) => {
  return (
    <aside className="rounded-xs border border-line bg-white p-5">
      <div className="mb-5 flex items-center justify-between border-b border-line pb-3.5">
        <div className="flex items-center gap-2 text-sm font-semibold text-ink">
          <SlidersHorizontal className="h-3.5 w-3.5" />
          <span>{msg('Filters')}</span>
        </div>
        <button
          type="button"
          onClick={onResetFilters}
          className="inline-flex cursor-pointer items-center gap-1 text-[13px] font-medium text-ink-soft transition hover:text-ink"
        >
          <RotateCcw className="h-3 w-3" />
          <span>{msg('Reset')}</span>
        </button>
      </div>

      <div className="space-y-6">
        {/* 1. Category Tree */}
        <section className="space-y-2.5 border-b border-line pb-5">
          <h3 className="text-[13px] font-semibold text-ink-soft">
            {msg('Clothing categories')}
          </h3>
          <ul className="space-y-1 text-sm">
            <li>
              <Link
                to="/products"
                className={`block rounded-xs px-2.5 py-1.5 transition ${
                  !activeCategorySlug
                    ? 'bg-wine font-semibold text-white'
                    : 'text-ink hover:bg-mist-light hover:text-ink'
                }`}
              >
                {msg('All products')}
              </Link>
            </li>
            {categories.map((cat) => (
              <li key={cat.id} className="space-y-1">
                <Link
                  to={`/categories/${cat.slug}`}
                  className={`block rounded-xs px-2.5 py-1.5 transition ${
                    activeCategorySlug === cat.slug
                      ? 'bg-wine font-semibold text-white'
                      : 'font-medium text-ink hover:bg-mist-light hover:text-ink'
                  }`}
                >
                  {cat.name}
                </Link>
                {cat.children && cat.children.length > 0 && (
                  <ul className="ml-3 space-y-1 border-l border-line pl-2.5">
                    {cat.children.map((child) => (
                      <li key={child.id}>
                        <Link
                          to={`/categories/${child.slug}`}
                          className={`block rounded-xs px-2 py-1 text-sm transition ${
                            activeCategorySlug === child.slug
                              ? 'bg-wine font-semibold text-white'
                              : 'text-ink-soft hover:bg-mist-light hover:text-ink'
                          }`}
                        >
                          {child.name}
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            ))}
          </ul>
        </section>

        {/* 2. Price Range */}
        <section className="space-y-2.5 border-b border-line pb-5">
          <h3 className="text-[13px] font-semibold text-ink-soft">
            {msg('Price range')}
          </h3>
          <PriceRangeForm
            key={`${minPrice ?? ''}-${maxPrice ?? ''}`}
            initialMin={minPrice}
            initialMax={maxPrice}
            onApply={onApplyPriceRange}
          />
        </section>

        {/* 3. Dynamic Variant Attributes (available inside a category) */}
        {filterOptions && filterOptions.attributes.length > 0 && (
          <div className="space-y-5 border-b border-line pb-5">
            {filterOptions.attributes.map((attr) => {
              const isColorAttr =
                attr.values.some((v) => Boolean(v.colorHex)) ||
                attr.name.toLowerCase().includes('màu') ||
                attr.name.toLowerCase().includes('color');

              return (
                <section key={attr.id} className="space-y-2.5">
                  <h3 className="text-[13px] font-semibold text-ink-soft">
                    {attributeLabel(attr.name)}
                  </h3>

                  <div className="flex flex-wrap gap-2">
                    {attr.values.map((val) => {
                      const active = selectedAttributeIds.includes(val.id);
                      if (isColorAttr && val.colorHex) {
                        return (
                          <button
                            key={val.id}
                            type="button"
                            onClick={() => onToggleAttribute(val.id)}
                            title={attributeLabel(val.value)}
                            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xs border px-2.5 py-1.5 text-sm transition ${
                              active
                                ? 'border-ink bg-wine text-white'
                                : 'border-line bg-white text-ink hover:border-ink'
                            }`}
                          >
                            <span
                              className="h-3 w-3 rounded-full border border-ink/15"
                              style={{ backgroundColor: val.colorHex }}
                            />
                            <span>{attributeLabel(val.value)}</span>
                          </button>
                        );
                      }

                      return (
                        <button
                          key={val.id}
                          type="button"
                          onClick={() => onToggleAttribute(val.id)}
                          className={`min-w-[40px] cursor-pointer rounded-xs border px-2.5 py-1.5 text-sm font-medium transition ${
                            active
                              ? 'border-ink bg-wine text-white'
                              : 'border-line bg-white text-ink hover:border-ink'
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
          </div>
        )}

        {/* 4. Availability Filter */}
        <section className="space-y-2">
          <h3 className="text-[13px] font-semibold text-ink-soft">
            {msg('Availability')}
          </h3>
          <label className="flex cursor-pointer items-center gap-2.5 text-sm text-ink select-none">
            <input
              type="checkbox"
              checked={inStockOnly}
              onChange={(e) => onToggleInStock(e.target.checked)}
              className="h-4 w-4 rounded-xs border-line accent-wine"
            />
            <span>{msg('In stock only')}</span>
          </label>
        </section>
      </div>
    </aside>
  );
};
