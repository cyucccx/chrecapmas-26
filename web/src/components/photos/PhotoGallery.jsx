import { useEffect, useRef, useState } from 'react';
import RecapImage from './RecapImage';
import { getMosaicRows } from '../../utils/mosaicLayout.js';

export default function PhotoGallery({ photos = [] }) {
    const ref = useRef(null);
    const [size, setSize] = useState({ width: 390, height: 600 });
    useEffect(() => {
        const observer = new ResizeObserver(([entry]) => {
            const { width, height } = entry.contentRect;
            setSize((previous) => previous.width === width && previous.height === height ? previous : { width, height });
        });
        observer.observe(ref.current);
        return () => observer.disconnect();
    }, []);
    const rows = getMosaicRows(photos.length, size.width, size.height);
    return <section ref={ref} className="photo-mosaic" aria-label={`和你的 ${photos.length} 張年度照片`}>
        {!photos.length && <p className="photo-mosaic__empty">下次見面再約啊，記得一起拍張照！</p>}
        {rows.map((row, rowIndex) => <div className="photo-mosaic__row" key={rowIndex}>
            {photos.slice(row.start, row.start + row.length).map((photo, index) => <div
                key={photo.storagePath || photo.url || photo.id} className="photo-mosaic__tile reveal-photo"
                data-deferred-photo="true" style={{ '--reveal-delay': `${Math.min(rowIndex * 25 + index * 15, 400)}ms` }}>
                <RecapImage photo={photo} decorative />
            </div>)}
        </div>)}
    </section>;
}
