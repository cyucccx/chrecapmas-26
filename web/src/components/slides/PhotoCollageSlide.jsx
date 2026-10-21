import { useEffect, useRef, useState } from 'react';
import { loadPhotoImage } from '../../utils/loadPhoto';

import { drawPhotoCollageSlide } from '../../utils/drawPhotoCollage.js';

export const CollageImage = ({ photo, decorative = false }) => {
    const [result, setResult] = useState(null);
    const [attempt, setAttempt] = useState(0);
    useEffect(() => {
        let active = true;
        loadPhotoImage(photo).then((image) => {
            if (active) setResult({ photo, src: image.src });
        }).catch(() => { if (active) setResult({ photo, error: true }); });
        return () => { active = false; };
    }, [photo, attempt]);
    const current = result?.photo === photo ? result : null;
    if (!current || current.error) return (
        <div className="photo-placeholder" role="status">
            {current?.error && !decorative ? <><span>照片暫時無法載入</span><button type="button" data-capture-exclude="true" onClick={() => { setResult(null); setAttempt((value) => value + 1); }}>重試</button></> : decorative ? '' : '照片載入中…'}
        </div>
    );
    return <img src={current.src} crossOrigin="anonymous" alt={decorative ? '' : `${photo.date || ''} ${photo.type || '相聚'}的照片`} />;
};

const PhotoCollageSlide = ({ data, renderer = drawPhotoCollageSlide }) => {
    const canvasRef = useRef(null);
    const [error, setError] = useState('');
    const [attempt, setAttempt] = useState(0);
    useEffect(() => {
        let generation = 0;
        let active = true;
        const canvas = canvasRef.current;
        const render = async () => {
            const current = ++generation;
            canvas.dataset.ready = 'false';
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
                });
                if (!active || current !== generation) return;
                canvas.width = buffer.width;
                canvas.height = buffer.height;
                canvas.getContext('2d').drawImage(buffer, 0, 0);
                canvas.dataset.ready = 'true';
                setError('');
            } catch (err) {
                if (active && current === generation) { canvas.dataset.error = err.message; setError(err.message); }
            }
        };
        const observer = new ResizeObserver(render);
        observer.observe(canvas);
        return () => { active = false; observer.disconnect(); };
    }, [data, attempt, renderer]);
    return <div className="collage-canvas-stage">
        <canvas ref={canvasRef} className="collage-canvas" data-photo-collage-canvas role="img" aria-label={data.type === 'stat' ? `${data.title}：${data.label}，${data.count}次，佔今年相聚的${data.share}%，${data.photos?.length || 0}張活動照片` : `${data.title}，${data.friend}與${data.self}見面${data.count}次，最常一起${data.activity || '相聚'}，最常同行${data.companion || '無其他朋友'}，全年${data.daysInYear}天中有${data.meetingDays}天相見，全年全部相聚${data.globalMeetups || '尚無總數'}次。${data.photos?.length || 0} 張照片，依序日期：${(data.photos || []).map((photo) => photo.date || '').join('、')}`} />
        {error && <div className="recap-save-error" role="alert" data-capture-exclude="true">{error}<button type="button" onClick={() => { setError(''); setAttempt((value) => value + 1); }}>重試照片</button></div>}
    </div>;
};

export default PhotoCollageSlide;
