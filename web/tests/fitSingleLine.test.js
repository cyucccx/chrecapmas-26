import test from 'node:test';
import assert from 'node:assert/strict';
import { fitSingleLine } from '../src/utils/fitSingleLine.js';
function context() {
    return { font: '', measureText(value) { return { width: Array.from(value).length * Number(this.font.match(/([\d.]+)px/)[1]) }; } };
}
test('titles fit narrow mobile columns with a bounded font size', () => {
    const ctx = context();
    for (const width of [76, 95, 125]) {
        const fitted = fitSingleLine(ctx, '最好玩的一次相聚', width, { fontSize: 14, minFontSize: 9.5 });
        assert.ok(fitted.fontSize >= 9.5);
        assert.ok(ctx.measureText(fitted.text).width <= width);
        assert.equal(fitted.text.includes('\n'), false);
    }
});
test('multiline descriptions become one line with ellipsis without shrinking', () => {
    const ctx = context();
    const fitted = fitSingleLine(ctx, '一起吃了晚餐\n還去散步，留下了很多回憶', 80, { fontSize: 11 });
    assert.equal(fitted.fontSize, 11);
    assert.ok(fitted.text.endsWith('…'));
    assert.equal(fitted.text.includes('\n'), false);
    assert.ok(ctx.measureText(fitted.text).width <= 80);
});
test('dates and short descriptions remain intact', () => {
    const ctx = context();
    assert.equal(fitSingleLine(ctx, '2026-07-25', 110, { fontSize: 10 }).text, '2026-07-25');
    assert.equal(fitSingleLine(ctx, null, 110).text, '');
});
