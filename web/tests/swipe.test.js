import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getVerticalSwipe } from '../src/utils/swipe.js';

test('recognizes either vertical direction without mistaking taps or horizontal movement for a swipe', () => {
    const start = { x: 150, y: 300 };
    assert.equal(getVerticalSwipe(start, { x: 160, y: 245 }), 'up');
    assert.equal(getVerticalSwipe(start, { x: 140, y: 355 }), 'down');
    assert.equal(getVerticalSwipe(start, { x: 152, y: 320 }), null);
    assert.equal(getVerticalSwipe(start, { x: 250, y: 350 }), null);
    assert.equal(getVerticalSwipe(null, { x: 150, y: 400 }), null);
});
