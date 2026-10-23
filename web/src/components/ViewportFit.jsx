import { useEffect, useRef, useState } from 'react';

// Keep complete DOM content inside the visible story frame, including after
// Safari changes its toolbar height or an image finishes loading.
export default function ViewportFit({ children }) {
    const frame = useRef(null);
    const content = useRef(null);
    const [scale, setScale] = useState(1);
    useEffect(() => {
        const fit = () => {
            if (!frame.current || !content.current) return;
            const height = frame.current.clientHeight;
            const naturalHeight = content.current.scrollHeight;
            setScale(Math.min(1, height / Math.max(1, naturalHeight)));
        };
        const observer = new ResizeObserver(fit);
        observer.observe(frame.current);
        observer.observe(content.current);
        document.fonts.ready.then(fit);
        return () => observer.disconnect();
    }, []);
    return <div ref={frame} className="viewport-fit"><div ref={content} className="viewport-fit__content" style={{ transform: `scale(${scale})` }}>{children}</div></div>;
}
