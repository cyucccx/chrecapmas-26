import { PHOTO_INTERVAL_MS } from './recapTiming.js';

export function getCarouselFrame(elapsed, count, interval = PHOTO_INTERVAL_MS, transition = 500) {
    if (count < 2 || elapsed < interval) return { previous: 0, current: 0, progress: 1 };
    const step = Math.floor(elapsed / interval);
    return {
        previous: (step - 1) % count,
        current: step % count,
        progress: Math.min(1, (elapsed % interval) / Math.min(transition, interval)),
    };
}
