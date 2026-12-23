import assert from 'node:assert/strict';
import test from 'node:test';
import {
  matchVariants,
  variantLabel,
} from '../src/features/product/utils/variantSelection.ts';

const variant = (sku, attributes = {}) => ({
  sku,
  attributes: Object.entries(attributes).map(([attributeName, value]) => ({
    attributeName,
    value,
  })),
});
const skus = (variants, color, size) =>
  matchVariants(variants, color, size).map((v) => v.sku);

test('matchVariants picks the variant of the chosen color and size', () => {
  const variants = [
    variant('WHT-M', { 'Màu sắc': 'Trắng', 'Kích cỡ': 'M' }),
    variant('BLK-M', { Color: 'Đen', Size: 'M' }),
  ];
  assert.deepEqual(skus(variants, 'Đen', 'M'), ['BLK-M']);
  assert.deepEqual(skus(variants, 'Đen', 'L'), []);
});

test('matchVariants keeps variants without a color or size available', () => {
  const sizeOnly = [
    variant('M', { 'Kích cỡ': 'M' }),
    variant('L', { 'Kích cỡ': 'L' }),
  ];
  assert.deepEqual(skus(sizeOnly, '', 'L'), ['L']);
  assert.deepEqual(skus([variant('A'), variant('B')], '', ''), ['A', 'B']);
});

test('variantLabel uses other attributes before the SKU', () => {
  assert.equal(variantLabel(variant('A', { Size: 'M' })), 'A');
  assert.equal(variantLabel(variant('A', { Size: 'M', Cổ: 'Bẻ' })), 'Bẻ');
});
