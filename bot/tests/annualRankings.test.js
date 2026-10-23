const test = require('node:test');
const assert = require('node:assert/strict');
const rankings = require('../src/utils/annualRankings');
const records = [
    { date: '2026-01-01', participants: ['Alice', 'Alice Alias', 'Bob', 'Unregistered'], type: '晚餐' },
    { date: '2026-01-01', participants: ['Alice'], type: '晚餐' },
    { date: '2026-01-02', participants: ['Bob'], type: '晚餐' },
];
const profiles = [{ id: 'alice', data: { participantName: ['Alice', 'Alice Alias'] } }, { id: 'bob', data: { participantName: 'Bob' } }];
test('rankings use unique days, all participants, merged aliases and tied competition ranks', () => {
    const results = rankings.buildAnnualRankings(records, profiles, 2026);
    const alice = results.find((item) => item.id === 'alice').result;
    const bob = results.find((item) => item.id === 'bob').result;
    assert.equal(alice.count, 1);
    assert.deepEqual(alice.meetups, { total: 3, position: 2, topPercent: 67 });
    assert.deepEqual(bob.meetups, { total: 3, position: 1, topPercent: 34 });
    assert.equal(alice.basis, 'distinct-days');
    assert.equal(alice.population, 'all-participants');
});
