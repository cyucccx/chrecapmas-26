import { useEffect, useRef, useState } from 'react';

import { drawPhotoCollageSlide } from '../../utils/drawPhotoCollage.js';

const CanvasSlide = ({ data, renderer = drawPhotoCollageSlide, revealDuration = 0 }) => {
    const canvasRef = useRef(null);
    const [error, setError] = useState('');
    const [attempt, setAttempt] = useState(0);
    useEffect(() => {
        let generation = 0;
        let active = true;
        let frame;
        let elapsed = 0;
        let previousTime;
        const duration = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : revealDuration;
        const canvas = canvasRef.current;
        const render = async () => {
            const current = ++generation;
            if (!canvas.dataset.ready) canvas.dataset.ready = 'false';
            delete canvas.dataset.error;
            try {
                const { width, height } = canvas.getBoundingClientRect();
                if (!width || !height) return;
                const ratio = Math.min(window.devicePixelRatio || 1, 3);
                const buffer = document.createElement('canvas');
                buffer.width = Math.round(width * ratio);
                buffer.height = Math.round(height * ratio);
                const context = buffer.getContext('2d');
                context.scale(ratio, ratio);
                await document.fonts.ready;
                const style = getComputedStyle(canvas);
                await renderer(context, width, height, data, {
                    safeTop: parseFloat(style.getPropertyValue('--recap-safe-top')) || 0,
                    safeBottom: parseFloat(style.getPropertyValue('--recap-safe-bottom')) || 0,
                    revealOpacity: duration ? Math.min(1, elapsed / duration) : 1,
                });
                if (!active || current !== generation) return;
                canvas.width = buffer.width;
                canvas.height = buffer.height;
                canvas.getContext('2d').drawImage(buffer, 0, 0);
                canvas.dataset.ready = 'true';
                setError('');
                if (duration && elapsed < duration) {
                    cancelAnimationFrame(frame);
                    frame = requestAnimationFrame((time) => {
                        if (!active) return;
                        const ready = canvas.closest('.slide-loading-content')?.classList.contains('is-ready') ?? true;
                        if (ready && !canvas.closest('.is-paused') && previousTime !== undefined) {
                            elapsed += Math.min(50, time - previousTime);
                        }
                        previousTime = time;
                        render();
                    });
                }
            } catch (err) {
                if (active && current === generation) { canvas.dataset.error = err.message; setError(err.message); }
            }
        };
        const observer = new ResizeObserver(render);
        observer.observe(canvas);
        return () => { active = false; cancelAnimationFrame(frame); observer.disconnect(); };
    }, [data, attempt, renderer, revealDuration]);
    const label = data.type === 'summary'
        ? `${data.title}，${data.description}`
        : data.type === 'stat'
            ? `${data.title}：${data.label}，${data.count}次，佔今年相聚的${data.share}%`
            : `${data.title}，${data.friend}與${data.self}見面${data.count}次。${data.christmasWish || ''}。${(data.highlights || []).map((item) => `${item.title}：${item.photo?.description || item.caption || ''}`).join('。')}`;
    return <div className="collage-canvas-stage">
        <canvas ref={canvasRef} className="collage-canvas" data-photo-collage-canvas role="img" aria-label={label} />
        {error && <div className="recap-save-error" role="alert" data-capture-exclude="true">{error}<button type="button" onClick={() => { setError(''); setAttempt((value) => value + 1); }}>重新載入</button></div>}
    </div>;
};

export default CanvasSlide;
