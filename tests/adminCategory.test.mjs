import assert from 'node:assert/strict';
import test from 'node:test';
import axios from 'axios';
import { setupResponseInterceptor } from '../src/config/interceptors/responseInterceptor.ts';
import { createAdminCategoryService } from '../src/features/adminCategory/services/adminCategoryService.ts';
import { createCategoryImageUploadService } from '../src/features/adminCategory/services/categoryImageUploadService.ts';
import {
  buildParentOptions,
  buildSiblingReorder,
  countCategories,
  filterCategoryTree,
  findSiblings,
  flattenCategoryTree,
  getCategoryErrorMessage,
  isAcceptableImageUrl,
  toCategoryFormValues,
  toCategoryPayload,
  toCategorySlug,
  validateCategoryForm,
} from '../src/features/adminCategory/utils/adminCategoryHelpers.ts';
import { ApiRequestError } from '../src/shared/api/apiRequestError.ts';

function node(id, name, sortOrder, children = [], extra = {}) {
  return {
    id,
    parentId: null,
    name,
    slug: toCategorySlug(name),
    imageUrl: null,
    sortOrder,
    isActive: true,
    children,
    ...extra,
  };
}

function sampleTree() {
  return [
    node('men', 'Thời trang Nam', 10, [
      node('polo', 'Áo Polo', 1, [], { parentId: 'men' }),
      node('jeans', 'Quần Jean', 2, [], { parentId: 'men', isActive: false }),
    ]),
    node('women', 'Thời trang Nữ', 20, [], { isActive: false }),
    node('acc', 'Phụ kiện', 30, [
      node('belt', 'Thắt lưng', 0, [], { parentId: 'acc' }),
    ]),
  ];
}

function createMockClient(adapter) {
  const client = axios.create({ adapter, baseURL: '/api' });
  setupResponseInterceptor(client);
  return client;
}

function ok(config, data, status = 200) {
  return {
    config,
    data: { success: true, data, error: null },
    status,
    headers: {},
  };
}

test('toCategorySlug mirrors the backend slug rules for Vietnamese names', () => {
  assert.equal(toCategorySlug('Áo Polo Nam'), 'ao-polo-nam');
  assert.equal(toCategorySlug('Đồ  bộ -- Đặc biệt!'), 'do-bo-dac-biet');
  assert.equal(toCategorySlug('  @@@  '), '');
});

test('flattenCategoryTree orders rows depth-first and skips collapsed subtrees', () => {
  const rows = flattenCategoryTree(sampleTree());
  assert.deepEqual(
    rows.map((row) => `${row.node.id}:${row.depth}`),
    ['men:0', 'polo:1', 'jeans:1', 'women:0', 'acc:0', 'belt:1'],
  );
  assert.deepEqual(
    rows.map((row) => [row.siblingIndex, row.siblingCount]),
    [
      [0, 3],
      [0, 2],
      [1, 2],
      [1, 3],
      [2, 3],
      [0, 1],
    ],
  );

  const collapsed = flattenCategoryTree(sampleTree(), new Set(['men']));
  assert.deepEqual(
    collapsed.map((row) => row.node.id),
    ['men', 'women', 'acc', 'belt'],
  );
});

test('flattenCategoryTree marks children of a hidden category', () => {
  const tree = [
    node(
      'root',
      'Gốc',
      0,
      [node('child', 'Con', 0, [], { parentId: 'root' })],
      {
        isActive: false,
      },
    ),
  ];
  const [root, child] = flattenCategoryTree(tree);
  assert.equal(root.hiddenByAncestor, false);
  assert.equal(child.hiddenByAncestor, true);
});

test('filterCategoryTree keeps matches with their ancestors and ignores accents', () => {
  const byKeyword = filterCategoryTree(sampleTree(), 'ao polo', 'ALL');
  assert.deepEqual(
    flattenCategoryTree(byKeyword).map((row) => row.node.id),
    ['men', 'polo'],
  );

  const bySlug = filterCategoryTree(sampleTree(), 'that-lung', 'ALL');
  assert.deepEqual(
    flattenCategoryTree(bySlug).map((row) => row.node.id),
    ['acc', 'belt'],
  );

  const hidden = filterCategoryTree(sampleTree(), '', 'HIDDEN');
  assert.deepEqual(
    flattenCategoryTree(hidden).map((row) => row.node.id),
    ['men', 'jeans', 'women'],
  );

  const tree = sampleTree();
  assert.equal(filterCategoryTree(tree, '  ', 'ALL'), tree);
});

test('countCategories totals the whole tree', () => {
  assert.deepEqual(countCategories(sampleTree()), {
    total: 6,
    active: 4,
    hidden: 2,
    roots: 3,
  });
});

