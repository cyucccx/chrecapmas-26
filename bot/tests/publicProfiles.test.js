const { test } = require('node:test');
const assert = require('node:assert/strict');
const { publicProfiles } = require('../src/utils/publicProfiles');
test('companion projection includes aliases but never private profile fields', () => {
 const result = publicProfiles([{ id: '啊哼', data: { participantName: ['啊哼', 'ㄚ哼'], userName: '朋友', profilePhotoUrl: 'https://example.com/a.jpg', email: 'private@example.com', christmasWish: 'private' } }]);
 assert.deepEqual(result.get('ㄚ哼'), { userName: '朋友', profilePhotoUrl: 'https://example.com/a.jpg' });
 assert.equal(result.size, 2);
});
