// Use the finger's movement rather than page scrolling: both views are fixed
// to the viewport, so the browser cannot infer a scroll direction for us.
export function getVerticalSwipe(start, end) {
    if (!start || !end) return null;
    const dx = end.x - start.x;
    const dy = end.y - start.y;
    if (Math.abs(dy) < 45 || Math.abs(dy) <= Math.abs(dx) * 1.15) return null;
    return dy < 0 ? 'up' : 'down';
}
