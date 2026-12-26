import { attributeLabel } from '../../../shared/i18n/labels.ts';
import type { AttributeFilterOption } from '../types/catalogType';
import {
  isColorAttribute,
  isSizeAttribute,
  sortedValues,
} from '../utils/attributeOptions';

const MAX_DOTS = 5;

/** Color dots and size range of a product card. Shows nothing when the product has neither. */
export function ProductCardOptions({
  attributes,
}: {
  attributes: AttributeFilterOption[];
}) {
  const color = attributes.find(isColorAttribute);
  const size = attributes.find(isSizeAttribute);
  if (!color && !size) return null;

  const dots = color?.values.filter((val) => val.colorHex) ?? [];
  const sizes = size ? sortedValues(size).map((val) => val.value) : [];
  const first = sizes[0];
  const last = sizes.at(-1);

  return (
    <span className="shop-sub flex flex-wrap items-center gap-x-3 gap-y-1 pb-1.5 @max-[240px]:text-[13px] @max-[240px]:leading-[18px]">
      {color && (
        <span className="inline-flex items-center gap-1.5">
          <span className="sr-only">
            {attributeLabel(color.name)}:{' '}
            {color.values.map((val) => attributeLabel(val.value)).join(', ')}
          </span>
          {dots.slice(0, MAX_DOTS).map((val) => (
            <span
              key={val.id}
              aria-hidden
              className="size-3.5 rounded-full border border-black/20"
              style={{ backgroundColor: val.colorHex ?? undefined }}
            />
          ))}
          {dots.length > MAX_DOTS && (
            <span aria-hidden>+{dots.length - MAX_DOTS}</span>
          )}
        </span>
      )}
      {size && first && (
        <span>
          <span className="sr-only">{attributeLabel(size.name)}: </span>
          {first === last ? first : `${first}–${last}`}
        </span>
      )}
    </span>
  );
}
