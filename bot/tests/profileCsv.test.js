const { test } = require('node:test');
const assert = require('node:assert/strict');
const { parseCsv, readProfileCsv } = require('../src/utils/profileCsv');
const header = 'email,participantName,userName,profilePhotoUrl,topFunniestMeetupId,topWeirdMeetupId,topFancyMeetupId,christmasWish\n';
test('CSV handles Excel BOM, CRLF, quoted commas, escaped quotes and multiline wishes', () => {
  assert.deepEqual(parseCsv('\uFEFFa,b\r\n"one,two","say ""hi""\nagain"\r\n'), [['a', 'b'], ['one,two', 'say "hi"\nagain']]);
});
test('profile import normalizes emails and aliases, preserving omitted optional fields', () => {
  const [profile] = readProfileCsv(header + 'Friend@Example.com,cosine|陳紅旗|cosine,陳紅旗,,,,,聖誕快樂');
  assert.equal(profile.id, 'cosine');
  assert.equal(profile.data.email, 'friend@example.com');
  assert.deepEqual(profile.data.participantName, ['cosine', '陳紅旗']);
  assert.equal(profile.data.christmasWish, '聖誕快樂');
  assert.equal(Object.hasOwn(profile.data, 'profilePhotoUrl'), false);
});
test('invalid CSV is rejected before database writes', () => {
  for (const input of [header, header + 'a,b', header + 'bad,name,,,,,,', header + 'a@b.cc,,,,,,,', header + 'a@b.cc,name,,javascript:alert(1),,,,', header + 'a@b.cc,name,,,,,,\na@b.cc,name,,,,,,', header + 'a@b.cc,"unfinished']) assert.throws(() => readProfileCsv(input));
});

test('profiles can be prepared before email is available', () => {
  const [profile] = readProfileCsv(header + ',朋友,朋友,,,,,下次再約！');
  assert.equal(profile.id, '朋友');
  assert.equal(profile.data.email, undefined);
});
test('non-UTF8 fails before import unless encoding is explicitly selected', () => {
  const { decodeProfileCsv } = require('../src/utils/profileCsv');
  const bytes = Buffer.from([0xa4, 0xa4, 0xa4, 0xe5]);
  assert.throws(() => decodeProfileCsv(bytes), /encoding=big5/);
  assert.equal(decodeProfileCsv(bytes, 'big5').text, '中文');
  assert.equal(decodeProfileCsv(Buffer.from('\ufeffemail')).text, 'email');
  assert.equal(decodeProfileCsv(Buffer.from('\ufeff中文', 'utf16le')).text, '中文');
});
