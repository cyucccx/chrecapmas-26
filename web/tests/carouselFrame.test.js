import test from 'node:test';
import assert from 'node:assert/strict';
import { PHOTO_INTERVAL_MS } from '../src/utils/recapTiming.js';
import { getCarouselFrame } from '../src/utils/carouselFrame.js';
import { drawActivityStat } from '../src/renderers/activity.js';

test('carousel holds each photo, crossfades at the configured interval, and loops', () => {
    assert.deepEqual(getCarouselFrame(PHOTO_INTERVAL_MS - 1, 3), { previous: 0, current: 0, progress: 1 });
    assert.deepEqual(getCarouselFrame(PHOTO_INTERVAL_MS, 3), { previous: 0, current: 1, progress: 0 });
    assert.equal(getCarouselFrame(PHOTO_INTERVAL_MS + 250, 3).progress, .5);
    assert.equal(getCarouselFrame(PHOTO_INTERVAL_MS + 500, 3).progress, 1);
    assert.deepEqual(getCarouselFrame(PHOTO_INTERVAL_MS * 3, 3), { previous: 2, current: 0, progress: 0 });
    assert.deepEqual(getCarouselFrame(PHOTO_INTERVAL_MS * 3, 1), { previous: 0, current: 0, progress: 1 });
});

test('stat page draws one large uncropped photo and its matching date after a transition', async () => {
    const OriginalImage = globalThis.Image;
    globalThis.Image = class {
        width = 600; height = 800;
        set src(value) { this.source = value; queueMicrotask(() => this.onload?.()); }
    };
    try {
        const calls = [];
        const labels = [];
        const context = new Proxy({ drawImage: (...args) => calls.push(args), fillText: (value) => labels.push(value) }, {
            get: (target, key) => key in target ? target[key] : () => {},
        });
        const data = { title: 'Activity', label: 'Dinner', year: 2026, count: 10, share: 50,
            photos: [{ url: 'https://example.com/carousel-first.jpg', date: '2026-01-01' }, { url: 'https://example.com/carousel-second.jpg', date: '2026-01-02' }] };
        await drawActivityStat(context, 390, 844, data, { carouselFrame: getCarouselFrame(PHOTO_INTERVAL_MS + 500, 2) });
        assert.equal(calls.length, 1);
        assert.ok(calls[0][3] > 300);
        assert.equal(calls[0][3] / calls[0][4], .75);
        assert.ok(labels.includes('2026-01-02'));
        assert.ok(!labels.includes('2026-01-01'));
        assert.equal(drawActivityStat.getContentHeight(context, 390, 844, data), 844);
    } finally { globalThis.Image = OriginalImage; }
});
