import assert from 'node:assert/strict';
import test from 'node:test';
import { listHomeCategories } from '../src/features/catalog/utils/homeCategories.ts';

const node = (id, children = []) => ({ id, name: id, children });
const ids = (tree) => listHomeCategories(tree).map((category) => category.id);

test('joins the children of every top category in menu order', () => {
  assert.deepEqual(
    ids([
      node('women', [node('coats'), node('dresses')]),
      node('men', [node('polo')]),
    ]),
    ['coats', 'dresses', 'polo'],
  );
});

test('keeps a top category that has no children', () => {
  assert.deepEqual(ids([node('women', [node('coats')]), node('accessories')]), [
    'coats',
    'accessories',
  ]);
});

test('shows a child that has its own children instead of the deeper level', () => {
  assert.deepEqual(ids([node('men', [node('polo', [node('polo-basic')])])]), [
    'polo',
  ]);
});

test('returns an empty list for an empty tree and leaves the tree unchanged', () => {
  assert.deepEqual(listHomeCategories([]), []);
  const tree = [node('women', [node('coats')])];
  listHomeCategories(tree);
  assert.deepEqual(tree, [node('women', [node('coats')])]);
});
