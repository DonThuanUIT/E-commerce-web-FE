import assert from 'node:assert/strict';
import test from 'node:test';
import { onlineManager, QueryObserver } from '@tanstack/react-query';
import { queryClient } from '../src/config/queryClient.ts';

// Offline requests fail like the browser's do; `settled` waits for the current fetch.
function openPage(t, queryKey) {
  const page = { requests: 0 };
  const observer = new QueryObserver(queryClient, {
    queryKey,
    queryFn: async () => {
      page.requests += 1;
      if (!onlineManager.isOnline()) throw new Error('offline');
      return ['polo'];
    },
    staleTime: 0,
    retry: false,
  });
  t.after(observer.subscribe(() => {}));
  page.settled = async () => {
    await new Promise((resolve) => setTimeout(resolve, 20));
    return observer.getCurrentResult();
  };
  return page;
}

test.beforeEach((t) => {
  onlineManager.setOnline(true);
  queryClient.mount();
  t.after(() => {
    queryClient.unmount();
    queryClient.clear();
    onlineManager.setOnline(true);
  });
});

test('a page opened offline reports an error, then loads once back online', async (t) => {
  onlineManager.setOnline(false);
  const page = openPage(t, ['catalog']);
  assert.equal((await page.settled()).status, 'error');

  onlineManager.setOnline(true);
  const result = await page.settled();
  assert.equal(result.status, 'success');
  assert.deepEqual(result.data, ['polo']);
});

test('a page loaded earlier keeps its data offline and refreshes once back online', async (t) => {
  queryClient.setQueryData(['wishlist'], ['cached'], { updatedAt: 1 });
  onlineManager.setOnline(false);
  const page = openPage(t, ['wishlist']);
  const offline = await page.settled();
  assert.equal(offline.isError, false);
  assert.deepEqual(offline.data, ['cached']);

  onlineManager.setOnline(true);
  assert.deepEqual((await page.settled()).data, ['polo']);
  assert.equal(page.requests, 1);
});
