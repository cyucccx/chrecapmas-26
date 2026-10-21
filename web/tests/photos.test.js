import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizePhoto, getPhotoSources } from '../src/utils/photoSources.js';
import { loadPhotoImage } from '../src/utils/loadPhoto.js';

test('normalizes legacy URL strings and aliases without losing download tokens', () => {
  const url = 'https://firebasestorage.googleapis.com/v0/b/example/o/a%2Fb.jpg?alt=media&token=keep-me';
  const photo = normalizePhoto(url, { id: 'legacy', type: '晚餐' });
  assert.equal(photo.bucket, 'example');
  assert.equal(photo.id, 'legacy');
  assert.equal(getPhotoSources(photo)[0], url);
  assert.equal(getPhotoSources(normalizePhoto({ photoUrl: url }))[0], url);
});

test('preserves fallback URLs, rejects absent photos, deduplicates sources', () => {
  assert.equal(normalizePhoto(null), null);
  assert.equal(normalizePhoto({}), null);
  const photo = normalizePhoto({ url: 'https://example.com/a.jpg', fallbackUrls: ['https://example.com/b.jpg', 'https://example.com/a.jpg'] });
  assert.equal(getPhotoSources(photo).length, 2);
});

test('encodes storage paths and preserves signed URLs', () => {
  assert.equal(getPhotoSources({ bucket: 'example', storagePath: '照片/a b.jpg' })[0], 'https://firebasestorage.googleapis.com/v0/b/example/o/%E7%85%A7%E7%89%87%2Fa%20b.jpg?alt=media');
  const signed = 'https://storage.googleapis.com/example/a.jpg?X-Goog-Signature=signature';
  assert.deepEqual(getPhotoSources({ url: signed }), [signed]);
});

test('screen/export loader uses anonymous CORS, tries fallbacks, caches success, retries failure', async () => {
  const original = globalThis.Image;
  const attempts = [];
  let retryWorks = false;
  globalThis.Image = class {
    set src(value) {
      this.currentSrc = value;
      attempts.push({ value, cors: this.crossOrigin });
      queueMicrotask(() => {
        if (value.includes('good') || (retryWorks && value.includes('retry'))) this.onload();
        else this.onerror();
      });
    }
    get src() { return this.currentSrc; }
  };
  try {
    const photo = { url: 'https://example.com/bad', fallbackUrls: ['https://example.com/good'] };
    assert.equal((await loadPhotoImage(photo)).src, 'https://example.com/good');
    assert.equal(attempts.length, 2);
    assert.ok(attempts.every((attempt) => attempt.cors === 'anonymous'));
    await loadPhotoImage(photo);
    assert.equal(attempts.length, 2);
    const retry = { url: 'https://example.com/retry' };
    await assert.rejects(loadPhotoImage(retry), /照片載入失敗/);
    retryWorks = true;
    assert.equal((await loadPhotoImage(retry)).src, retry.url);
  } finally { globalThis.Image = original; }
});
