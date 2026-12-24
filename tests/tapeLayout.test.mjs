import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  layoutSlimTape,
  layoutWideTape,
} from '../src/features/measurements/utils/tapeLayout.ts';

const TEXT_WIDTH = 74;
const points = (chest, waist, hip) => [
  { name: 'Ngực', value: chest },
  { name: 'Eo', value: waist },
  { name: 'Hông', value: hip },
];
const cases = [
  [86, 69, 93],
  [90, 90, 90],
  [84, 83, 85],
  [100, 70, 101],
  [60, 40, 65],
  [150, 140, 160],
];

/** Horizontal space taken by a text; joined names take twice the room. */
const span = ({ at, text, flip }) => {
  const width = text.length > 12 ? TEXT_WIDTH * 2 : TEXT_WIDTH;
  return flip ? [at - width, at] : [at, at + width];
};

for (const values of cases) {
  test(`keeps names apart and in range for ${values.join('/')}`, () => {
    for (const layout of [layoutWideTape, layoutSlimTape]) {
      const result = layout(points(...values));
      assert.equal(result.marks.length, 3);
      assert.deepEqual(
        result.marks,
        [...result.marks].sort((a, b) => a - b),
      );
      const all = result.texts.map(({ text }) => text).join(' ');
      for (const value of values)
        assert.match(all, new RegExp(`\\b${value}\\b`));
      const spans = result.texts.map(span).sort((a, b) => a[0] - b[0]);
      for (let i = 1; i < spans.length; i++)
        assert.ok(spans[i][0] >= spans[i - 1][1] - 1, JSON.stringify(result));
    }
  });
}

test('fits the phone tape between the screen edge and the edit link', () => {
  for (const values of cases) {
    const { marks, texts } = layoutSlimTape(points(...values));
    assert.ok(marks[0] >= 0 && marks[2] <= 306, values.join('/'));
    for (const text of texts) assert.ok(span(text)[0] >= 0, values.join('/'));
  }
});
