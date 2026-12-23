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
          <label className="mb-1 block text-[10px] font-semibold tracking-wider text-[#71717a] uppercase">
            {msg('From (VND)')}
          </label>
          <input
            type="number"
            min={0}
            step={10000}
            value={minInput}
            onChange={(e) => setMinInput(e.target.value)}
            placeholder="0"
            className="h-11 w-full rounded-md border border-[#eaeaea] bg-white px-2.5 text-xs text-[#333333] focus:border-black focus:outline-none"
          />
        </div>
        <div>
          <label className="mb-1 block text-[10px] font-semibold tracking-wider text-[#71717a] uppercase">
            {msg('To (VND)')}
          </label>
          <input
            type="number"
            min={0}
            step={10000}
            value={maxInput}
            onChange={(e) => setMaxInput(e.target.value)}
            placeholder="5.000.000"
            className="h-11 w-full rounded-md border border-[#eaeaea] bg-white px-2.5 text-xs text-[#333333] focus:border-black focus:outline-none"
          />
        </div>
      </div>
      <button
        type="submit"
        className="h-11 w-full cursor-pointer rounded-md bg-black text-xs font-medium tracking-wider text-white uppercase transition hover:bg-[#1f1f1f]"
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
    <aside className="rounded-md border border-[#eaeaea] bg-white p-5">
      <div className="mb-5 flex items-center justify-between border-b border-[#eaeaea] pb-3.5">
        <div className="flex items-center gap-2 text-xs font-semibold tracking-[0.08em] text-black uppercase">
          <SlidersHorizontal className="h-3.5 w-3.5" />
          <span>{msg('Filters')}</span>
        </div>
        <button
          type="button"
          onClick={onResetFilters}
          className="inline-flex cursor-pointer items-center gap-1 text-[11px] font-medium text-[#71717a] transition hover:text-black"
        >
          <RotateCcw className="h-3 w-3" />
          <span>{msg('Reset')}</span>
        </button>
      </div>

      <div className="space-y-6">
        {/* 1. Category Tree */}
        <section className="space-y-2.5 border-b border-[#eaeaea] pb-5">
          <h3 className="text-[11px] font-semibold tracking-[0.08em] text-[#71717a] uppercase">
            {msg('Clothing categories')}
          </h3>
          <ul className="space-y-1 text-xs">
            <li>
              <Link
                to="/products"
                className={`block rounded-md px-2.5 py-1.5 transition ${
                  !activeCategorySlug
                    ? 'bg-black font-semibold text-white'
                    : 'text-[#333333] hover:bg-[#fafafa] hover:text-black'
                }`}
              >
                {msg('All products')}
              </Link>
            </li>
            {categories.map((cat) => (
              <li key={cat.id} className="space-y-1">
                <Link
                  to={`/categories/${cat.slug}`}
                  className={`block rounded-md px-2.5 py-1.5 transition ${
                    activeCategorySlug === cat.slug
                      ? 'bg-black font-semibold text-white'
                      : 'font-medium text-[#333333] hover:bg-[#fafafa] hover:text-black'
                  }`}
                >
                  {cat.name}
                </Link>
                {cat.children && cat.children.length > 0 && (
                  <ul className="ml-3 space-y-1 border-l border-[#eaeaea] pl-2.5">
                    {cat.children.map((child) => (
                      <li key={child.id}>
                        <Link
                          to={`/categories/${child.slug}`}
                          className={`block rounded-md px-2 py-1 text-xs transition ${
                            activeCategorySlug === child.slug
                              ? 'bg-black font-semibold text-white'
                              : 'text-[#71717a] hover:bg-[#fafafa] hover:text-black'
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
        <section className="space-y-2.5 border-b border-[#eaeaea] pb-5">
          <h3 className="text-[11px] font-semibold tracking-[0.08em] text-[#71717a] uppercase">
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
          <div className="space-y-5 border-b border-[#eaeaea] pb-5">
            {filterOptions.attributes.map((attr) => {
              const isColorAttr =
                attr.values.some((v) => Boolean(v.colorHex)) ||
                attr.name.toLowerCase().includes('màu') ||
                attr.name.toLowerCase().includes('color');

              return (
                <section key={attr.id} className="space-y-2.5">
                  <h3 className="text-[11px] font-semibold tracking-[0.08em] text-[#71717a] uppercase">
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
                            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs transition ${
                              active
                                ? 'border-black bg-black text-white'
                                : 'border-[#eaeaea] bg-white text-[#333333] hover:border-black'
                            }`}
                          >
                            <span
                              className="h-3 w-3 rounded-full border border-black/15"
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
                          className={`min-w-[40px] cursor-pointer rounded-md border px-2.5 py-1.5 text-xs font-medium transition ${
                            active
                              ? 'border-black bg-black text-white'
                              : 'border-[#eaeaea] bg-white text-[#333333] hover:border-black'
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
          <h3 className="text-[11px] font-semibold tracking-[0.08em] text-[#71717a] uppercase">
            {msg('Availability')}
          </h3>
          <label className="flex cursor-pointer items-center gap-2.5 text-xs text-[#333333] select-none">
            <input
              type="checkbox"
              checked={inStockOnly}
              onChange={(e) => onToggleInStock(e.target.checked)}
              className="h-4 w-4 rounded border-[#eaeaea] accent-black"
            />
            <span>{msg('In stock only')}</span>
          </label>
        </section>
      </div>
    </aside>
  );
};
