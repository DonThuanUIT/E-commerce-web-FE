import assert from 'node:assert/strict';
import test, { afterEach, beforeEach } from 'node:test';
import axios from 'axios';
import { axiosInstance } from '../src/config/axios.ts';
import { authService } from '../src/features/auth/services/authService.ts';
import { profileService } from '../src/features/auth/services/profileService.ts';
import { completeOAuthSignIn } from '../src/features/auth/services/oauthSignIn.ts';
import {
  rememberOAuthStart,
  takeOAuthStart,
} from '../src/features/auth/utils/oauthStart.ts';
import { safeRedirectPath } from '../src/features/auth/utils/redirectPath.ts';

const customer = { id: 'customer-1', email: 'a@b.vn', fullName: 'A' };
const adapter = axiosInstance.defaults.adapter;
const originalWindow = globalThis.window;
let requests;
let failing;

function memoryStorage() {
  const store = new Map();
  return {
    getItem: (key) => store.get(key) ?? null,
    setItem: (key, value) => store.set(key, String(value)),
    removeItem: (key) => store.delete(key),
  };
}

beforeEach(() => {
  requests = [];
  failing = new Set();
  globalThis.window = {
    localStorage: memoryStorage(),
    sessionStorage: memoryStorage(),
  };
  axiosInstance.defaults.adapter = async (config) => {
    requests.push(config);
    const response = {
      config,
      data: {
        success: true,
        data: { accessToken: 'new-token', customer },
        error: null,
      },
      status: 200,
      statusText: 'OK',
      headers: {},
    };
    if (!failing.has(config.url)) return response;
    throw new axios.AxiosError('failed', 'ERR_BAD_REQUEST', config, undefined, {
      ...response,
      data: null,
      status: 401,
    });
  };
});

afterEach(() => {
  axiosInstance.defaults.adapter = adapter;
  globalThis.window = originalWindow;
});

test('a successful return opens the session, merges the guest cart and keeps the page', async () => {
  globalThis.window.localStorage.setItem(
    'customer_access_token',
    'expired-token',
  );
  globalThis.window.localStorage.setItem('guest_cart_token', 'guest-1');
  rememberOAuthStart('/checkout?step=2');

  assert.deepEqual(await completeOAuthSignIn('success'), {
    status: 'signedIn',
    customerId: 'customer-1',
    mergedGuestToken: 'guest-1',
    redirect: '/checkout?step=2',
  });

  const [refresh, merge] = requests;
  assert.equal(refresh.url, '/v1/auth/refresh');
  assert.equal(refresh.withCredentials, true);
  assert.equal(refresh.headers.Authorization, undefined);
  assert.equal(merge.url, '/v1/cart/merge');
  assert.equal(merge.headers.Authorization, 'Bearer new-token');
  assert.equal(merge.headers['X-Guest-Cart-Token'], 'guest-1');
  assert.equal(requests.length, 2);
});

test('without a guest cart nothing is merged', async () => {
  rememberOAuthStart(null);
  const outcome = await completeOAuthSignIn('success');
  assert.equal(outcome.mergedGuestToken, null);
  assert.equal(outcome.redirect, '/');
  assert.equal(requests.length, 1);
});

test('a failed merge keeps the guest cart and the new session', async () => {
  failing.add('/v1/cart/merge');
  globalThis.window.localStorage.setItem('guest_cart_token', 'guest-1');
  rememberOAuthStart('/');

  const outcome = await completeOAuthSignIn('success');

  assert.equal(outcome.status, 'signedIn');
  assert.equal(outcome.mergedGuestToken, null);
  assert.equal(
    globalThis.window.localStorage.getItem('guest_cart_token'),
    'guest-1',
  );
});

test('a callback link that this tab did not start signs nobody in', async () => {
  const outcome = await completeOAuthSignIn('success');
  assert.equal(outcome.status, 'failed');
  assert.equal(requests.length, 0);
});

test('a callback works once', async () => {
  rememberOAuthStart('/');
  await completeOAuthSignIn('success');
  assert.equal((await completeOAuthSignIn('success')).status, 'failed');
  assert.equal(requests.length, 1);
});

test('a provider error is reported without asking for a session', async () => {
  rememberOAuthStart('/checkout');
  assert.deepEqual(await completeOAuthSignIn('OAUTH_ACCOUNT_LINK_REQUIRED'), {
    status: 'failed',
    code: 'OAUTH_ACCOUNT_LINK_REQUIRED',
    linking: false,
    redirect: '/checkout',
  });
  assert.equal(requests.length, 0);
});

test('a failed link keeps the session and returns to the profile', async () => {
  globalThis.window.localStorage.setItem('customer_access_token', 'current');
  rememberOAuthStart('/account/profile', true);
  assert.deepEqual(await completeOAuthSignIn('OAUTH_IDENTITY_CONFLICT'), {
    status: 'failed',
    code: 'OAUTH_IDENTITY_CONFLICT',
    linking: true,
    redirect: '/account/profile',
  });
  assert.equal(
    globalThis.window.localStorage.getItem('customer_access_token'),
    'current',
  );
});

test('linking identifies the customer and opens the backend address', async () => {
  globalThis.window.localStorage.setItem('customer_access_token', 'current');
  const { adapter: respond } = axiosInstance.defaults;
  axiosInstance.defaults.adapter = async (config) => {
    const response = await respond(config);
    response.data.data = {
      authorizationPath: '/oauth2/authorization/google?link=true',
    };
    return response;
  };
  assert.equal(
    await profileService.startLinking({
      provider: 'google',
      authorizationUrl: 'https://api.shop.vn/oauth2/authorization/google',
    }),
    'https://api.shop.vn/oauth2/authorization/google?link=true',
  );
  const [link] = requests;
  assert.equal(link.url, '/v1/auth/oauth/google/link');
  assert.equal(link.withCredentials, true);
  assert.equal(link.headers.Authorization, 'Bearer current');
});

test('unlinking removes only the chosen provider', async () => {
  await profileService.unlinkProvider('facebook');
  assert.equal(requests[0].method, 'delete');
  assert.equal(requests[0].url, '/v1/customers/me/linked-providers/facebook');
});

test('a refused refresh cookie leaves the visitor signed out', async () => {
  failing.add('/v1/auth/refresh');
  rememberOAuthStart('/');
  assert.equal((await completeOAuthSignIn('success')).status, 'failed');
  assert.equal(
    globalThis.window.localStorage.getItem('customer_access_token'),
    null,
  );
});

test('a started sign-in expires after 15 minutes', () => {
  rememberOAuthStart('/', false, 1_000);
  assert.deepEqual(takeOAuthStart(1_000 + 900_000), {
    redirect: '/',
    linking: false,
  });
  rememberOAuthStart('/', false, 1_000);
  assert.equal(takeOAuthStart(1_000 + 900_001), null);
});

test('only paths inside the site are used after signing in', () => {
  assert.equal(
    safeRedirectPath('/account/orders?page=2'),
    '/account/orders?page=2',
  );
  for (const unsafe of [
    null,
    '',
    'https://evil.example',
    '//evil.example',
    '/\\evil.example',
  ])
    assert.equal(safeRedirectPath(unsafe), '/');
});

test('providers are read without a stored token', async () => {
  globalThis.window.localStorage.setItem(
    'customer_access_token',
    'expired-token',
  );
  await authService.getOAuthProviders();
  assert.equal(requests[0].url, '/v1/auth/oauth/providers');
  assert.equal(requests[0].headers.Authorization, undefined);
});
