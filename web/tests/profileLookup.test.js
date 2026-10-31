import { test } from 'node:test';
import assert from 'node:assert/strict';
import { resolveProfileLookups } from '../src/data/profileLookup.js';
const profile = (id) => ({ id, exists: () => true, data: () => ({ participantName: ['理解'] }) });
const ok = (value) => ({ status: 'fulfilled', value });
const denied = { status: 'rejected', reason: { code: 'permission-denied' } };
test('named email lookup survives a denied legacy read or alternative email query', () => {
  assert.equal(resolveProfileLookups([ok({ docs: [profile('理解')] }), denied, denied]).profileId, '理解');
});
test('legacy profiles remain readable and named profiles take precedence during migration', () => {
  assert.equal(resolveProfileLookups([denied, denied, ok(profile('old@example.com'))]).profileId, 'old@example.com');
  assert.equal(resolveProfileLookups([ok({ docs: [profile('理解')] }), ok(profile('old@example.com'))]).profileId, '理解');
});
test('permission failures and missing or ambiguous profiles are explicit, not empty recaps', () => {
  assert.throws(() => resolveProfileLookups([denied]), /Firestore 規則/);
  assert.throws(() => resolveProfileLookups([ok({ docs: [] })]), /尚未綁定/);
  assert.throws(() => resolveProfileLookups([ok({ docs: [profile('甲'), profile('乙')] })]), /多個/);
});
