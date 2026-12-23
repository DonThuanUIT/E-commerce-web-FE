import assert from 'node:assert/strict';
import test from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import {
  useCreateProduct,
  usePublishProduct,
  useUpdateProductSizeChart,
} from '../src/features/product/hooks/useProductAdmin.ts';
import {
  categoryKeys,
  productAdminKeys,
  productKeys,
} from '../src/features/product/hooks/productKeys.ts';
import { productAdminService } from '../src/features/product/services/productAdminService.ts';
import { ApiRequestError } from '../src/shared/api/apiRequestError.ts';

// Server rendering obtains the mutation controls without introducing a DOM test runner.
function captureMutation(useProductMutation, queryClient) {
  let mutation;
  function Capture() {
    mutation = useProductMutation();
    return null;
  }
  renderToStaticMarkup(
    createElement(
      QueryClientProvider,
      { client: queryClient },
      createElement(Capture),
    ),
  );
  return mutation;
}

function createClient(t) {
  const client = new QueryClient({
    defaultOptions: {
      queries: { staleTime: Infinity },
      mutations: { retry: 3, retryDelay: 0 },
    },
  });
  t.after(() => client.clear());
  return client;
}

const draft = { id: 'product-1', slug: 'polo-cotton', status: 2 };

test('create hook caches the saved DRAFT and invalidates only admin lists', async (t) => {
  const client = createClient(t);
  const listKey = [...productAdminKeys.lists(), { page: 0 }];
  client.setQueryData(listKey, []);
  client.setQueryData(categoryKeys.adminTree(), []);
  const command = { name: 'Polo cotton' };
  t.mock.method(productAdminService, 'createProduct', async (input) => {
    assert.equal(input, command);
    return draft;
  });

  const mutation = captureMutation(useCreateProduct, client);
  assert.deepEqual(await mutation.mutateAsync(command), draft);
  assert.deepEqual(
    client.getQueryData(productAdminKeys.detail(draft.id)),
    draft,
  );
  assert.equal(client.getQueryState(listKey).isInvalidated, true);
  assert.equal(
    client.getQueryState(categoryKeys.adminTree()).isInvalidated,
    false,
  );
});

test('publish hook replaces DRAFT and invalidates its public slug and admin lists', async (t) => {
  const client = createClient(t);
  const active = { ...draft, status: 1 };
  client.setQueryData(productAdminKeys.detail(draft.id), draft);
  client.setQueryData(productAdminKeys.lists(), []);
  client.setQueryData(productKeys.detail(draft.slug), { slug: draft.slug });
  client.setQueryData(productKeys.detail('another-product'), {
    slug: 'another-product',
  });
  t.mock.method(productAdminService, 'publishProduct', async (id) => {
    assert.equal(id, draft.id);
    return active;
  });

  const mutation = captureMutation(usePublishProduct, client);
  assert.deepEqual(await mutation.mutateAsync(draft.id), active);
  assert.deepEqual(
    client.getQueryData(productAdminKeys.detail(draft.id)),
    active,
  );
  assert.equal(
    client.getQueryState(productAdminKeys.lists()).isInvalidated,
    true,
  );
  assert.equal(
    client.getQueryState(productKeys.detail(draft.slug)).isInvalidated,
    true,
  );
  assert.equal(
    client.getQueryState(productKeys.detail('another-product')).isInvalidated,
    false,
  );
});

test('size chart hook refreshes admin lists and only the changed public product', async (t) => {
  const client = createClient(t);
  const listKey = productAdminKeys.list({ page: 0, size: 20 });
  client.setQueryData(listKey, { items: [] });
  client.setQueryData(productKeys.detail(draft.slug), { sizeChartId: null });
  client.setQueryData(productKeys.detail('another-product'), {});
  const input = { id: draft.id, sizeChartId: 'chart-1' };
  const saved = { ...draft, sizeChartId: 'chart-1' };
  t.mock.method(productAdminService, 'updateSizeChart', async (...args) => {
    assert.deepEqual(args, [draft.id, 'chart-1']);
    return saved;
  });

  const mutation = captureMutation(useUpdateProductSizeChart, client);
  assert.deepEqual(await mutation.mutateAsync(input), saved);
  assert.deepEqual(
    client.getQueryData(productAdminKeys.detail(draft.id)),
    saved,
  );
  assert.equal(client.getQueryState(listKey).isInvalidated, true);
  assert.equal(
    client.getQueryState(productKeys.detail(draft.slug)).isInvalidated,
    true,
  );
  assert.equal(
    client.getQueryState(productKeys.detail('another-product')).isInvalidated,
    false,
  );
});

for (const [name, useMutationHook, method, variables] of [
  ['create', useCreateProduct, 'createProduct', {}],
  ['publish', usePublishProduct, 'publishProduct', draft.id],
  [
    'size chart',
    useUpdateProductSizeChart,
    'updateSizeChart',
    { id: draft.id, sizeChartId: null },
  ],
]) {
  test(`${name} failure keeps saved data and disables inherited retries`, async (t) => {
    const client = createClient(t);
    client.setQueryData(productAdminKeys.detail(draft.id), draft);
    client.setQueryData(productAdminKeys.lists(), []);
    const error = new ApiRequestError({
      status: 403,
      code: 'FORBIDDEN',
      message: 'Permission required',
      timestamp: '2026-10-24T00:00:00Z',
      fieldErrors: [],
    });
    const serviceMock = t.mock.method(productAdminService, method, async () => {
      throw error;
    });

    const mutation = captureMutation(useMutationHook, client);
    await assert.rejects(
      mutation.mutateAsync(variables),
      (caught) => caught === error,
    );
    assert.equal(serviceMock.mock.callCount(), 1);
    assert.deepEqual(
      client.getQueryData(productAdminKeys.detail(draft.id)),
      draft,
    );
    assert.equal(
      client.getQueryState(productAdminKeys.lists()).isInvalidated,
      false,
    );
  });
}
