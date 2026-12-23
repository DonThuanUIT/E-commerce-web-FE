import './englishLocale.mjs';
import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';
import { staffAxios } from '../src/features/staffAuth/services/staffAxios.ts';
import { ApiRequestError } from '../src/shared/api/apiRequestError.ts';
import { productAdminService } from '../src/features/product/services/productAdminService.ts';
import { productAttributeOptions } from '../src/features/product/services/productAttributeSource.ts';
import {
  buildCreateProductCommand,
  createProductFormValues,
  getProductFormFailure,
  validateProductForm,
} from '../src/features/product/utils/productForm.ts';
import {
  formatProductPrice,
  parseProductPrice,
} from '../src/features/product/utils/productPrice.ts';
import {
  buildProductVariantInput,
  createProductVariantDraft,
  generateProductVariants,
  validateProductVariants,
} from '../src/features/product/utils/productVariants.ts';

const options = [
  {
    id: 'size',
    name: 'Kích cỡ',
    values: [
      { id: 'm', label: 'M' },
      { id: 'l', label: 'L' },
    ],
  },
  {
    id: 'color',
    name: 'Màu sắc',
    values: [
      { id: 'black', label: 'Đen' },
      { id: 'white', label: 'Trắng' },
    ],
  },
];
const selected = { size: ['m', 'l'], color: ['black', 'white'] };
const categories = [{ id: 'category', label: 'Clothing' }];

function validRows() {
  return generateProductVariants([], options, selected, '299.000').map(
    (row, index) => ({ ...row, sku: ` POLO-${index} ` }),
  );
}

test('generation creates Cartesian combinations with complete owned references and stable IDs', () => {
  const rows = generateProductVariants(
    [createProductVariantDraft()],
    options,
    selected,
    '299.000',
  );
  assert.equal(rows.length, 4);
  assert.equal(new Set(rows.map((row) => row.id)).size, 4);
  assert.deepEqual(
    rows.map((row) =>
      row.attributes.map((reference) => reference.attributeValueId),
    ),
    [
      ['m', 'black'],
      ['m', 'white'],
      ['l', 'black'],
      ['l', 'white'],
    ],
  );
  assert.equal(
    rows.every((row) => row.price === '299.000'),
    true,
  );
  assert.deepEqual(validateProductVariants(validRows(), options), {});
});

test('regeneration retains edited rows, avoids duplicate combinations and can restore deleted combinations', () => {
  const rows = validRows();
  rows[0] = {
    ...rows[0],
    price: '100',
    compareAtPrice: '-20',
    imageUrl: ' exact URL ',
  };
  const snapshot = structuredClone(rows);
  assert.deepEqual(
    generateProductVariants(rows, options, selected, '900'),
    rows,
  );
  assert.deepEqual(rows, snapshot);
  const reduced = rows.slice(0, 3);
  const generated = generateProductVariants(reduced, options, selected, '900');
  assert.deepEqual(generated.slice(0, 3), reduced);
  assert.equal(generated[3].price, '900');
  assert.notEqual(generated[3].id, rows[3].id);
  assert.deepEqual(
    generateProductVariants(
      rows,
      options,
      { size: ['m'], color: ['black'] },
      '900',
    ),
    rows,
  );
});

test('generation guards missing/unknown selections and preserves attribute-free edited starters', () => {
  const rows = [{ ...createProductVariantDraft('0'), sku: 'PLAIN' }];
  for (const selection of [
    {},
    { size: ['unknown'], color: ['black'] },
    { size: ['m'] },
  ])
    assert.deepEqual(
      generateProductVariants(rows, options, selection, '1'),
      rows,
    );
  assert.deepEqual(generateProductVariants(rows, [], selected, '1'), rows);
  assert.equal(
    generateProductVariants(rows, options, selected, '1')[0],
    rows[0],
  );
});

test('validation flags every exact duplicate SKU while preserving backend case/whitespace semantics', () => {
  const rows = validRows();
  rows[1].sku = rows[0].sku;
  const errors = validateProductVariants(rows, options);
  assert.match(errors['variants[0].sku'], /unique/);
  assert.match(errors['variants[1].sku'], /unique/);
  rows[1].sku = rows[0].sku.toLowerCase();
  assert.deepEqual(validateProductVariants(rows, options), {});
  rows[1].sku = rows[0].sku.trim();
  assert.deepEqual(validateProductVariants(rows, options), {});
  assert.ok(validateProductVariants([], options).variants);
  assert.ok(
    validateProductVariants([{ ...rows[0], sku: ' ' }], options)[
      'variants[0].sku'
    ],
  );
  assert.ok(
    validateProductVariants([{ ...rows[0], sku: 'x'.repeat(101) }], options)[
      'variants[0].sku'
    ],
  );
});

