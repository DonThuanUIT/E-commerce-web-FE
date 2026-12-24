import assert from 'node:assert/strict';
import test from 'node:test';

// The language is read once, when the module loads.
Object.defineProperty(globalThis, 'localStorage', {
  configurable: true,
  value: { getItem: (key) => (key === 'atelier.language' ? 'en' : null) },
});
const { attributeLabel, categoryLabel, variantLabel } =
  await import('../src/shared/i18n/labels.ts');

test('shows the store categories in English', () => {
  assert.equal(categoryLabel('Nữ'), 'Women');
  assert.equal(categoryLabel('Áo Khoác & Blazer'), 'Coats & Blazers');
  assert.equal(categoryLabel('Quần dài nam'), "Men's Trousers");
});

test('keeps a category that has no English name yet', () => {
  assert.equal(categoryLabel('Phụ kiện mới'), 'Phụ kiện mới');
});

test('shows colours in English, alone and inside a variant summary', () => {
  assert.equal(attributeLabel('Xanh cổ vịt'), 'Teal');
  assert.equal(variantLabel('Xanh bạc hà / M'), 'Mint / M');
  assert.equal(attributeLabel('Màu chưa dịch'), 'Màu chưa dịch');
});