test('buildParentOptions excludes the edited category and its descendants', () => {
  const all = buildParentOptions(sampleTree(), null);
  assert.equal(all.length, 6);
  assert.equal(all[1].label, '— Áo Polo');

  const editingMen = buildParentOptions(sampleTree(), 'men');
  assert.deepEqual(
    editingMen.map((option) => option.id),
    ['women', 'acc', 'belt'],
  );
});

test('buildSiblingReorder swaps existing sort order values', () => {
  const roots = sampleTree();
  assert.deepEqual(buildSiblingReorder(roots, 'acc', 'up'), [
    { id: 'acc', sortOrder: 20 },
    { id: 'women', sortOrder: 30 },
  ]);
  assert.deepEqual(buildSiblingReorder(roots, 'men', 'down'), [
    { id: 'women', sortOrder: 10 },
    { id: 'men', sortOrder: 20 },
  ]);
  assert.deepEqual(buildSiblingReorder(roots, 'men', 'up'), []);
  assert.deepEqual(buildSiblingReorder(roots, 'acc', 'down'), []);
  assert.deepEqual(buildSiblingReorder(roots, 'missing', 'up'), []);
});

test('buildSiblingReorder renumbers siblings when sort orders repeat', () => {
  const siblings = [node('a', 'A', 0), node('b', 'B', 0), node('c', 'C', 0)];
  assert.deepEqual(buildSiblingReorder(siblings, 'c', 'up'), [
    { id: 'c', sortOrder: 1 },
    { id: 'b', sortOrder: 2 },
  ]);
});

test('findSiblings returns the list holding the category', () => {
  const tree = sampleTree();
  assert.equal(findSiblings(tree, 'women'), tree);
  assert.deepEqual(
    findSiblings(tree, 'jeans').map((item) => item.id),
    ['polo', 'jeans'],
  );
  assert.equal(findSiblings(tree, 'nope'), null);
});

test('isAcceptableImageUrl allows empty, relative and http(s) URLs only', () => {
  assert.equal(isAcceptableImageUrl(''), true);
  assert.equal(isAcceptableImageUrl('/images/polo.jpg'), true);
  assert.equal(isAcceptableImageUrl('https://cdn.example.com/a.jpg'), true);
  assert.equal(isAcceptableImageUrl('//evil.example.com/a.jpg'), false);
  assert.equal(isAcceptableImageUrl('javascript:alert(1)'), false);
  assert.equal(isAcceptableImageUrl('https://cdn.example.com/a b.jpg'), false);
});

test('validateCategoryForm reports invalid fields', () => {
  const valid = toCategoryFormValues(null);
  assert.deepEqual(validateCategoryForm({ ...valid, name: 'Áo khoác' }), {});

  const errors = validateCategoryForm({
    ...valid,
    name: '   ',
    imageUrl: 'ftp://x',
    sortOrder: '-1',
  });
  assert.ok(errors.name);
  assert.ok(errors.imageUrl);
  assert.ok(errors.sortOrder);

  assert.ok(validateCategoryForm({ ...valid, name: 'x'.repeat(256) }).name);
  assert.ok(validateCategoryForm({ ...valid, name: 'Áo', slug: '!!!' }).slug);
  assert.ok(validateCategoryForm({ ...valid, name: '###' }).slug);
  assert.ok(validateCategoryForm({ ...valid, name: 'Áo', slug: '---' }).slug);
  assert.ok(
    validateCategoryForm({ ...valid, name: 'A', sortOrder: '1.5' }).sortOrder,
  );
});

test('toCategoryPayload sends null for values the server derives', () => {
  const created = toCategoryPayload({
    ...toCategoryFormValues(null, 'men'),
    name: '  Áo Polo  ',
  });
  assert.deepEqual(created, {
    name: 'Áo Polo',
    slug: null,
    parentId: 'men',
    imageUrl: null,
    sortOrder: null,
    isActive: true,
  });

  const polo = sampleTree()[0].children[0];
  const edited = toCategoryPayload({
    ...toCategoryFormValues(polo),
    sortOrder: '7',
  });
  assert.deepEqual(edited, {
    name: 'Áo Polo',
    slug: 'ao-polo',
    parentId: 'men',
    imageUrl: null,
    sortOrder: 7,
    isActive: true,
  });
});

