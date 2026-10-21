export function getBucketFromDownloadUrl(url) {
  const source = String(url || '');
  const match = source.match(/\/b\/([^/]+)\/o\//) || source.match(/^gs:\/\/([^/]+)/) || source.match(/^https:\/\/storage\.googleapis\.com\/([^/]+)/);
  return match ? decodeURIComponent(match[1]) : '';
}

export function normalizePhoto(photo, fallback = {}) {
  const value = typeof photo === 'string' ? { url: photo } : photo;
  if (!value || typeof value !== 'object') return null;
  const url = value.downloadUrl || value.url || value.photoUrl || value.imageUrl;
  if (!url && !value.storagePath) return null;
  const gsPath = typeof url === 'string' ? url.match(/^gs:\/\/[^/]+\/(.+)$/)?.[1] : undefined;
  return {
    ...value, ...fallback,
    storagePath: value.storagePath || gsPath,
    id: value.id || fallback.id,
    url,
    bucket: value.bucket || getBucketFromDownloadUrl(url),
    fallbackUrls: Array.isArray(value.fallbackUrls) ? value.fallbackUrls : [],
  };
}

export function getPhotoSources(photo = {}) {
  const value = typeof photo === 'string' ? { url: photo } : photo;
  const primary = value.downloadUrl || value.url || value.photoUrl || value.imageUrl;
  const bucket = value.bucket || getBucketFromDownloadUrl(primary);
  const sources = [primary, value.url, ...(value.fallbackUrls || [])];
  // Firebase's media endpoint supports canvas CORS; preserve download tokens.
  for (const source of [...sources]) {
    if (typeof source !== 'string') continue;
    const match = source.match(/^https:\/\/storage\.googleapis\.com\/([^/]+)\/(.*?)(?:\?.*)?$/);
    if (match && !source.includes('X-Goog-')) {
      sources.push(`https://firebasestorage.googleapis.com/v0/b/${match[1]}/o/${encodeURIComponent(decodeURIComponent(match[2]))}?alt=media`);
    }
  }
  if (bucket && value.storagePath) sources.push(`https://firebasestorage.googleapis.com/v0/b/${bucket}/o/${encodeURIComponent(value.storagePath)}?alt=media`);
  return [...new Set(sources.filter((source) => typeof source === 'string' && /^(https?:|data:image\/|blob:)/.test(source)))];
}
