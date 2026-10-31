const { test } = require('node:test');
const assert = require('node:assert/strict');
const { profileEmails } = require('../src/utils/profileIdentity');
test('named profiles without email grant no account access; legacy and linked emails remain valid', () => {
  assert.deepEqual(profileEmails('朋友', {}), []);
  assert.deepEqual(profileEmails('Old@Example.com', { email: 'new@example.com', emails: ['OLD@example.com'] }), ['new@example.com', 'old@example.com']);
});
