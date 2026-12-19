import assert from 'node:assert/strict';
import test from 'node:test';
import { axiosInstance } from '../src/config/axios.ts';
import { ApiRequestError } from '../src/shared/api/apiRequestError.ts';
import {
  ASSISTANT_REQUEST_TIMEOUT_MS,
  assistantService,
} from '../src/features/assistant/services/assistantService.ts';
import {
  ASSISTANT_STORAGE_KEY,
  createEntry,
  getAssistantErrorMessage,
  loadConversation,
  saveConversation,
  toRequestMessages,
} from '../src/features/assistant/utils/assistantConversation.ts';

function apiError(status, code = 'X', message = 'Server message') {
  return new ApiRequestError({
    status,
    code,
    message,
    timestamp: '2026-12-19T00:00:00Z',
    fieldErrors: [],
  });
}

test('chat posts the conversation with a long timeout and unwraps the reply', async (t) => {
  const product = { id: 'p1', name: 'Áo Polo', slug: 'ao-polo' };
  const post = t.mock.method(axiosInstance, 'post', async () => ({
    data: {
      success: true,
      data: { reply: 'Chào bạn', products: [product] },
      error: null,
    },
  }));
  const messages = [{ role: 'user', content: 'Xin chào' }];

  const reply = await assistantService.chat({ messages });

  assert.deepEqual(reply, { reply: 'Chào bạn', products: [product] });
  assert.deepEqual(post.mock.calls[0].arguments, [
    '/v1/assistant/chat',
    { messages },
    { timeout: ASSISTANT_REQUEST_TIMEOUT_MS },
  ]);
});

test('chat treats a missing products list as empty and rejects an unsuccessful body', async (t) => {
  const post = t.mock.method(axiosInstance, 'post', async () => ({
    data: { success: true, data: { reply: 'OK' }, error: null },
  }));
  assert.deepEqual(await assistantService.chat({ messages: [] }), {
    reply: 'OK',
    products: [],
  });
  post.mock.mockImplementation(async () => ({ data: null }));
  await assert.rejects(() => assistantService.chat({ messages: [] }), Error);
});

test('toRequestMessages keeps the last 20 messages, starting at a user message, without UI fields', () => {
  const entries = Array.from({ length: 25 }, (_, i) =>
    createEntry(i % 2 === 0 ? 'user' : 'assistant', `m${i}`, [{ id: 'p' }]),
  );

  const messages = toRequestMessages(entries);

  // Messages 5..24 are the last 20; m5 is from the assistant, so the request starts at m6.
  assert.equal(messages.length, 19);
  assert.deepEqual(messages[0], { role: 'user', content: 'm6' });
  assert.deepEqual(Object.keys(messages[0]), ['role', 'content']);
  assert.deepEqual(toRequestMessages([createEntry('assistant', 'hi')]), []);
});

test('getAssistantErrorMessage explains rate limits, outages, validation and network errors', () => {
  assert.match(getAssistantErrorMessage(apiError(429)), /đợi vài phút/);
  assert.match(getAssistantErrorMessage(apiError(503)), /không khả dụng/);
  assert.match(getAssistantErrorMessage(apiError(502)), /không khả dụng/);
  assert.equal(
    getAssistantErrorMessage(apiError(400, 'VALIDATION_ERROR', 'Quá dài')),
    'Quá dài',
  );
  assert.match(getAssistantErrorMessage(apiError(0)), /kết nối/);
  assert.match(getAssistantErrorMessage(new Error('x')), /thử lại/);
});

test('conversation is saved per tab session and malformed storage is ignored', (t) => {
  const store = new Map();
  const sessionStorage = {
    getItem: (key) => store.get(key) ?? null,
    setItem: (key, value) => store.set(key, value),
    removeItem: (key) => store.delete(key),
  };
  globalThis.window = { sessionStorage };
  t.after(() => delete globalThis.window);

  const entries = [
    createEntry('user', 'Size nào?'),
    createEntry('assistant', 'Size M', []),
  ];
  saveConversation(entries);
  assert.deepEqual(loadConversation(), entries);

  store.set(ASSISTANT_STORAGE_KEY, JSON.stringify([{ id: 1 }, entries[0]]));
  assert.deepEqual(loadConversation(), [entries[0]]);
  store.set(ASSISTANT_STORAGE_KEY, '{not json');
  assert.deepEqual(loadConversation(), []);

  saveConversation([]);
  assert.equal(store.has(ASSISTANT_STORAGE_KEY), false);
});
