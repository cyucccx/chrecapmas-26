import { getPhotoSources } from './photoSources.js';

function loadImage(url) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    const timer = setTimeout(() => { image.src = ''; reject(new Error('照片載入逾時')); }, 10000);
    image.crossOrigin = 'anonymous';
    image.onload = () => { clearTimeout(timer); resolve(image); };
    image.onerror = () => { clearTimeout(timer); reject(new Error('照片無法讀取')); };
    image.src = url;
  });
}

const loaded = new Map();
export function loadPhotoImage(photo) {
  const sources = getPhotoSources(photo);
  const key = JSON.stringify([sources, photo?.bucket, photo?.storagePath]);
  if (loaded.has(key)) return loaded.get(key);
  const pending = (async () => {
    for (const source of sources) {
      try { return await loadImage(source); } catch { /* Try another authorized source. */ }
    }
    // Resolve a current token-bearing URL through Firebase instead of guessing a public URL.
    if (photo?.storagePath || sources.some((source) => /firebasestorage|storage\.googleapis/.test(source))) {
      try {
        const [{ getStorage, ref, getDownloadURL }, { db }] = await Promise.all([
          import('firebase/storage'), import('../firebase.js'),
        ]);
        if (db) {
          const storage = getStorage(db.app, photo.bucket ? `gs://${photo.bucket}` : undefined);
          const target = photo.storagePath || sources[0];
          return await loadImage(await getDownloadURL(ref(storage, target)));
        }
      } catch { /* Report failure without exporting an empty photo wall. */ }
    }
    throw new Error('照片載入失敗，請確認照片仍存在且目前帳號有讀取權限，再按重試。');
  })();
  loaded.set(key, pending);
  pending.catch(() => loaded.delete(key));
  return pending;
}
