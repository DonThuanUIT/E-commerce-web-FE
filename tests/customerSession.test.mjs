import assert from 'node:assert/strict';
import test from 'node:test';
import { AxiosError } from 'axios';
import { axiosInstance } from '../src/config/axios.ts';
import { customerTokenStorage } from '../src/features/auth/utils/customerTokenStorage.ts';

const customer = { id: 'c1', email: 'a@b.vn', fullName: 'A', status: '1' };

function reply(config, status, data) {
  const failed = status >= 400;
  const response = {
    config,
    status,
    statusText: '',
    headers: {},
    data: {
      success: !failed,
      data: failed ? null : data,
      error: failed
        ? {
            status,
            code: status === 401 ? 'UNAUTHORIZED' : 'ERROR',
            message: 'Authentication is required',
            timestamp: '2026-12-23T00:00:00Z',
            fieldErrors: [],
          }
        : null,
    },
  };
  if (failed) {
    throw new AxiosError('failed', 'ERR', config, undefined, response);
  }
  return response;
}

/**
 * Installs browser storage and a backend that rejects every token but `validToken`,
 * including on public paths. `refresh` answers the refresh endpoint.
 */
function setup(t, { token = 'dead', validToken = 'fresh', refresh }) {
  const values = new Map();
  if (token) values.set('customer_access_token', token);
  values.set('customer_profile', JSON.stringify(customer));

  const window = new EventTarget();
  window.localStorage = {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
    removeItem: (key) => values.delete(key),
  };
  const previousWindow = globalThis.window;
  const previousAdapter = axiosInstance.defaults.adapter;
  globalThis.window = window;

  const sent = [];
  axiosInstance.defaults.adapter = async (config) => {
    const authorization = config.headers.Authorization;
    sent.push([config.method, config.url, authorization]);
    // Let concurrent requests overlap as they would on a network.
    await new Promise((resolve) => setImmediate(resolve));
    if (config.url === '/v1/auth/refresh') {
      assert.equal(config.withCredentials, true);
      return refresh(config);
    }
    if (authorization && authorization !== `Bearer ${validToken}`) {
      return reply(config, 401);
    }
    if (config.url.startsWith('/v1/customers/me') && !authorization) {
      return reply(config, 401);
    }
    return reply(config, 200, { body: config.data ?? null });
  };
  let expiries = 0;
  const unsubscribe = customerTokenStorage.subscribeToExpiry(() => {
    expiries += 1;
  });
  t.after(() => {
    unsubscribe();
    axiosInstance.defaults.adapter = previousAdapter;
    if (previousWindow === undefined) delete globalThis.window;
    else globalThis.window = previousWindow;
  });
  return { sent, expiries: () => expiries };
}

const refreshed = (config) =>
  reply(config, 200, { accessToken: 'fresh', customer });
const refused = (config) => reply(config, 401);
const refreshCalls = (sent) =>
  sent.filter(([, url]) => url === '/v1/auth/refresh');

test('an expired token is refreshed once for concurrent requests', async (t) => {
  const { sent, expiries } = setup(t, { refresh: refreshed });
  await Promise.all([
    axiosInstance.get('/v1/products/p1'),
    axiosInstance.get('/v1/categories'),
    axiosInstance.get('/v1/customers/me'),
  ]);

  assert.deepEqual(refreshCalls(sent), [
    ['post', '/v1/auth/refresh', undefined],
  ]);
  assert.equal(sent.filter(([, , auth]) => auth === 'Bearer fresh').length, 3);
  assert.equal(customerTokenStorage.getAccessToken(), 'fresh');
  assert.deepEqual(customerTokenStorage.getCustomerProfile(), customer);
  assert.equal(expiries(), 0);
});

test('a write is repeated with its body after a refresh', async (t) => {
  setup(t, { refresh: refreshed });
  const response = await axiosInstance.post('/v1/cart/items', { quantity: 2 });
  assert.deepEqual(JSON.parse(response.data.data.body), { quantity: 2 });
});

for (const status of [401, 403]) {
  test(`public pages load as a guest when the refresh answers ${status}`, async (t) => {
    const { sent, expiries } = setup(t, {
      refresh: (config) => reply(config, status),
    });
    const response = await axiosInstance.get('/v1/products/p1');

    assert.equal(response.status, 200);
    assert.deepEqual(sent.at(-1), ['get', '/v1/products/p1', undefined]);
    assert.equal(customerTokenStorage.getAccessToken(), null);
    assert.equal(customerTokenStorage.getCustomerProfile(), null);
    assert.equal(expiries(), 1);
  });
}

test('a protected request with a dead session still fails with 401', async (t) => {
  const { sent, expiries } = setup(t, { refresh: refused });
  await assert.rejects(axiosInstance.get('/v1/customers/me'), {
    name: 'ApiRequestError',
    status: 401,
  });
  assert.equal(refreshCalls(sent).length, 1);
  assert.equal(expiries(), 1);
});

test('a write is not repeated as a guest', async (t) => {
  const { sent } = setup(t, { refresh: refused });
  await assert.rejects(axiosInstance.post('/v1/cart/items', {}), {
    status: 401,
  });
  assert.equal(sent.filter(([, url]) => url === '/v1/cart/items').length, 1);
});

test('a failed refresh keeps the session when the backend did not refuse it', async (t) => {
  const { expiries } = setup(t, { refresh: (config) => reply(config, 503) });
  await assert.rejects(axiosInstance.get('/v1/products/p1'), { status: 503 });
  assert.equal(customerTokenStorage.getAccessToken(), 'dead');
  assert.equal(expiries(), 0);
});

test('a rejected renewed token does not refresh again', async (t) => {
  const { sent } = setup(t, { validToken: 'other', refresh: refreshed });
  await assert.rejects(axiosInstance.get('/v1/products/p1'), { status: 401 });
  assert.equal(refreshCalls(sent).length, 1);
});

test('a logout during the refresh is not undone', async (t) => {
  setup(t, {
    refresh: (config) => {
      customerTokenStorage.clear();
      return refreshed(config);
    },
  });
  await axiosInstance.get('/v1/products/p1');
  assert.equal(customerTokenStorage.getAccessToken(), null);
});

test('a 401 without a stored token is not refreshed', async (t) => {
  const { sent } = setup(t, { token: null, refresh: refreshed });
  await assert.rejects(axiosInstance.get('/v1/customers/me'), { status: 401 });
  assert.equal(refreshCalls(sent).length, 0);
});
