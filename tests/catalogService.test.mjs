import assert from 'node:assert/strict';
import test from 'node:test';
import axios from 'axios';
import { setupResponseInterceptor } from '../src/config/interceptors/responseInterceptor.ts';
import { buildCatalogQueryString } from '../src/features/catalog/utils/catalogQuery.ts';
import { ApiRequestError } from '../src/shared/api/apiRequestError.ts';
import { normalizeSearchText } from '../src/shared/utils/formatters.ts';
import { orderCategories } from '../src/features/catalog/utils/categoryOrder.ts';
import { selectHeaderCategories } from '../src/features/catalog/utils/headerCategories.ts';
import {
  addSearchHistory,
  parseSearchHistory,
  removeSearchHistory,
} from '../src/features/catalog/utils/searchHistory.ts';

test('sorts siblings at each level, preserving API ties and cached arrays', () => {
  const node = (id, sortOrder, children = []) => ({ id, sortOrder, children });
  const children = Object.freeze([node('z', 2), node('a', 2), node('b', 0)]);
  const tree = Object.freeze([node('last', 10), node('first', 2, children)]);
  const sorted = orderCategories(tree);
  assert.deepEqual(
    sorted.map((n) => n.id),
    ['first', 'last'],
  );
  assert.deepEqual(
    sorted[0].children.map((n) => n.id),
    ['b', 'z', 'a'],
  );
  assert.deepEqual(tree[1].children, children);
  assert.deepEqual(orderCategories([]), []);
});

test('header navigation includes only up to three short root categories in API order', () => {
  const category = (name, slug, children = []) => ({
    id: slug,
    name,
    slug,
    children,
  });
  const categories = [
    category('Áo Polo Nam', 'ao-polo-nam'),
    category('Nữ', 'nu'),
    category('Quần Short Nam', 'quan-short-nam'),
    category('Nam', 'nam'),
    category('Áo Thun Nam', 'ao-thun-nam'),
    category('Áo dài', 'ao-dai', [
      category('Áo dài truyền thống', 'ao-dai-truyen-thong'),
    ]),
    category('Áo khoác', 'ao-khoac'),
  ];

  assert.deepEqual(
    selectHeaderCategories(categories).map(({ name }) => name),
    ['Nữ', 'Nam', 'Áo dài'],
  );
});

function createClient(adapter) {
  const client = axios.create({ adapter, baseURL: '/api' });
  setupResponseInterceptor(client);
  return client;
}

function jsonResponse(config, data, status = 200) {
  return {
    config,
    data,
    status,
    statusText: 'OK',
    headers: {},
  };
}

test('buildCatalogQueryString omits unset values and serializes repeated attributeValueIds', () => {
  assert.equal(buildCatalogQueryString({}), '');

  const query = buildCatalogQueryString({
    page: 0,
    size: 12,
    sort: 'price,asc',
    minPrice: 200000,
    maxPrice: 1500000,
    inStock: true,
    keyword: 'áo thun',
    attributeValueIds: ['attr-1', 'attr-2'],
  });

  assert.equal(
    query,
    'page=0&size=12&sort=price%2Casc&minPrice=200000&maxPrice=1500000&inStock=true&keyword=%C3%A1o+thun&attributeValueIds=attr-1&attributeValueIds=attr-2',
  );
  assert.equal(query.includes('attributeValueIds[]'), false);
});

test('buildCatalogQueryString cuts a keyword to the length the API accepts', () => {
  assert.equal(
    buildCatalogQueryString({ keyword: 'a'.repeat(255) }),
    `keyword=${'a'.repeat(100)}`,
  );
});

test('normalizeSearchText strips Vietnamese accents and đ/Đ consistently', () => {
  assert.equal(
    normalizeSearchText('  Áo Khoác Dạ Nữ Đen  '),
    'ao khoac da nu den',
  );
  assert.equal(normalizeSearchText('Đồ Thể Thao Nam'), 'do the thao nam');
});

