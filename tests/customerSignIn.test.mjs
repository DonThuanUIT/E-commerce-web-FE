import assert from 'node:assert/strict';
import test from 'node:test';
import { QueryClient, QueryObserver } from '@tanstack/react-query';
import { adoptCustomerCart } from '../src/features/auth/utils/adoptCustomerCart.ts';
import { cartService } from '../src/features/cart/services/cartService.ts';
import { EMPTY_CART } from '../src/features/cart/types/cartType.ts';

function createClient(t) {
  const client = new QueryClient();
  t.after(() => client.clear());
  t.mock.method(cartService, 'getCart', async () => EMPTY_CART);
  return client;
}

test('signing in drops the data cached for the previous customer', async (t) => {
  const client = createClient(t);
  const privateKeys = [
    ['customer-addresses', 'list'],
    ['orders', 'history', { page: 0 }],
    ['returns', 'list'],
    ['wishlist'],
    ['wishlist', 'status', 'product-1'],
    ['cart', 'customer', 'previous'],
  ];
  for (const key of privateKeys) client.setQueryData(key, ['private']);

  await adoptCustomerCart(client, 'next', null);

  for (const key of privateKeys)
    assert.equal(client.getQueryData(key), undefined, key.join('/'));
});

test('signing in keeps the data the page is showing', async (t) => {
  const client = createClient(t);
  const queryKey = ['categories', 'tree'];
  client.setQueryData(queryKey, ['Nữ']);
  const observer = new QueryObserver(client, { queryKey, staleTime: Infinity });
  t.after(observer.subscribe(() => {}));

  await adoptCustomerCart(client, 'next', null);

  assert.deepEqual(client.getQueryData(queryKey), ['Nữ']);
});
