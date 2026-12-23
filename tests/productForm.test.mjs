import './englishLocale.mjs';
import assert from 'node:assert/strict';
import test from 'node:test';
import { ApiRequestError } from '../src/shared/api/apiRequestError.ts';
import {
  buildCreateProductCommand,
  createProductFormValues,
  flattenProductCategories,
  formatProductPrice,
  getProductFormFailure,
  getProductImagePreviewUrl,
  parseProductPrice,
  suggestProductSlug,
  validateProductForm,
} from '../src/features/product/utils/productForm.ts';
import { formatProductDescription } from '../src/features/product/utils/productDescription.ts';

import { createProductVariantDraft } from '../src/features/product/utils/productVariants.ts';

const categories = [{ id: 'category-uuid', label: 'Clothing / Polo' }];
const validDraft = {
  ...createProductFormValues(),
  name: ' Áo thun Đen ',
  slug: ' Ao-Thun-Den ',
  material: ' Cotton ',
  description: ' Description\n',
  categoryId: categories[0].id,
  basePrice: '299.000',
  variants: [{ ...createProductVariantDraft('299.000'), sku: ' POLO-M ' }],
};

test('description toolbar formats selected text while preserving surrounding text', () => {
  assert.deepEqual(formatProductDescription('abONEcd', 2, 5, 'bold'), {
    value: 'ab**ONE**cd',
    selectionStart: 4,
    selectionEnd: 7,
  });
  assert.equal(
    formatProductDescription('hello', 0, 5, 'italic').value,
    '*hello*',
  );
  assert.equal(
    formatProductDescription('hello', 0, 5, 'code').value,
    '`hello`',
  );
  assert.deepEqual(formatProductDescription('Hello ', 6, 6, 'link'), {
    value: 'Hello [text](https://)',
    selectionStart: 7,
    selectionEnd: 11,
  });
});

test('description toolbar prefixes each selected line and clamps selection bounds', () => {
  assert.deepEqual(formatProductDescription('one\ntwo', 0, 7, 'list'), {
    value: '- one\n- two',
    selectionStart: 2,
    selectionEnd: 11,
  });
  assert.equal(
    formatProductDescription('one\ntwo', -2, 99, 'quote').value,
    '> one\n> two',
  );
});

test('gallery previews accept HTTP(S) without changing the serialized URL draft', () => {
  assert.equal(
    getProductImagePreviewUrl(' https://example.com/polo.jpg '),
    'https://example.com/polo.jpg',
  );
  assert.equal(
    getProductImagePreviewUrl('http://example.com/polo.jpg'),
    'http://example.com/polo.jpg',
  );
  for (const value of [
    '',
    'not a URL',
    'javascript:alert(1)',
    'data:image/svg+xml,test',
  ]) {
    assert.equal(getProductImagePreviewUrl(value), undefined);
  }
});

test('new drafts have independent galleries and require explicit category selection', () => {
  const first = createProductFormValues();
  first.images.push({ id: 'one', imageUrl: 'image.jpg', isPrimary: false });
  const second = createProductFormValues();
  assert.deepEqual(second.images, []);
  assert.equal(second.categoryId, '');
  assert.equal(second.basePrice, '');
});

test('slug suggestions normalize Vietnamese accents, Đ and punctuation', () => {
  assert.equal(
    suggestProductSlug('  Áo thun Đen / Trắng! '),
    'ao-thun-den-trang',
  );
  assert.equal(suggestProductSlug('ĐẦM -- DẠ HỘI'), 'dam-da-hoi');
  assert.equal(suggestProductSlug('!!!'), '');
  assert.equal(suggestProductSlug(''), '');
});

test('VND parsing accepts zero, grouping and the exact safe integer limit', () => {
  for (const [input, amount] of [
    ['0', 0],
    ['000', 0],
    ['299000', 299000],
    ['299.000', 299000],
    ['1.299.000', 1299000],
    ['9007199254740991', Number.MAX_SAFE_INTEGER],
    ['9.007.199.254.740.991', Number.MAX_SAFE_INTEGER],
  ])
    assert.equal(parseProductPrice(input), amount);
});

test('VND parsing rejects fractional, signed, exponent and unsafe values', () => {
  for (const input of [
    '',
    ' ',
    '-1',
    '+1',
    '1.5',
    '1,5',
    '1e6',
    'Infinity',
    'NaN',
    '299,000',
    '1.00',
    '1.000.00',
    ' 1 ',
    '9007199254740992',
    '9.223.372.036.854.775.807',
  ])
    assert.equal(parseProductPrice(input), null, input);
  assert.equal(formatProductPrice('299000'), '299.000');
  assert.equal(formatProductPrice('0'), '0');
  assert.equal(formatProductPrice('1.5'), '1.5');
});

test('category options retain hierarchy, inactive nodes and server ordering', () => {
  const tree = [
    {
      id: 'root',
      name: 'Clothing',
      isActive: true,
      children: [{ id: 'child', name: 'Polo', isActive: false, children: [] }],
    },
  ];
  const snapshot = structuredClone(tree);
  assert.deepEqual(flattenProductCategories(tree), [
    { id: 'root', label: 'Clothing' },
    { id: 'child', label: 'Clothing / Polo (inactive)' },
  ]);
  assert.deepEqual(tree, snapshot);
  assert.deepEqual(flattenProductCategories([]), []);
});