test('search history trims, de-duplicates and keeps only the six latest searches', () => {
  const history = parseSearchHistory(
    JSON.stringify([
      '  Áo polo  ',
      'ao polo',
      'Blazer',
      'Quần',
      'Áo dài',
      'Váy',
      'Áo khoác',
      'Túi',
    ]),
  );

  assert.deepEqual(history, [
    'Áo polo',
    'Blazer',
    'Quần',
    'Áo dài',
    'Váy',
    'Áo khoác',
  ]);
  assert.deepEqual(addSearchHistory(history, '  AO POLO '), [
    'AO POLO',
    'Blazer',
    'Quần',
    'Áo dài',
    'Váy',
    'Áo khoác',
  ]);
  assert.deepEqual(removeSearchHistory(history, 'blazer'), [
    'Áo polo',
    'Quần',
    'Áo dài',
    'Váy',
    'Áo khoác',
  ]);
});

test('search history ignores malformed storage and blank searches', () => {
  assert.deepEqual(parseSearchHistory('{not json'), []);
  assert.deepEqual(parseSearchHistory(JSON.stringify({ term: 'polo' })), []);
  assert.deepEqual(addSearchHistory(['Polo'], '  '), ['Polo']);
});

test('catalog HTTP contracts handle category tree, product pagination, category filters, and errors', async () => {
  const seenUrls = [];
  const client = createClient(async (config) => {
    seenUrls.push(config.url);

    if (config.url === '/v1/categories/tree') {
      return jsonResponse(config, {
        success: true,
        data: [
          {
            id: 'cat-1',
            parentId: null,
            name: 'Áo Nam',
            slug: 'ao-nam',
            imageUrl: null,
            sortOrder: 1,
            isActive: true,
            children: [],
          },
        ],
        error: null,
      });
    }

    if (config.url?.startsWith('/v1/products?')) {
      return jsonResponse(config, {
        success: true,
        data: {
          items: [
            {
              id: 'prod-1',
              name: 'Áo Polo Thể Thao',
              slug: 'ao-polo-the-thao',
              primaryImageUrl: null,
              basePrice: 299000,
              minPrice: 299000,
              avgRating: 4.8,
              reviewCount: 12,
              soldCount: 40,
            },
          ],
          page: 0,
          size: 12,
          totalElements: 1,
          totalPages: 1,
          first: true,
          last: true,
        },
        error: null,
      });
    }

    if (config.url === '/v1/categories/ao-nam/filters') {
      return jsonResponse(config, {
        success: true,
        data: {
          minPrice: 199000,
          maxPrice: 999000,
          attributes: [
            {
              id: 'attr-size',
              name: 'Size',
              values: [{ id: 'val-m', value: 'M', colorHex: null }],
            },
          ],
        },
        error: null,
      });
    }

    return jsonResponse(
      config,
      {
        success: false,
        data: null,
        error: {
          status: 404,
          code: 'CATEGORY_NOT_FOUND',
          message: 'Category not found',
          timestamp: '2026-12-09T12:00:00Z',
          path: config.url,
          fieldErrors: [],
        },
      },
      404,
    );
  });

  const treeRes = await client.get('/v1/categories/tree');
  assert.equal(treeRes.data.data.length, 1);
  assert.equal(treeRes.data.data[0].slug, 'ao-nam');

  const query = buildCatalogQueryString({
    page: 0,
    size: 12,
    attributeValueIds: ['val-m'],
  });
  const productsRes = await client.get(`/v1/products?${query}`);
  assert.equal(productsRes.data.data.items[0].slug, 'ao-polo-the-thao');

  const filtersRes = await client.get('/v1/categories/ao-nam/filters');
  assert.equal(filtersRes.data.data.attributes[0].values[0].value, 'M');

  await assert.rejects(
    () => client.get('/v1/categories/unknown/filters'),
    (err) => {
      assert.ok(err instanceof ApiRequestError);
      assert.equal(err.code, 'CATEGORY_NOT_FOUND');
      return true;
    },
  );

  assert.deepEqual(seenUrls, [
    '/v1/categories/tree',
    '/v1/products?page=0&size=12&attributeValueIds=val-m',
    '/v1/categories/ao-nam/filters',
    '/v1/categories/unknown/filters',
  ]);
});
