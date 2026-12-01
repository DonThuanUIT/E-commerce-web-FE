import { useState } from 'react';
import { useProductDetail } from '../../product';
import type { OrderItem } from '../../order';
import type { ReturnItemInput } from '../types/returnType';

const field = 'w-full border border-neutral-300 bg-white px-3 py-2 text-sm';

function guessSlug(name: string) {
  return name
    .toLowerCase()
    .replaceAll('đ', 'd')
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

interface ReturnOrderItemProps {
  item: OrderItem;
  selection?: ReturnItemInput;
  exchange: boolean;
  onChange: (selection?: ReturnItemInput) => void;
}

export function ReturnOrderItem({
  item,
  selection,
  exchange,
  onChange,
}: ReturnOrderItemProps) {
  const [slug, setSlug] = useState(() => guessSlug(item.productName));
  const [lookup, setLookup] = useState(slug);
  const product = useProductDetail(
    exchange && selection && lookup ? encodeURIComponent(lookup) : undefined,
  );
  const matches =
    product.data?.variants.some(
      ({ id, sku }) => id === item.variantId || sku === item.sku,
    ) ?? false;
  const alternatives = !matches
    ? []
    : (product.data?.variants.filter(
        (variant) =>
          variant.id !== item.variantId &&
          variant.sku !== item.sku &&
          variant.isActive &&
          variant.availableStock >= (selection?.quantity ?? 1),
      ) ?? []);

  return (
    <div className="border-b border-neutral-200 py-4 last:border-0">
      <label className="flex items-center gap-3 text-sm font-medium">
        <input
          type="checkbox"
          checked={Boolean(selection)}
          onChange={(event) =>
            onChange(
              event.target.checked
                ? { orderItemId: item.id, quantity: 1, itemCondition: 'INTACT' }
                : undefined,
            )
          }
        />
        <span>
          {item.productName}{' '}
          <span className="ml-1 font-normal text-neutral-500">
            {item.attributesSummary || item.sku}
          </span>
        </span>
      </label>
      {selection && (
        <div className="mt-3 grid gap-4 pl-6 sm:grid-cols-2">
          <label className="grid gap-1 text-sm">
            Quantity
            <input
              aria-label={`Quantity for ${item.productName}`}
              className={field}
              type="number"
              min={1}
              max={item.quantity}
              value={selection.quantity || ''}
              required
              onChange={(event) =>
                onChange({
                  ...selection,
                  quantity: Number(event.target.value),
                  exchangeVariantId: undefined,
                })
              }
            />
          </label>
          <label className="grid gap-1 text-sm">
            Condition
            <select
              className={field}
              value={selection.itemCondition}
              onChange={(event) =>
                onChange({
                  ...selection,
                  itemCondition: event.target
                    .value as ReturnItemInput['itemCondition'],
                })
              }
            >
              <option value="INTACT">Intact</option>
              <option value="DAMAGED">Damaged</option>
              <option value="DEFECTIVE">Defective</option>
            </select>
          </label>
          {exchange && (
            <div className="space-y-3 sm:col-span-2">
              {product.isFetching && (
                <p role="status" className="text-sm text-neutral-600">
                  Loading exchange options…
                </p>
              )}
              {alternatives.length > 0 ? (
                <label className="grid gap-1 text-sm">
                  Exchange for
                  <select
                    className={field}
                    value={selection.exchangeVariantId ?? ''}
                    required
                    onChange={(event) =>
                      onChange({
                        ...selection,
                        exchangeVariantId: event.target.value || undefined,
                      })
                    }
                  >
                    <option value="">Choose a size or colour</option>
                    {alternatives.map((variant) => (
                      <option key={variant.id} value={variant.id}>
                        {variant.attributes
                          .map(({ value }) => value)
                          .join(' / ') || variant.sku}
                      </option>
                    ))}
                  </select>
                </label>
              ) : (
                !product.isFetching && (
                  <p className="text-sm text-neutral-600">
                    {matches
                      ? 'No other variant has enough stock.'
                      : 'We could not match this item to the current catalogue. Check the product slug or choose a refund.'}
                  </p>
                )
              )}
              {!matches && !product.isFetching && (
                <div className="flex items-end gap-2">
                  <label className="grid flex-1 gap-1 text-sm">
                    Product slug
                    <input
                      className={field}
                      value={slug}
                      onChange={(event) => setSlug(event.target.value)}
                    />
                  </label>
                  <button
                    type="button"
                    disabled={!slug.trim()}
                    onClick={() => {
                      if (lookup === slug.trim()) void product.refetch();
                      else setLookup(slug.trim());
                    }}
                    className="border border-neutral-300 px-3 py-2 text-sm disabled:opacity-50"
                  >
                    Find variants
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