test('validation rejects repeated attributes, unknown groups and mismatched value ownership', () => {
  const row = {
    ...validRows()[0],
    attributes: [
      { attributeId: 'size', attributeValueId: 'm' },
      { attributeId: 'size', attributeValueId: 'l' },
      { attributeId: 'color', attributeValueId: 'm' },
      { attributeId: 'missing', attributeValueId: 'black' },
    ],
  };
  const errors = validateProductVariants([row], options);
  assert.ok(errors['variants[0].attributes[1].attributeId']);
  assert.ok(errors['variants[0].attributes[2].attributeValueId']);
  assert.ok(errors['variants[0].attributes[3].attributeValueId']);
  assert.deepEqual(
    validateProductVariants([{ ...row, attributes: [] }], []),
    {},
  );
});

test('selling prices are non-negative; optional comparison prices accept signed safe integers independently', () => {
  const row = validRows()[0];
  for (const value of ['', '0', '-1', '-9.007.199.254.740.991', '1'])
    assert.deepEqual(
      validateProductVariants([{ ...row, compareAtPrice: value }], options),
      {},
    );
  for (const value of [
    ' ',
    '1.5',
    '1e3',
    '9007199254740992',
    '-9007199254740992',
  ])
    assert.ok(
      validateProductVariants([{ ...row, compareAtPrice: value }], options)[
        'variants[0].compareAtPrice'
      ],
    );
  for (const value of ['', '-1', '1.5', '9007199254740992'])
    assert.ok(
      validateProductVariants([{ ...row, price: value }], options)[
        'variants[0].price'
      ],
    );
  assert.equal(parseProductPrice('-1.000', true), -1000);
  assert.equal(formatProductPrice('-1000', true), '-1.000');
  assert.equal(formatProductPrice('-1.5', true), '-1.5');
  assert.throws(
    () => buildProductVariantInput({ ...row, compareAtPrice: '1.5' }),
    /Invalid variant price/,
  );
});

test('payload excludes row IDs, retains exact strings and preserves optional zero', () => {
  const row = {
    ...validRows()[0],
    compareAtPrice: '0',
    imageUrl: ' not a URL ',
  };
  assert.deepEqual(buildProductVariantInput(row), {
    sku: row.sku,
    price: 299000,
    compareAtPrice: 0,
    imageUrl: row.imageUrl,
    attributes: row.attributes,
  });
  const minimal = buildProductVariantInput({
    ...row,
    compareAtPrice: '',
    imageUrl: '',
  });
  assert.equal('compareAtPrice' in minimal, false);
  assert.equal('imageUrl' in minimal, false);
  assert.equal('id' in minimal, false);
});

test('business errors stay at the section unless the server identifies a row', () => {
  for (const code of ['PRODUCT_SKU_CONFLICT', 'INVALID_ATTRIBUTE_VALUE']) {
    const failure = (fieldErrors) =>
      getProductFormFailure(
        new ApiRequestError({
          status: 400,
          code,
          message: 'Failed',
          timestamp: '',
          fieldErrors,
        }),
      );
    const generic = failure([]);
    assert.deepEqual(Object.keys(generic.fieldErrors), ['variants']);
    const specific = [{ field: 'variants[2].sku', message: 'Conflict' }];
    assert.deepEqual(failure(specific).fieldErrors, {
      'variants[2].sku': 'Conflict',
    });
    const attributePath = 'variants[1].attributes[0].attributeValueId';
    assert.deepEqual(
      failure([{ field: attributePath, message: 'Wrong value' }]).fieldErrors,
      { [attributePath]: 'Wrong value' },
    );
  }
});

const originalAdapter = staffAxios.defaults.adapter;
afterEach(() => {
  staffAxios.defaults.adapter = originalAdapter;
});

test('configured lookup generates a form payload reaching the real create service through an Axios mock adapter', async () => {
  const configuredSelection = Object.fromEntries(
    productAttributeOptions.map((attribute) => [
      attribute.id,
      attribute.values.map((value) => value.id),
    ]),
  );
  const configuredRows = generateProductVariants(
    [],
    productAttributeOptions,
    configuredSelection,
    '299.000',
  ).map((row, index) => ({ ...row, sku: ` POLO-${index} ` }));
  const values = {
    ...createProductFormValues(),
    name: 'Polo',
    slug: 'polo',
    categoryId: 'category',
    basePrice: '1',
    variants: configuredRows,
  };
  values.variants[1].price = '0';
  values.variants[1].compareAtPrice = '-1.000';
  assert.deepEqual(
    validateProductForm(values, categories, productAttributeOptions),
    {},
  );
  const command = buildCreateProductCommand(values);
  staffAxios.defaults.adapter = async (config) => {
    assert.equal(config.url, '/v1/admin/products');
    const payload = JSON.parse(config.data);
    assert.equal(payload.variants.length, 6);
    assert.equal(payload.basePrice, 1);
    assert.equal(payload.variants[1].price, 0);
    assert.equal(payload.variants[1].compareAtPrice, -1000);
    assert.equal(
      payload.variants.every(
        (row) => !('id' in row) && row.attributes.length === 2,
      ),
      true,
    );
    return {
      config,
      status: 201,
      statusText: '',
      headers: {},
      data: {
        success: true,
        data: { ...payload, id: 'saved', status: 2 },
        error: null,
      },
    };
  };
  const result = await productAdminService.createProduct(command);
  assert.equal(result.status, 2);
  assert.deepEqual(result.variants, command.variants);
});
