import './englishLocale.mjs';
import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';
import axios from 'axios';
import { staffAxios } from '../src/features/staffAuth/services/staffAxios.ts';
import { ApiRequestError } from '../src/shared/api/apiRequestError.ts';
import { productImageUploadService } from '../src/features/product/services/productImageUploadService.ts';
import { getImageUploadMessage } from '../src/features/product/utils/productErrors.ts';
import {
  getProductImageFileError,
  maxProductImageBytes,
} from '../src/features/product/utils/productImageUpload.ts';

const staffAdapter = staffAxios.defaults.adapter;
const plainAdapter = axios.defaults.adapter;
afterEach(() => {
  staffAxios.defaults.adapter = staffAdapter;
  axios.defaults.adapter = plainAdapter;
});

const ticket = {
  uploadUrl: 'https://api.cloudinary.com/v1_1/demo/image/upload',
  fields: {
    allowed_formats: 'jpg,png,webp',
    api_key: '1234',
    folder: 'cnweb/products',
    signature: 'abc',
    timestamp: '1315060510',
  },
};
const file = new File(['image'], 'polo.png', { type: 'image/png' });

/** Settles like a real adapter: statuses outside 2xx reject with an Axios error. */
function respond(config, status, data) {
  const response = { config, status, statusText: '', headers: {}, data };
  if (status < 300) return Promise.resolve(response);
  return Promise.reject(
    new axios.AxiosError('failed', 'ERR', config, null, response),
  );
}

test('the ticket comes from the staff API', async () => {
  let request;
  staffAxios.defaults.adapter = (config) => {
    request = config;
    return respond(config, 200, { success: true, data: ticket, error: null });
  };
  assert.deepEqual(await productImageUploadService.createTicket(), ticket);
  assert.equal(request.method, 'post');
  assert.equal(request.url, '/v1/admin/products/image-uploads/signature');
});

test('the file is sent with unchanged signed fields and no staff token', async () => {
  let request;
  axios.defaults.adapter = (config) => {
    request = config;
    return respond(config, 200, {
      secure_url: 'https://res.cloudinary.com/demo/polo.png',
    });
  };
  assert.equal(
    await productImageUploadService.uploadImage(ticket, file),
    'https://res.cloudinary.com/demo/polo.png',
  );
  assert.equal(request.url, ticket.uploadUrl);
  assert.equal(request.headers.Authorization, undefined);
  const { file: sent, ...fields } = Object.fromEntries(request.data.entries());
  assert.deepEqual(fields, ticket.fields);
  assert.equal(sent.name, 'polo.png');
});

test('a response without an HTTPS address is a failure', async () => {
  for (const data of [{}, { secure_url: 'http://res.cloudinary.com/x.png' }]) {
    axios.defaults.adapter = (config) => respond(config, 200, data);
    await assert.rejects(productImageUploadService.uploadImage(ticket, file));
  }
});

test('upload failures produce actionable English copy', async () => {
  axios.defaults.adapter = (config) =>
    respond(config, 400, { error: { message: 'Invalid image file' } });
  const rejected = await productImageUploadService
    .uploadImage(ticket, file)
    .catch((error) => error);
  assert.match(getImageUploadMessage(rejected), /rejected this file/);

  const failure = (status, code) =>
    new ApiRequestError({
      status,
      code,
      message: 'Thông báo từ máy chủ',
      timestamp: '',
      fieldErrors: [],
    });
  assert.match(
    getImageUploadMessage(failure(409, 'IMAGE_UPLOAD_NOT_CONFIGURED')),
    /not set up.*image URL/,
  );
  assert.match(getImageUploadMessage(failure(403, 'FORBIDDEN')), /permission/);
  assert.match(getImageUploadMessage(new Error('x')), /Unable to upload/);
});

test('files are checked before upload', () => {
  const check = (type, size) => getProductImageFileError({ type, size });
  assert.equal(check('image/webp', maxProductImageBytes), null);
  assert.match(check('image/jpeg', maxProductImageBytes + 1), /10 MB/);
  assert.match(check('image/svg+xml', 10), /JPG, PNG or WebP/);
  assert.match(check('image/png', 0), /empty/);
});
