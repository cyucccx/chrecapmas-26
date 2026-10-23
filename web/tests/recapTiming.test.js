import test from 'node:test';
import assert from 'node:assert/strict';
import { advanceStoryClock, STORY_DURATION_MS, PHOTO_INTERVAL_MS } from '../src/utils/recapTiming.js';

test('story progress retains its position while paused and completes once playback reaches the duration', () => {
    let elapsed = 0;
    for (let index = 0; index < 30; index++) elapsed = advanceStoryClock(elapsed, 100, STORY_DURATION_MS).elapsed;
    const before = advanceStoryClock(elapsed, 0, STORY_DURATION_MS);
    assert.equal(before.progress, 3000 / STORY_DURATION_MS);
    for (let index = 0; index < 100; index++) elapsed = advanceStoryClock(elapsed, 100, STORY_DURATION_MS, true).elapsed;
    assert.equal(elapsed, 3000);
    for (let index = 0; index < Math.ceil((STORY_DURATION_MS - 3000) / 100); index++) elapsed = advanceStoryClock(elapsed, 100, STORY_DURATION_MS).elapsed;
    assert.deepEqual(advanceStoryClock(elapsed, 100, STORY_DURATION_MS), { elapsed: STORY_DURATION_MS, progress: 1, complete: true });
    assert.ok(PHOTO_INTERVAL_MS > 0);
});

test('a suspended browser frame does not skip an entire story page', () => {
    const frame = advanceStoryClock(1000, 60000, STORY_DURATION_MS);
    assert.equal(frame.elapsed, 1100);
    assert.equal(frame.complete, false);
});
