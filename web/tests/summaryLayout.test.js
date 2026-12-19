import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getSummaryLayout, drawSummary } from '../src/renderers/christmas.js';
const context = { measureText(value) { return { width: Array.from(value).length * Number(this.font?.match(/([\d.]+)px/)?.[1] || 14) * .75 }; } };
test('long Christmas wishes wrap completely and fit above the safe bottom without squeezing lines', () => {
    const description = '謝謝你，成為今年美好的回憶。明年也要一起吃飯、旅行，留下更多值得收藏的回憶！'.repeat(4) + '\n大家啊聖誕快樂哦！';
    for (const [width, height] of [[320, 480], [390, 664], [440, 850], [844, 390]]) {
        const plan = getSummaryLayout(context, width, height, { description }, { safeTop: 20, safeBottom: 34 });
        assert.equal(plan.lines.join(''), description.replaceAll('\n', ''));
        assert.ok(plan.top >= 60);
        assert.ok(plan.top + plan.contentHeight * plan.fit <= height - 62 + .001);
        assert.ok(plan.copyTop >= plan.titleTop + plan.titleSize * 2.24);
        const calls = [];
        const canvas = new Proxy({ ...context, fillText(...args) { calls.push(args); } }, { get: (target, key) => key in target ? target[key] : () => {} });
        drawSummary(canvas, width, height, { year: 2026, description });
        assert.ok(calls.every((args) => args.length === 3), 'no fillText maxWidth that compresses glyphs');
        assert.ok(calls.some(([value]) => value === 'Christmas'));
    }
});

test('custom font text sits below the wish and participates in the viewport fit', () => {
    const slide = { year: 2026, description: '聖誕快樂！', customFontText: 'ABC\nDEF' };
    const plan = getSummaryLayout(context, 320, 480, slide);
    assert.deepEqual(plan.customLines, ['ABC', 'DEF']);
    assert.ok(plan.customTop > plan.copyTop + plan.lines.length * plan.lineHeight);
    const calls = [];
    const canvas = new Proxy({ ...context, fillText(text) { calls.push({ text, font: this.font }); } }, { get: (target, key) => key in target ? target[key] : () => {} });
    drawSummary(canvas, 320, 480, slide);
    assert.ok(calls.find(({ text, font }) => text === 'ABC' && font.includes('ChristmasIllustrations')));
    assert.ok(calls.find(({ text, font }) => text === '聖誕快樂！' && !font.includes('ChristmasIllustrations')));
    assert.deepEqual(getSummaryLayout(context, 320, 480, { ...slide, customFontText: '' }).customLines, []);
});
