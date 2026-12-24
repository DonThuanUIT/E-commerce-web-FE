import assert from 'node:assert/strict';
import { test } from 'node:test';
import { sortBySize } from '../src/shared/utils/sizeOrder.ts';

const sort = (sizes) => sortBySize(sizes, (size) => size);

test('puts letter sizes from small to large', () => {
  assert.deepEqual(sort(['M', '2XL', 'XL', 's', 'L', 'XS']), [
    'XS',
    's',
    'M',
    'L',
    'XL',
    '2XL',
  ]);
});

test('puts number sizes in numeric order', () => {
  assert.deepEqual(sort(['30', '9', '28']), ['9', '28', '30']);
});

test('keeps unknown names in their order at the end', () => {
  assert.deepEqual(sort(['Freesize', 'L', 'Oversize', 'S']), [
    'S',
    'L',
    'Freesize',
    'Oversize',
  ]);
});
