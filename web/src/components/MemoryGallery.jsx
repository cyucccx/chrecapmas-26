import { useCallback, useEffect, useRef, useState } from 'react';
import { useStoryProgress } from '../hooks/useStoryProgress';
import { STORY_DURATION_MS } from '../utils/recapTiming.js';
import { MEMORY_PHOTO_INTERVAL_MS, getMemoryPhotoIndex, getMemoryProgressWindow } from '../utils/memoryTiming.js';
import { getVerticalSwipe } from '../utils/swipe.js';
import { loadPhotoImage } from '../utils/loadPhoto.js';
import ViewportFit from './ViewportFit';
import RecapImage from './photos/RecapImage';

const LONG_PRESS_MS = 320;

export default function MemoryGallery({ events, year, onClose }) {
    const [eventIndex, setEventIndex] = useState(0);
    const [isPaused, setIsPaused] = useState(false);
    const [loadedPhoto, setLoadedPhoto] = useState(null);
    const [attempt, setAttempt] = useState(0);
    const pointer = useRef(null);
    const galleryRef = useRef(null);
    const event = events[eventIndex];
    const duration = Math.max(STORY_DURATION_MS, (event?.photos.length || 0) * MEMORY_PHOTO_INTERVAL_MS);
    const nextEvent = useCallback(() => setEventIndex((current) => Math.min(events.length - 1, current + 1)), [events.length]);
    const isPhotoReady = useCallback((elapsed) => Boolean(event && loadedPhoto?.ready &&
        loadedPhoto.photo === event.photos[getMemoryPhotoIndex(elapsed, event.photos.length, duration)]), [event, loadedPhoto, duration]);
    const progress = useStoryProgress({ index: eventIndex, duration, paused: isPaused, ready: isPhotoReady, onComplete: nextEvent });
    const photoIndex = event ? getMemoryPhotoIndex(progress * duration, event.photos.length, duration) : 0;
    const photo = event?.photos[photoIndex];

    useEffect(() => { galleryRef.current?.focus(); }, []);
    useEffect(() => {
        if (!photo) return;
        let active = true;
        let retry;
        loadPhotoImage(photo).then(() => {
            if (active) setLoadedPhoto({ photo, ready: true });
        }).catch(() => {
            if (active) {
                setLoadedPhoto({ photo, ready: false });
                retry = window.setTimeout(() => setAttempt((value) => value + 1), 5000);
            }
        });
        return () => { active = false; window.clearTimeout(retry); };
    }, [photo, photoIndex, attempt]);

    const handlePointerDown = (e) => {
        if (e.target.closest('button')) return;
        pointer.current = { x: e.clientX, y: e.clientY, time: performance.now() };
        e.currentTarget.setPointerCapture(e.pointerId);
        setIsPaused(true);
    };
    const handlePointerUp = (e) => {
        const start = pointer.current;
        pointer.current = null;
        setIsPaused(false);
        if (!start) return;
        const dx = e.clientX - start.x;
        const dy = e.clientY - start.y;
        if (getVerticalSwipe(start, { x: e.clientX, y: e.clientY })) { onClose(); return; }
        if (!event) return;
        if (Math.hypot(dx, dy) > 12 || performance.now() - start.time >= LONG_PRESS_MS) return;
        if (e.clientY < 58) return;
        if (e.clientX > window.innerWidth / 2) nextEvent();
        else setEventIndex((current) => Math.max(0, current - 1));
    };
    const cancelPointer = () => { pointer.current = null; setIsPaused(false); };

    return <section ref={galleryRef} tabIndex={-1} className={`memories${isPaused ? ' is-paused' : ''}`} role="dialog" aria-modal="true" aria-labelledby="memories-title"
        data-slide-control="true" onPointerDown={handlePointerDown} onPointerUp={handlePointerUp}
        onPointerCancel={cancelPointer} onLostPointerCapture={cancelPointer}
        onKeyDown={(e) => {
            if (e.key === 'Escape' || e.key === 'ArrowUp') { e.preventDefault(); onClose(); }
            else if (event && e.key === 'ArrowRight') { e.preventDefault(); nextEvent(); }
            else if (event && e.key === 'ArrowLeft') { e.preventDefault(); setEventIndex((current) => Math.max(0, current - 1)); }
        }}>
        {event && <div className="memories__progress" role="progressbar" aria-label="這次相聚播放進度" aria-valuemin="0" aria-valuemax="100" aria-valuenow={Math.round(progress * 100)}>
            {getMemoryProgressWindow(eventIndex, events.length).map((index) => <div className="memories__progress-segment" key={index}>
                <div style={{ width: `${index < eventIndex ? 100 : index === eventIndex ? progress * 100 : 0}%` }} />
            </div>)}
        </div>}
        <header className="memories__header">
            <div><p className="memories__kicker">OUR {year} MEMORIES</p><h2 id="memories-title">OUR MEMORY GALLERY</h2></div>
            <button className="memories__return" type="button" onClick={onClose} aria-label="返回最後一頁">
                <svg className="memory-chevron memory-chevron--up" viewBox="0 0 24 14" aria-hidden="true"><path d="M2 3.5 12 10.5 22 3.5" /></svg>
            </button>
        </header>
        <main className="memories__body">
            {event ? <ViewportFit>
                <article className="memories__event" key={eventIndex} aria-label={`第 ${eventIndex + 1} 場相聚`}>
                    <p className="memories__date">{[event.date, event.activity].filter(Boolean).join(' · ') || '一起的回憶'}</p>
                    <div className="memories__photo" key={photoIndex}>
                        {loadedPhoto?.photo === photo && !loadedPhoto.ready
                            ? <div className="photo-placeholder" role="status">照片暫時無法載入，正在重試…</div>
                            : <RecapImage photo={photo} />}
                    </div>
                    <p className="memories__description">{event.description || ''}</p>
                </article>
            </ViewportFit> : <p className="memories__empty">今年還沒有附上照片的相聚紀錄，下次見面一起拍照吧！</p>}
        </main>
    </section>;
}
