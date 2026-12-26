import assert from 'node:assert/strict';
import test from 'node:test';
import { sortSizes } from '../src/shared/utils/sizeOrder.ts';

test('sorts letter sizes from small to large', () => {
  assert.deepEqual(
    sortSizes(['M', 'L', 'XXXL', 'XL', 'S', 'XXS', 'XXL', 'XS']),
    ['XXS', 'XS', 'S', 'M', 'L', 'XL', 'XXL', 'XXXL'],
  );
});

test('treats 2XL as XXL and ignores case and spaces without changing the text', () => {
  assert.deepEqual(sortSizes(['3XL', ' m ', '2XL', 'xl', '2XS']), [
    '2XS',
    ' m ',
    'xl',
    '2XL',
    '3XL',
  ]);
});

test('sorts numeric sizes by value, after letter sizes', () => {
  assert.deepEqual(sortSizes(['100', '30', '9', '39,5', '39', 'S']), [
    'S',
    '9',
    '30',
    '39',
    '39,5',
    '100',
  ]);
});

test('keeps unknown sizes last in their original order', () => {
  const input = ['Free size', 'L', 'Cỡ lớn', 'S'];
  assert.deepEqual(sortSizes(input), ['S', 'L', 'Free size', 'Cỡ lớn']);
  assert.equal(input[0], 'Free size');
});
