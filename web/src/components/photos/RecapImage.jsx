import { useEffect, useState } from 'react';
import { loadPhotoImage } from '../../utils/loadPhoto.js';

const RecapImage = ({ photo, decorative = false }) => {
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
            {current?.error && !decorative ? <><span>照片暫時無法載入</span><button type="button" data-slide-control="true" onClick={() => { setResult(null); setAttempt((value) => value + 1); }}>重試</button></> : decorative ? '' : '照片載入中…'}
        </div>
    );
    return <img src={current.src} crossOrigin="anonymous" alt={decorative ? '' : `${photo.date || ''} ${photo.type || '相聚'}的照片`} />;
};


export default RecapImage;
