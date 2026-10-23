import test from 'node:test';
import assert from 'node:assert/strict';
import { wrapCanvasText } from '../src/renderers/text.js';
import { drawPhotoCollageSlide } from '../src/renderers/annual.js';

function context() {
    return new Proxy({ measureText(value) { return { width: Array.from(value).length * Number(this.font?.match(/([\d.]+)px/)?.[1] || 14) * .7 }; } }, {
        get: (target, key) => key in target ? target[key] : () => {},
    });
}

test('wraps complete Chinese, English, emoji and explicit newlines without adding ellipses', () => {
    for (const width of [76, 108, 180]) {
        const ctx = context();
        const source = '一起吃晚餐🎄，明年也要一起！\nOur most frequent companion and most expensive meal';
        const lines = wrapCanvasText(ctx, source, width, 16);
        assert.equal(lines.join('').replace(/\s/g, ''), source.replace(/\s/g, ''));
        assert.ok(lines.every((line) => ctx.measureText(line).width <= width));
        assert.ok(lines.every((line) => !line.includes('…')));
    }
});

test('annual recap keeps long descriptions in photo details without expanding the overview', () => {
    const ctx = context();
    const slide = { friend: 'admin', self: 'friend', count: 164, daysInYear: 365, year: 2026,
        highlights: Array.from({ length: 3 }, () => ({ title: 'Most Expensive Meal', description: '這是一段完整的活動描述，不能被截斷。'.repeat(12) })) };
    for (const width of [320, 390, 768]) {
        const short = drawPhotoCollageSlide.getContentHeight(ctx, width, 844, { ...slide, highlights: slide.highlights.map((item) => ({ ...item, description: '' })) });
        const long = drawPhotoCollageSlide.getContentHeight(ctx, width, 844, slide);
        assert.equal(long, short);
        assert.ok(long >= 844);
    }
});

