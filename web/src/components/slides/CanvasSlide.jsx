import { useEffect, useRef, useState } from 'react';

import { PHOTO_INTERVAL_MS } from '../../utils/recapTiming.js';
import { getCarouselFrame } from '../../utils/carouselFrame.js';
import { drawPhotoCollageSlide } from '../../renderers/annual.js';

const CanvasSlide = ({ data, renderer = drawPhotoCollageSlide, revealDuration = 0, carouselInterval = 0 }) => {
    const canvasRef = useRef(null);
    const stageRef = useRef(null);
    const [error, setError] = useState('');
    const [attempt, setAttempt] = useState(0);
    useEffect(() => {
        let generation = 0;
        let active = true;
        let frame;
        let timer;
        let renderedKey;
        let elapsed = 0;
        let previousTime;
        const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        const duration = reducedMotion ? 0 : revealDuration;
        const interval = reducedMotion ? 0 : carouselInterval;
        const photoCount = data.photos?.length || (data.photo ? 1 : 0);
        const getFrame = () => getCarouselFrame(Math.max(0, elapsed - duration), photoCount, interval || PHOTO_INTERVAL_MS);
        const getKey = () => `${duration ? Math.min(1, elapsed / duration).toFixed(3) : 1}:${interval ? JSON.stringify(getFrame()) : ''}`;
        const canvas = canvasRef.current;
        const schedule = () => {
            if (!active || (elapsed >= duration && (!interval || photoCount < 2))) return;
            clearTimeout(timer);
            cancelAnimationFrame(frame);
            const moving = elapsed < duration || getFrame().progress < 1;
            timer = setTimeout(() => {
                frame = requestAnimationFrame((time) => {
                    if (!active) return;
                    const ready = canvas.closest('.slide-loading-content')?.classList.contains('is-ready') ?? true;
                    if (ready && !document.hidden && !canvas.closest('.is-paused') && previousTime !== undefined) elapsed += Math.min(150, time - previousTime);
                    previousTime = time;
                    if (getKey() !== renderedKey) render();
                    else schedule();
                });
            }, moving ? 0 : 100);
        };
        const render = async () => {
            const current = ++generation;
            const key = getKey();
            if (!canvas.dataset.ready) canvas.dataset.ready = 'false';
            delete canvas.dataset.error;
            try {
                const { width, height: viewportHeight } = stageRef.current.getBoundingClientRect();
                let height = viewportHeight;
                if (!width || !height) return;
                const ratio = Math.min(window.devicePixelRatio || 1, 3);
                const buffer = document.createElement('canvas');
                buffer.width = Math.round(width * ratio);
                buffer.height = Math.round(height * ratio);
                const context = buffer.getContext('2d');
                await document.fonts.ready;
                const style = getComputedStyle(canvas);
                const safeArea = {
                    safeTop: parseFloat(style.getPropertyValue('--recap-safe-top')) || 0,
                    safeBottom: parseFloat(style.getPropertyValue('--recap-safe-bottom')) || 0,
                    viewportHeight,
                    revealOpacity: duration ? Math.min(1, elapsed / duration) : 1,
                    carouselFrame: interval ? getFrame() : { previous: 0, current: 0, progress: 1 },
                };
                height = renderer.getContentHeight?.(context, width, viewportHeight, data, safeArea) || viewportHeight;
                buffer.height = Math.ceil(height * ratio);
                context.scale(ratio, ratio);
                await renderer(context, width, height, data, safeArea);
                if (!active || current !== generation) return;
                canvas.style.height = `${height}px`;
                canvas.width = buffer.width;
                canvas.height = buffer.height;
                canvas.getContext('2d').drawImage(buffer, 0, 0);
                canvas.dataset.ready = 'true';
                setError('');
                renderedKey = key;
                schedule();
            } catch (err) {
                if (active && current === generation) { canvas.dataset.error = err.message; setError(err.message); }
            }
        };
        const observer = new ResizeObserver(render);
        observer.observe(stageRef.current);
        return () => { active = false; cancelAnimationFrame(frame); clearTimeout(timer); observer.disconnect(); };
    }, [data, attempt, renderer, revealDuration, carouselInterval]);
    const label = data.type === 'summary'
        ? `${data.title}，${data.description}`
        : data.type === 'stat'
            ? `${data.title}：${data.label}，${data.count}次，佔今年相聚的${data.share}%`
            : `${data.title}，${data.friend}與${data.self}見面${data.count}次。${data.christmasWish || ''}`;
    return <div ref={stageRef} className="collage-canvas-stage">
        <div className="canvas-content">
            <canvas ref={canvasRef} className="collage-canvas" data-photo-collage-canvas role="img" aria-label={label} />
        </div>
        {error && <div className="recap-render-error" role="alert" data-slide-control="true">{error}<button type="button" onClick={() => { setError(''); setAttempt((value) => value + 1); }}>重新載入</button></div>}
    </div>;
};

export default CanvasSlide;