test('getCategoryErrorMessage maps backend codes to Vietnamese messages', () => {
  const conflict = new ApiRequestError({
    status: 400,
    code: 'CANNOT_DELETE_CATEGORY_WITH_PRODUCTS',
    message: 'Cannot delete category that contains active products',
    timestamp: '2026-12-20T00:00:00Z',
    fieldErrors: [],
  });
  assert.match(getCategoryErrorMessage(conflict, 'x'), /có sản phẩm/);

  const forbidden = new ApiRequestError({
    status: 403,
    code: 'ACCESS_DENIED',
    message: 'Forbidden',
    timestamp: '2026-12-20T00:00:00Z',
    fieldErrors: [],
  });
  assert.match(getCategoryErrorMessage(forbidden, 'x'), /không có quyền/);

  const invalid = new ApiRequestError({
    status: 400,
    code: 'VALIDATION_FAILED',
    message: 'Validation failed',
    timestamp: '2026-12-20T00:00:00Z',
    fieldErrors: [
      { field: 'name', message: 'Category name must not be blank' },
    ],
  });
  assert.equal(
    getCategoryErrorMessage(invalid, 'x'),
    'Category name must not be blank',
  );
  assert.equal(getCategoryErrorMessage(null, 'Lỗi mặc định'), 'Lỗi mặc định');
});

test('service loads the admin tree', async () => {
  const tree = sampleTree();
  const service = createAdminCategoryService(
    createMockClient(async (config) => {
      assert.equal(config.method, 'get');
      assert.equal(config.url, '/v1/admin/categories/tree');
      return ok(config, tree);
    }),
  );
  assert.deepEqual(await service.getTree(), tree);
});

test('service creates, updates and toggles categories', async () => {
  const calls = [];
  const saved = { id: 'polo', name: 'Áo Polo', parentId: 'men' };
  const service = createAdminCategoryService(
    createMockClient(async (config) => {
      calls.push({
        method: config.method,
        url: config.url,
        params: config.params,
        body: config.data ? JSON.parse(config.data) : null,
      });
      return ok(config, saved, config.method === 'post' ? 201 : 200);
    }),
  );
  const payload = toCategoryPayload({
    ...toCategoryFormValues(null, 'men'),
    name: 'Áo Polo',
  });

  await service.createCategory(payload);
  await service.updateCategory('polo', payload);
  await service.setStatus('polo', false);

  assert.deepEqual(calls, [
    {
      method: 'post',
      url: '/v1/admin/categories',
      params: undefined,
      body: payload,
    },
    {
      method: 'put',
      url: '/v1/admin/categories/polo',
      params: undefined,
      body: payload,
    },
    {
      method: 'patch',
      url: '/v1/admin/categories/polo/status',
      params: { isActive: false },
      body: null,
    },
  ]);
});

test('service reorders and deletes with null success payloads', async () => {
  const calls = [];
  const service = createAdminCategoryService(
    createMockClient(async (config) => {
      calls.push({
        method: config.method,
        url: config.url,
        body: config.data ? JSON.parse(config.data) : null,
      });
      return ok(config, null);
    }),
  );
  const items = [
    { id: 'men', sortOrder: 20 },
    { id: 'women', sortOrder: 10 },
  ];

  await service.reorder(items);
  await service.deleteCategory('women');

  assert.deepEqual(calls, [
    { method: 'patch', url: '/v1/admin/categories/reorder', body: { items } },
    { method: 'delete', url: '/v1/admin/categories/women', body: null },
  ]);
});

test('service rejects backend failures as ApiRequestError with the code', async () => {
  const service = createAdminCategoryService(
    createMockClient(async (config) => ({
      config,
      data: {
        success: false,
        data: null,
        error: {
          status: 409,
          code: 'CATEGORY_SLUG_ALREADY_EXISTS',
          message: 'Category slug already exists: ao-polo',
          timestamp: '2026-12-20T00:00:00Z',
          path: '/api/v1/admin/categories',
          fieldErrors: [],
        },
      },
      status: 409,
      headers: {},
    })),
  );

  await assert.rejects(
    service.createCategory(
      toCategoryPayload({ ...toCategoryFormValues(null), name: 'Áo Polo' }),
    ),
    (error) =>
      error instanceof ApiRequestError &&
      error.status === 409 &&
      error.code === 'CATEGORY_SLUG_ALREADY_EXISTS',
  );
});

test('category image upload service requests a signed ticket from the category endpoint', async () => {
  const calls = [];
  const ticket = {
    uploadUrl: 'https://api.cloudinary.com/v1_1/demo/image/upload',
    fields: {
      allowed_formats: 'jpg,png,webp',
      api_key: '1234',
      folder: 'cnweb/categories',
      signature: 'sig',
      timestamp: '1700000000',
    },
  };
  const service = createCategoryImageUploadService(
    createMockClient(async (config) => {
      calls.push({ method: config.method, url: config.url });
      return ok(config, ticket);
    }),
  );

  const result = await service.createTicket();
  assert.deepEqual(result, ticket);
  assert.deepEqual(calls, [
    { method: 'post', url: '/v1/admin/categories/image-uploads/signature' },
  ]);
});
