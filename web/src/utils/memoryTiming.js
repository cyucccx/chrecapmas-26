export const MEMORY_PHOTO_INTERVAL_MS = 3000;

export function getMemoryPhotoIndex(elapsed, count, duration) {
    if (!count) return 0;
    return Math.floor(Math.max(0, Math.min(elapsed, duration - 1)) / MEMORY_PHOTO_INTERVAL_MS) % count;
}

// Keep the story bars legible even for a year with hundreds of events.
export function getMemoryProgressWindow(index, count, size = 24) {
    const start = Math.floor(index / size) * size;
    return Array.from({ length: Math.min(size, Math.max(0, count - start)) }, (_, offset) => start + offset);
}
