const { test } = require('node:test');
const assert = require('node:assert/strict');
const { planProfileImport } = require('../src/utils/profileImport');
const event = { id: 'dinner', date: '2026-01-01', participants: ['old-name'], type: '晚餐' };
const imported = [{ id: 'friend', data: { participantName: ['friend', 'old-name'], userName: 'New name' } }];
test('import migration preserves private fields and email access without mutating inputs', () => {
  const existing = [{ id: 'old@example.com', data: { participantName: ['old-name'], christmasWish: 'Keep this', profilePhotoUrl: 'https://example.com/a.jpg' } }];
  const before = JSON.stringify({ existing, imported });
  const plan = planProfileImport(existing, [event], imported, 2026);
  assert.equal(plan.profiles.has('old@example.com'), false);
  assert.ok(plan.legacyIds.has('old@example.com'));
  assert.equal(plan.profiles.get('friend').christmasWish, 'Keep this');
  assert.deepEqual(plan.visibility.get('dinner'), ['old@example.com']);
  assert.deepEqual(plan.avatars.get('old-name'), { userName: 'New name', profilePhotoUrl: 'https://example.com/a.jpg' });
  assert.equal(plan.rankings[0].result.count, 1);
  assert.equal(JSON.stringify({ existing, imported }), before);
  const repeated = planProfileImport([...plan.profiles].map(([id, data]) => ({ id, data })), [event], imported, 2026);
  assert.deepEqual(repeated.visibility, plan.visibility);
  assert.equal(repeated.legacyIds.size, 0);
});
test('invalid selections and identity collisions fail before a write plan is returned', () => {
  assert.throws(() => planProfileImport([], [event], [{ id: 'friend', data: { participantName: ['old-name'], topFancyMeetupId: 'missing' } }], 2026), /topFancyMeetupId/);
  assert.throws(() => planProfileImport([{ id: 'other', data: { participantName: ['old-name'] } }], [event], imported, 2026), /名稱/);
  assert.throws(() => planProfileImport([], [event], imported, 2025), /2025/);
});
