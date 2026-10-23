import { useEffect, useRef, useState } from 'react';
import { loadPhotoImage } from '../utils/loadPhoto.js';

export default function SlideLoadingGate({ data, index, onStatus, children }) {
    const contentRef = useRef(null);
    const [attempt, setAttempt] = useState(0);
    const [state, setState] = useState({ ready: false, error: '' });
    useEffect(() => {
        let active = true;
        let observer;
        let timeout;
        let checking = false;
        onStatus(index, false);
        const content = contentRef.current;
        const check = () => {
            if (!active || checking) return;
            const canvas = content.querySelector('[data-photo-collage-canvas]');
            if (canvas?.dataset.error) {
                setState({ ready: false, error: canvas.dataset.error });
                return;
            }
            if (canvas && canvas.dataset.ready !== 'true') return;
            if ([...content.querySelectorAll('.photo-placeholder')].some((node) => !node.closest('[data-deferred-photo]'))) return;
            const images = [...content.querySelectorAll('img')].filter((node) => !node.closest('[data-deferred-photo]'));
            if (images.some((image) => !image.complete || !image.naturalWidth)) return;
            checking = true;
            Promise.all(images.map((image) => image.decode?.())).then(() => {
                if (!active) return;
                clearTimeout(timeout);
                observer?.disconnect();
                setState({ ready: true, error: '' });
                onStatus(index, true);
            }).catch(() => { if (active) setState({ ready: false, error: '照片解碼失敗，請重試。' }); });
        };
        const photos = [...(data.deferPhotos ? [] : data.photos || []), ...(data.photo ? [data.photo] : [])];
        Promise.all(photos.map(loadPhotoImage)).then(() => {
            if (!active) return;
            observer = new MutationObserver(check);
            observer.observe(content, { subtree: true, childList: true, attributes: true });
            content.addEventListener('load', check, true);
            check();
            timeout = setTimeout(() => { if (active) setState((previous) => previous.ready ? previous : { ready: false, error: '照片準備時間較長，請重試。' }); }, 30000);
        }).catch((error) => { if (active) setState({ ready: false, error: error.message }); });
        return () => { active = false; observer?.disconnect(); clearTimeout(timeout); content.removeEventListener('load', check, true); };
    }, [data, index, onStatus, attempt]);
    return <>
        <div ref={contentRef} className={`slide-loading-content ${state.ready ? 'is-ready' : ''}`} aria-hidden={!state.ready} inert={!state.ready} key={attempt}>{children}</div>
        {!state.ready && <div className="slide-loading-screen" role={state.error ? 'alert' : 'status'} aria-live="polite" data-slide-control="true">
            {!state.error && <span className="slide-loading-spinner" aria-hidden="true" />}
            <p>{state.error || 'Your chRECAPmas is loading...'}</p>
            {state.error && <button type="button" onClick={() => { setState({ ready: false, error: '' }); setAttempt((value) => value + 1); }}>重新載入照片</button>}
        </div>}
    </>;
}
