import { useMemo, useState } from 'react';
import { motion as Motion } from 'framer-motion';
import SlideLayout from './SlideLayout';

const rotations = [-5, 4, -2, 6, -4, 3, -6, 5, -3];

function getBucketFromDownloadUrl(url) {
    const match = String(url || '').match(/\/b\/([^/]+)\/o\//);
    return match ? decodeURIComponent(match[1]) : '';
}

function getPhotoSources(photo) {
    const bucket = photo.bucket || getBucketFromDownloadUrl(photo.url || photo.downloadUrl);
    const storageSources = bucket && photo.storagePath
        ? [
            `https://firebasestorage.googleapis.com/v0/b/${bucket}/o/${encodeURIComponent(photo.storagePath)}?alt=media`,
            `https://storage.googleapis.com/${bucket}/${photo.storagePath}`,
        ]
        : [];

    return Array.from(new Set([
        photo.url,
        photo.downloadUrl,
        ...(Array.isArray(photo.fallbackUrls) ? photo.fallbackUrls : []),
        ...storageSources,
    ].filter(Boolean)));
}

const CollageImage = ({ photo }) => {
    const sources = useMemo(() => getPhotoSources(photo), [photo]);
    const [sourceIndex, setSourceIndex] = useState(0);
    const [failed, setFailed] = useState(sources.length === 0);

    if (failed) {
        return (
            <div className="photo-placeholder" aria-label="Photo unavailable">
                Photo unavailable
            </div>
        );
    }

    return (
        <img
            src={sources[sourceIndex]}
alt={`Meetup photo from ${photo.date || photo.type || 'a meetup'}`}
            loading="eager"
            onError={() => {
                if (sourceIndex < sources.length - 1) {
                    setSourceIndex((current) => current + 1);
                } else {
                    setFailed(true);
                }
            }}
        />
    );
};

const PhotoCollageSlide = ({ data }) => {
    const photos = (data.photos || []).slice(0, 9);

    return (
        <SlideLayout className="slide-layout--photo-collage">
            <div className="photo-collage__header">
                <p className="photo-collage__kicker">Photo Recap</p>
                <h1 className="photo-collage__title">{data.title || 'Your Photo Wall'}</h1>
                {data.description && <p className="photo-collage__copy">{data.description}</p>}
            </div>

            <Motion.div
                className={`photo-collage-grid photo-collage-grid--${Math.min(photos.length, 9)}`}
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45 }}
            >
                {photos.map((photo, index) => (
                    <Motion.figure
                        className="photo-polaroid"
                        key={photo.id || photo.url}
                        style={{ '--rotation': `${rotations[index % rotations.length]}deg` }}
                        initial={{ opacity: 0, scale: 0.88, rotate: 0 }}
                        animate={{ opacity: 1, scale: 1, rotate: rotations[index % rotations.length] }}
                        transition={{ delay: index * 0.05, type: 'spring', stiffness: 220, damping: 20 }}
                    >
                        <CollageImage photo={photo} />
                        <figcaption>{photo.date || photo.type || 'meetup'}</figcaption>
                    </Motion.figure>
                ))}
            </Motion.div>
        </SlideLayout>
    );
};

export default PhotoCollageSlide;
