export const PHOTO_INTERVAL_MS = 1500;
export const STORY_DURATION_MS = 10000;

export function advanceStoryClock(elapsed, delta, duration, paused = false) {
    const next = paused ? elapsed : Math.min(duration, elapsed + Math.max(0, Math.min(delta, 100)));
    return { elapsed: next, progress: next / duration, complete: next >= duration };
}
