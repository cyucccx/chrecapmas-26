import test from 'node:test';
import assert from 'node:assert/strict';
import { getAnnualLayout } from '../src/renderers/annual.js';
import { drawActivityStat } from '../src/renderers/activity.js';

const context = { measureText(value) { return { width: String(value).length * Number(this.font?.match(/([\d.]+)px/)?.[1] || 14) * .65 }; } };
const slide = { friend: 'cyucccx', self: '周瑜線', year: 2026, count: 163, daysInYear: 365, activity: '住宿舍', activityCount: 152,
    companion: '10000', companionCount: 127, christmasWish: '謝謝你，讓今年多了好多值得珍藏的回憶。',
    highlights: ['Most Fun', 'Most Unusual', 'Most Fancy'].map((title) => ({ title, date: '2026-09-08' })) };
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
