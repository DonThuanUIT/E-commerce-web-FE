import assert from 'node:assert/strict';
import test from 'node:test';
import { axiosInstance } from '../src/config/axios.ts';
import { adminSupportService } from '../src/features/adminSupport/services/adminSupportService.ts';
import { staffAxios } from '../src/features/staffAuth/services/staffAxios.ts';
import { supportService } from '../src/features/support/services/supportService.ts';
import {
  getSupportError,
  toSupportPayload,
  validateSupportForm,
} from '../src/features/support/utils/supportForm.ts';

function ok(data) {
  return { data: { success: true, data, error: null } };
}

const VALUES = {
  name: ' An ',
  email: ' an@example.com ',
  orderCode: ' #ORD-1 ',
  subject: ' Hỏi size ',
  message: ' Cao 1m7 ',
};

test('guests must give contact details, customers only subject and message', () => {
  const empty = {
    name: '',
    email: 'x',
    orderCode: '',
    subject: ' ',
    message: '',
  };
  assert.deepEqual(Object.keys(validateSupportForm(empty, true)), [
    'name',
    'email',
    'subject',
    'message',
  ]);
  assert.deepEqual(Object.keys(validateSupportForm(empty, false)), [
    'subject',
    'message',
  ]);
  assert.deepEqual(validateSupportForm(VALUES, true), {});
});

test('toSupportPayload trims values and omits contact details for customers', () => {
  assert.deepEqual(toSupportPayload(VALUES, true), {
    name: 'An',
    email: 'an@example.com',
    orderCode: 'ORD-1',
    subject: 'Hỏi size',
    message: 'Cao 1m7',
  });
  const customer = toSupportPayload({ ...VALUES, orderCode: ' ' }, false);
  assert.equal(customer.name, undefined);
  assert.equal(customer.email, undefined);
  assert.equal(customer.orderCode, undefined);
});

test('customer messages go to the ticket through the customer client', async (t) => {
  const post = t.mock.method(axiosInstance, 'post', async () => ok({}));
  await supportService.sendMessage({ ticketId: 't1', message: 'M' });
  assert.deepEqual(post.mock.calls[0].arguments, [
    '/v1/support/tickets/t1/messages',
    { message: 'M' },
  ]);
});

test('getTickets sends only filled filters through the staff client', async (t) => {
  const get = t.mock.method(staffAxios, 'get', async () => ok({ items: [] }));
  await adminSupportService.getTickets({
    q: ' HT ',
    status: '',
    scope: 'MINE',
    page: 0,
    size: 20,
  });
  const [url, config] = get.mock.calls[0].arguments;
  assert.equal(url, '/v1/admin/support/tickets');
  assert.deepEqual(config.params, {
    q: 'HT',
    status: undefined,
    scope: 'MINE',
    page: 0,
    size: 20,
  });
});

test('process maps each staff action to its endpoint', async (t) => {
  const post = t.mock.method(staffAxios, 'post', async () => ok({}));
  const put = t.mock.method(staffAxios, 'put', async () => ok({}));
  const reply = { message: 'Xong', status: 'RESOLVED' };

  await adminSupportService.process({
    ticketId: 't1',
    action: 'reply',
    body: reply,
  });
  await adminSupportService.process({
    ticketId: 't1',
    action: 'assign',
    body: { staffId: 's1' },
  });
  await adminSupportService.process({
    ticketId: 't1',
    action: 'status',
    body: { status: 'CLOSED' },
  });

  const base = '/v1/admin/support/tickets/t1';
  assert.deepEqual(post.mock.calls[0].arguments, [`${base}/messages`, reply]);
  assert.deepEqual(
    put.mock.calls.map((call) => call.arguments),
    [
      [`${base}/assignee`, { staffId: 's1' }],
      [`${base}/status`, { status: 'CLOSED' }],
    ],
  );
});

test('getSupportError translates generic codes and keeps server messages', () => {
  assert.match(getSupportError({ code: 'UNAUTHORIZED' }), /đăng nhập lại/);
  assert.equal(getSupportError(new Error('Lỗi khác')), 'Lỗi khác');
});
