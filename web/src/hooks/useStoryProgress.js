import { useEffect, useRef, useState } from 'react';
import { advanceStoryClock } from '../utils/recapTiming.js';

export function useStoryProgress({ index, duration, paused, ready, onComplete }) {
    const clock = useRef({ index, elapsed: 0, complete: false });
    const [display, setDisplay] = useState({ index, progress: 0 });
    useEffect(() => {
        if (clock.current.index !== index) clock.current = { index, elapsed: 0, complete: false };
        if ((typeof ready === 'function' ? !ready(clock.current.elapsed) : !ready) || paused || clock.current.complete) return;
        let frame;
        let previous;
        const tick = (time) => {
            if (typeof ready === 'function' && !ready(clock.current.elapsed)) return;
            const state = advanceStoryClock(clock.current.elapsed, previous === undefined ? 0 : time - previous, duration, document.hidden);
            previous = time;
            clock.current.elapsed = state.elapsed;
            setDisplay({ index, progress: state.progress });
            if (state.complete) { clock.current.complete = true; onComplete(); }
            else frame = requestAnimationFrame(tick);
        };
        frame = requestAnimationFrame(tick);
        return () => cancelAnimationFrame(frame);
    }, [index, duration, paused, ready, onComplete]);
    return display.index === index ? display.progress : 0;
}
