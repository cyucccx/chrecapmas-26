import test from 'node:test';
import assert from 'node:assert/strict';
import { getAnnualLayout } from '../src/renderers/annual.js';
import { drawActivityStat } from '../src/renderers/activity.js';

const context = { measureText(value) { return { width: String(value).length * Number(this.font?.match(/([\d.]+)px/)?.[1] || 14) * .65 }; } };
const slide = { friend: 'cyucccx', self: '周瑜線', year: 2026, count: 163, daysInYear: 365, activity: '住宿舍', activityCount: 152,
    companion: '10000', companionCount: 127, christmasWish: '謝謝你，讓今年多了好多值得珍藏的回憶。',
    highlights: ['Most Fun', 'Most Weird', 'Most Fancy'].map((title) => ({ title, date: '2026-09-08' })) };
test('annual overview fits content and thumbnail dates inside every viewport and safe area', () => {
    for (const [width, height] of [[320, 480], [320, 568], [390, 600], [390, 664], [440, 760], [390, 844], [844, 390]]) {
        const safeArea = { safeTop: 20, safeBottom: 34 };
        const plan = getAnnualLayout(context, width, height, slide, safeArea);
        assert.equal(plan.height, height);
        assert.ok(plan.fit > 0 && plan.fit <= 1);
        const visibleBottom = plan.headerTop + (plan.contentBottom - plan.headerTop) * plan.fit;
        assert.ok(visibleBottom <= height - 58, `${width}×${height}: dates stay visible`);
        assert.ok(plan.photoHeight > 0);
        for (const presentation of [undefined, 'avatar']) {
            assert.equal(drawActivityStat.getContentHeight(context, width, height, { presentation }, safeArea), height);
        }
    }
});

test('missing highlights render framed invitations with aligned titles and dates', async () => {
    const { drawPhotoCollageSlide } = await import('../src/renderers/annual.js');
    const labels = [];
    const frames = [];
    const canvas = new Proxy({
        measureText: context.measureText,
        fillText(text, x, y) { labels.push({ text, x, y }); },
        strokeRect(x, y, width, height) { frames.push({ x, y, width, height }); },
    }, { get: (target, key) => key in target ? target[key] : () => {} });
    await drawPhotoCollageSlide(canvas, 390, 760, { ...slide,
        highlights: ['Most Fun', 'Most Weird', 'Most Fancy'].map((title) => ({ title, photo: null, placeholder: true, caption: '呃呃呃為啥沒照片' })),
    });
    const cards = frames.filter((frame) => frame.width < 150);
    assert.equal(cards.length, 3);
    assert.ok(cards.every((frame) => frame.y === cards[0].y && frame.height === cards[0].height));
    assert.equal(labels.filter(({ text }) => text === '留給下一次').length, 3);
    const titles = labels.filter(({ text }) => text.startsWith('Most '));
    assert.equal(new Set(titles.map(({ y }) => y)).size, 1);
    assert.equal(labels.filter(({ text }) => text === '待續').length, 3);
    assert.ok(!labels.some(({ text }) => text.includes('下次見面再約啊')));
});