test('validation permits empty galleries and preserves whitespace around real text', () => {
  assert.deepEqual(validateProductForm(validDraft, categories), {});
  assert.deepEqual(
    validateProductForm({ ...validDraft, basePrice: '0' }, categories),
    {},
  );
  assert.equal(validDraft.name, ' Áo thun Đen ');
});

test('validation uses backend field paths for required, length and nested errors', () => {
  const errors = validateProductForm(
    {
      ...validDraft,
      name: ' ',
      slug: 'x'.repeat(256),
      material: 'x'.repeat(256),
      variants: [{ ...validDraft.variants[0], sku: ' ' }],
      basePrice: '1.5',
      categoryId: 'removed-category',
      images: [{ id: 'image', imageUrl: ' ', isPrimary: false }],
    },
    categories,
  );
  assert.deepEqual(
    Object.keys(errors).sort(),
    [
      'name',
      'slug',
      'material',
      'variants[0].sku',
      'basePrice',
      'categoryId',
      'images[0].imageUrl',
    ].sort(),
  );
  assert.ok(
    validateProductForm(
      {
        ...validDraft,
        variants: [{ ...validDraft.variants[0], sku: 'x'.repeat(101) }],
      },
      categories,
    )['variants[0].sku'],
  );
  assert.deepEqual(
    validateProductForm(
      {
        ...validDraft,
        name: 'x'.repeat(255),
        slug: 'x'.repeat(255),
        material: 'x'.repeat(255),
        variants: [{ ...validDraft.variants[0], sku: 'x'.repeat(100) }],
      },
      categories,
    ),
    {},
  );
});

test('validation requires a loaded selectable category and does not impose URL syntax', () => {
  assert.ok(validateProductForm(validDraft, []).categoryId);
  const values = {
    ...validDraft,
    images: [{ id: 'local', imageUrl: 'not a URL', isPrimary: false }],
  };
  assert.deepEqual(validateProductForm(values, categories), {});
});

test('serialization preserves all product strings and excludes lookup/local IDs', () => {
  const values = {
    ...validDraft,
    images: [
      { id: 'second', imageUrl: ' second.jpg ', isPrimary: true },
      { id: 'first', imageUrl: ' first.jpg ', isPrimary: false },
    ],
  };
  const snapshot = structuredClone(values);
  const result = buildCreateProductCommand(values);
  assert.deepEqual(result, {
    categoryId: categories[0].id,
    name: values.name,
    slug: values.slug,
    material: values.material,
    description: values.description,
    basePrice: 299000,
    images: [
      { imageUrl: ' second.jpg ', displayOrder: 0, isPrimary: true },
      { imageUrl: ' first.jpg ', displayOrder: 1, isPrimary: false },
    ],
    variants: [{ sku: ' POLO-M ', price: 299000, attributes: [] }],
  });
  assert.equal('sizeChartId' in result, false);
  assert.deepEqual(values, snapshot);
});

test('serialization sends the selected size chart', () => {
  const sizeChartId = 'd1000000-0000-0000-0000-000000000001';
  const result = buildCreateProductCommand({ ...validDraft, sizeChartId });
  assert.equal(result.sizeChartId, sizeChartId);
});

test('serialization retains empty arrays and zero but rejects unsafe money', () => {
  const result = buildCreateProductCommand({ ...validDraft, basePrice: '0' });
  assert.equal(result.basePrice, 0);
  assert.equal(result.variants[0].price, 299000);
  assert.deepEqual(result.images, []);
  assert.deepEqual(result.variants[0].attributes, []);
  assert.throws(
    () =>
      buildCreateProductCommand({
        ...validDraft,
        basePrice: '9007199254740992',
      }),
    /Invalid product price/,
  );
});

test('server field paths survive normalization, keeping variant prices independent from the base price', () => {
  const failure = getProductFormFailure(
    new ApiRequestError({
      status: 400,
      code: 'VALIDATION_ERROR',
      message: 'Invalid fields',
      timestamp: '2026-10-24T00:00:00Z',
      fieldErrors: [
        { field: 'variants[0].sku', message: 'Invalid SKU' },
        { field: 'variants[0].price', message: 'Invalid price' },
        { field: 'images[0].imageUrl', message: 'Invalid image' },
      ],
    }),
  );
  assert.equal(failure.message, 'Please review the highlighted fields.');
  assert.deepEqual(failure.fieldErrors, {
    'variants[0].sku': 'Invalid SKU',
    'variants[0].price': 'Invalid price',
    'images[0].imageUrl': 'Invalid image',
  });
});

test('auth and unknown failures provide actionable copy without exposing diagnostics', () => {
  for (const status of [401, 403]) {
    const failure = getProductFormFailure(
      new ApiRequestError({
        status,
        code: 'AUTH_ERROR',
        message: 'Private auth details',
        timestamp: '2026-10-24T00:00:00Z',
        fieldErrors: [],
      }),
    );
    assert.match(failure.message, status === 401 ? /Sign in/ : /permission/);
    assert.deepEqual(failure.fieldErrors, {});
  }
  assert.equal(
    getProductFormFailure(new Error('Internal diagnostic')).message.includes(
      'diagnostic',
    ),
    false,
  );
});
