import test from 'node:test';
import assert from 'node:assert/strict';
import { getMosaicRows } from '../src/utils/mosaicLayout.js';

test('mosaic fits all photos into balanced rows without empty trailing cells', () => {
    for (const count of [1, 2, 7, 24, 40, 164, 353]) {
        for (const [width, height] of [[320, 390], [390, 670], [844, 210]]) {
            const rows = getMosaicRows(count, width, height);
            assert.equal(rows.reduce((total, row) => total + row.length, 0), count);
            assert.ok(rows.every((row) => row.length > 0));
            assert.ok(Math.max(...rows.map((row) => row.length)) - Math.min(...rows.map((row) => row.length)) <= 1);
            assert.equal(rows.at(-1).start + rows.at(-1).length, count);
        }
    }
    assert.deepEqual(getMosaicRows(0, 390, 670), []);
});
