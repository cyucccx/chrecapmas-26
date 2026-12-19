import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getMemoryPhotoIndex, getMemoryProgressWindow } from '../src/utils/memoryTiming.js';

test('photos loop throughout the story and the last frame remains stable', () => {
  assert.deepEqual([0, 2999, 3000, 6000, 9000].map((time) => getMemoryPhotoIndex(time, 3, 10000)), [0, 0, 1, 2, 0]);
  assert.equal(getMemoryPhotoIndex(10000, 3, 10000), getMemoryPhotoIndex(9999, 3, 10000));
  assert.equal(getMemoryPhotoIndex(0, 0, 10000), 0);
});

test('progress segments cover all events and stay legible for long years', () => {
  assert.deepEqual(getMemoryProgressWindow(2, 3), [0, 1, 2]);
  assert.deepEqual(getMemoryProgressWindow(24, 26), [24, 25]);
  assert.equal(getMemoryProgressWindow(50, 200).length, 24);
});
