export function getBucketFromDownloadUrl(url) {
  const match = String(url || '').match(/\/b\/([^/]+)\/o\//);
  return match ? decodeURIComponent(match[1]) : '';
}

export function getPhotoSources(photo = {}) {
  const bucket = photo.bucket || getBucketFromDownloadUrl(photo.url || photo.downloadUrl);
  const storageSources = bucket && photo.storagePath
    ? [
      `https://firebasestorage.googleapis.com/v0/b/${bucket}/o/${encodeURIComponent(photo.storagePath)}?alt=media`,
      `https://storage.googleapis.com/${bucket}/${photo.storagePath}`,
    ]
    : [];

  return Array.from(new Set([
    photo.url,
    photo.downloadUrl,
    ...(Array.isArray(photo.fallbackUrls) ? photo.fallbackUrls : []),
    ...storageSources,
  ].filter(Boolean)));
}
