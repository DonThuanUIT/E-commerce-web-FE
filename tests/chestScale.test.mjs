import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildChestScale } from '../src/features/product/utils/chestScale.ts';

const row = (sizeCode, chestMin, chestMax) => ({
  sizeCode,
  chestMin,
  chestMax,
});
const rows = [row('S', 80, 88), row('M', 88, 96), row('L', 96, 104)];

test('keeps only the sold sizes, in the order they are offered', () => {
  assert.deepEqual(buildChestScale(rows, [' m ', 'L']), {
    min: 88,
    max: 104,
    ranges: [
      { size: ' m ', min: 88, max: 96 },
      { size: 'L', min: 96, max: 104 },
    ],
    even: true,
  });
});

test('is not even when sizes are out of order, overlap or differ in width', () => {
  assert.equal(buildChestScale(rows, ['L', 'M']).even, false);
  assert.equal(
    buildChestScale([row('S', 80, 88), row('M', 86, 94)], ['S', 'M']).even,
    false,
  );
  assert.equal(
    buildChestScale([row('S', 80, 88), row('M', 88, 94)], ['S', 'M']).even,
    false,
  );
});

test('rounds the ends of the tape outwards', () => {
  const scale = buildChestScale([row('S', 80.5, 86.5)], ['S']);
  assert.deepEqual([scale.min, scale.max, scale.even], [80, 87, false]);
});

test('returns null when a sold size has no complete chest range', () => {
  assert.equal(buildChestScale(rows, ['S', 'XL']), null);
  assert.equal(buildChestScale([row('S', 80, null)], ['S']), null);
  assert.equal(buildChestScale([row('S', 88, 88)], ['S']), null);
  assert.equal(buildChestScale([], ['S']), null);
  assert.equal(buildChestScale(rows, []), null);
});
