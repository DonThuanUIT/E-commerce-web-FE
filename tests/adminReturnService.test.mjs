import assert from 'node:assert/strict';
import test from 'node:test';
import { adminReturnService } from '../src/features/adminReturn/services/adminReturnService.ts';
import {
  formatReturnCode,
  getReturnActionError,
  isRestockable,
  validateRefundAmount,
} from '../src/features/adminReturn/utils/returnProcessing.ts';
import { staffAxios } from '../src/features/staffAuth/services/staffAxios.ts';
import { ApiRequestError } from '../src/shared/api/apiRequestError.ts';

function ok(data) {
  return { data: { success: true, data, error: null } };
}

test('getReturns sends only filled filters through the staff client', async (t) => {
  const get = t.mock.method(staffAxios, 'get', async () => ok({ items: [] }));

  await adminReturnService.getReturns({
    q: '  ORD-1 ',
    status: '',
    type: 'REFUND',
    page: 0,
    size: 10,
  });

  const [url, config] = get.mock.calls[0].arguments;
  assert.equal(url, '/v1/admin/returns');
  assert.deepEqual(config.params, {
    q: 'ORD-1',
    status: undefined,
    type: 'REFUND',
    page: 0,
    size: 10,
  });
});

test('process posts the action body to its endpoint', async (t) => {
  const post = t.mock.method(staffAxios, 'post', async () => ok({}));
  const body = {
    items: [{ returnItemId: 'i1', condition: 'INTACT', restock: true }],
  };

  await adminReturnService.process({
    returnId: 'r1',
    action: 'receive',
    body,
  });

  assert.deepEqual(post.mock.calls[0].arguments, [
    '/v1/admin/returns/r1/receive',
    body,
  ]);
});

test('only intact and opened goods can be restocked', () => {
  assert.equal(isRestockable('INTACT'), true);
  assert.equal(isRestockable('OPENED'), true);
  assert.equal(isRestockable('DAMAGED'), false);
  assert.equal(isRestockable('DEFECTIVE'), false);
});

test('validateRefundAmount accepts whole amounts up to the requested one', () => {
  assert.equal(validateRefundAmount('100000', 100000), null);
  assert.equal(validateRefundAmount(' 1 ', 100000), null);
  for (const invalid of ['', '0', '-5', '1.5', 'abc', '100001']) {
    assert.notEqual(validateRefundAmount(invalid, 100000), null, invalid);
  }
});

test('formatReturnCode shortens the id and errors are translated by code', () => {
  assert.equal(
    formatReturnCode('7c1b4c7e-3f0a-4f4e-9d52-0d3b3a3f8a10'),
    '7C1B4C7E',
  );
  const error = new ApiRequestError({
    status: 409,
    code: 'INSUFFICIENT_STOCK',
    message: 'Quantity exceeds available stock',
    timestamp: '',
    fieldErrors: [],
  });
  assert.match(getReturnActionError(error), /tồn kho khả dụng/);
  assert.equal(getReturnActionError(new Error('Lỗi khác')), 'Lỗi khác');
});
