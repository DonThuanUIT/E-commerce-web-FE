import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';
import { AxiosError } from 'axios';
import { axiosInstance } from '../src/config/axios.ts';
import { wishlistService } from '../src/features/wishlist/services/wishlistService.ts';
import { ApiRequestError } from '../src/shared/api/apiRequestError.ts';

const originalAdapter = axiosInstance.defaults.adapter;

afterEach(() => {
  axiosInstance.defaults.adapter = originalAdapter;
});

test('getWishlist keeps a valid empty list distinct from a failed response', async () => {
  axiosInstance.defaults.adapter = async (config) => ({
    config,
    data: { success: true, data: [], error: null },
    status: 200,
    statusText: 'OK',
    headers: {},
  });

  assert.deepEqual(await wishlistService.getWishlist(), []);
});

test('getWishlist rejects a success envelope without wishlist data', async () => {
  axiosInstance.defaults.adapter = async (config) => ({
    config,
    data: { success: true, data: null, error: null },
    status: 200,
    statusText: 'OK',
    headers: {},
  });

  await assert.rejects(wishlistService.getWishlist(), (error) => {
    assert.ok(error instanceof Error);
    assert.ok(error.message);
    return true;
  });
});

test('getWishlist preserves normalized network failures instead of reporting empty', async () => {
  axiosInstance.defaults.adapter = async (config) => {
    throw new AxiosError('private transport details', 'ERR_NETWORK', config);
  };

  await assert.rejects(wishlistService.getWishlist(), (error) => {
    assert.ok(error instanceof ApiRequestError);
    assert.equal(error.status, 0);
    assert.equal(error.code, 'ERR_NETWORK');
    return true;
  });
});

test('checkStatus rejects a malformed response instead of reporting not wishlisted', async () => {
  axiosInstance.defaults.adapter = async (config) => ({
    config,
    data: { success: true, data: null, error: null },
    status: 200,
    statusText: 'OK',
    headers: {},
  });

  await assert.rejects(wishlistService.checkStatus('product-1'), (error) => {
    assert.ok(error instanceof Error);
    assert.ok(error.message);
    return true;
  });
});
