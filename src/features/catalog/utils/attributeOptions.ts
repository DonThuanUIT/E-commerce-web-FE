import { attributeLabel } from '../../../shared/i18n/labels.ts';
import { msg } from '../../../shared/i18n/language.ts';
import { sortSizes } from '../../../shared/utils/sizeOrder.ts';
import type { AttributeFilterOption } from '../types/catalogType';

export const isColorAttribute = (attr: AttributeFilterOption) =>
  attr.values.some((v) => Boolean(v.colorHex)) ||
  attr.name.toLowerCase().includes('màu') ||
  attr.name.toLowerCase().includes('color');

export const isSizeAttribute = (attr: AttributeFilterOption) =>
  attributeLabel(attr.name) === msg('Size');

/** Values in display order: sizes from small to large, others as the API sent them. */
export function sortedValues(attr: AttributeFilterOption) {
  if (!isSizeAttribute(attr)) return attr.values;
  const order = sortSizes(attr.values.map((val) => val.value));
  return [...attr.values].sort(
    (a, b) => order.indexOf(a.value) - order.indexOf(b.value),
  );
}
