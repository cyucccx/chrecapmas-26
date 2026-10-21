import test from 'node:test';
import assert from 'node:assert/strict';
import { withTimeout } from '../src/utils/withTimeout.js';

test('successful data read preserves its result', async () => {
    assert.deepEqual(await withTimeout(Promise.resolve({ count: 164 }), 100), { count: 164 });
});
test('a stalled read times out and a subsequent retry can succeed', async () => {
    await assert.rejects(withTimeout(new Promise(() => {}), 5, '讀取相聚紀錄逾時'), { code: 'recap/timeout', message: '讀取相聚紀錄逾時' });
    assert.equal(await withTimeout(Promise.resolve('retry succeeded'), 100), 'retry succeeded');
});
test('permission errors remain permission errors', async () => {
    const error = Object.assign(new Error('denied'), { code: 'permission-denied' });
    await assert.rejects(withTimeout(Promise.reject(error), 100), { code: 'permission-denied' });
});
