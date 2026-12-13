import assert from 'node:assert/strict';
import test from 'node:test';
import axios from 'axios';
import { setupResponseInterceptor } from '../src/config/interceptors/responseInterceptor.ts';
import { guestCartTokenStorage } from '../src/features/cart/utils/guestCartTokenStorage.ts';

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

function withMockLocalStorage(fn) {
  const store = new Map();
  const originalWindow = globalThis.window;

  globalThis.window = {
    localStorage: {
      getItem: (key) => (store.has(key) ? store.get(key) : null),
      setItem: (key, value) => store.set(key, String(value)),
      removeItem: (key) => store.delete(key),
    },
  };

  try {
    return fn(store);
  } finally {
    globalThis.window = originalWindow;
  }
}

test('guestCartTokenStorage persists, trims, reads, and clears X-Guest-Cart-Token', () => {
  withMockLocalStorage(() => {
    assert.equal(guestCartTokenStorage.getToken(), null);

    guestCartTokenStorage.setToken('   ');
    assert.equal(guestCartTokenStorage.getToken(), null);

    guestCartTokenStorage.setToken('  guest-cart-uuid-123  ');
    assert.equal(guestCartTokenStorage.getToken(), 'guest-cart-uuid-123');

    guestCartTokenStorage.clear();
    assert.equal(guestCartTokenStorage.getToken(), null);
  });
});

test('cart and auth login HTTP contracts pass X-Guest-Cart-Token across guest cart and merge', async () => {
  const recorded = [];
  const sampleCart = {
    id: 'cart-1',
    guestToken: 'guest-token-999',
    items: [
      {
        id: 'item-1',
        variantId: 'var-1',
        productId: 'prod-1',
        productName: 'Áo Polo Nam',
        productSlug: 'ao-polo-nam',
        sku: 'POLO-M',
        attributesSummary: 'Trắng / M',
        imageUrl: null,
        unitPrice: 299000,
        quantity: 2,
        lineTotal: 598000,
        availableStock: 10,
        variantActive: true,
        productActive: true,
        exceedsStock: false,
      },
    ],
    itemCount: 2,
    subtotal: 598000,
    hasUnavailableItems: false,
  };

  const client = createClient(async (config) => {
    recorded.push({
      method: config.method,
      url: config.url,
      guestHeader: config.headers?.['X-Guest-Cart-Token'],
      body: config.data,
    });

    if (config.url === '/v1/auth/login') {
      return jsonResponse(config, {
        success: true,
        data: {
          accessToken: 'jwt-customer-1',
          tokenType: 'Bearer',
          expiresInSeconds: 3600,
          customer: {
            id: 'cust-1',
            email: 'user@example.com',
            fullName: 'Nguyen Van A',
          },
        },
        error: null,
      });
    }

    return jsonResponse(config, {
      success: true,
      data: sampleCart,
      error: null,
    });
  });

  const guestHeaders = { 'X-Guest-Cart-Token': 'guest-token-999' };

  await client.get('/v1/cart', { headers: guestHeaders });
  await client.post(
    '/v1/cart/items',
    { variantId: 'var-1', quantity: 2 },
    { headers: guestHeaders },
  );
  await client.patch(
    '/v1/cart/items/item-1',
    { quantity: 3 },
    { headers: guestHeaders },
  );
  await client.delete('/v1/cart/items/item-1', { headers: guestHeaders });
  await client.post(
    '/v1/auth/login',
    { email: 'user@example.com', password: 'Password123!' },
    { headers: guestHeaders },
  );

  assert.equal(recorded.length, 5);
  assert.deepEqual(
    recorded.map((r) => [r.method?.toUpperCase(), r.url, r.guestHeader]),
    [
      ['GET', '/v1/cart', 'guest-token-999'],
      ['POST', '/v1/cart/items', 'guest-token-999'],
      ['PATCH', '/v1/cart/items/item-1', 'guest-token-999'],
      ['DELETE', '/v1/cart/items/item-1', 'guest-token-999'],
      ['POST', '/v1/auth/login', 'guest-token-999'],
    ],
  );
});
