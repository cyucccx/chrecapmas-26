import { useState, useCallback, useRef } from 'react';
import { motion as Motion, AnimatePresence } from 'framer-motion';
import { Camera, Pause } from 'lucide-react';
import { IntroSlide, StatSlide, SummarySlide, DetailSlide, PhotoCollageSlide, DefaultSlide } from './slides';
import { getPhotoSources } from '../utils/photoSources';

const SLIDE_DURATION = 5;
const LONG_PRESS_DELAY = 320;

function clamp(value, min, max) {
    return Math.min(Math.max(value, min), max);
}

function getFont(size, weight = 800, family = 'Inter, system-ui, sans-serif') {
    return `${weight} ${size}px ${family}`;
}

function drawLinearGradient(context, width, height, colors) {
    const gradient = context.createLinearGradient(0, 0, width, height);
    colors.forEach(([stop, color]) => gradient.addColorStop(stop, color));
    context.fillStyle = gradient;
    context.fillRect(0, 0, width, height);
}

function drawSlideBackground(context, width, height, type) {
    context.fillStyle = '#111827';
    context.fillRect(0, 0, width, height);

    if (type === 'stat') {
        drawLinearGradient(context, width, height, [
            [0, '#f59e0b'],
            [0.48, '#92400e'],
            [1, '#2563eb'],
        ]);
    } else if (type === 'detail') {
        drawLinearGradient(context, width, height, [
            [0, '#0ea5e9'],
            [0.54, '#0f766e'],
            [1, '#0f172a'],
        ]);
    } else if (type === 'summary') {
        drawLinearGradient(context, width, height, [
            [0, '#18181b'],
            [0.45, '#422006'],
            [1, '#075985'],
        ]);
    } else if (type === 'default') {
        context.fillStyle = '#172033';
        context.fillRect(0, 0, width, height);
    } else {
        drawLinearGradient(context, width, height, [
            [0, '#14b8a6'],
            [0.54, '#be123c'],
            [1, '#111827'],
        ]);
    }

    const shade = context.createLinearGradient(0, 0, 0, height);
    shade.addColorStop(0, 'rgba(0, 0, 0, 0.10)');
    shade.addColorStop(1, 'rgba(0, 0, 0, 0.38)');
    context.fillStyle = shade;
    context.fillRect(0, 0, width, height);

    const glow = context.createRadialGradient(width / 2, height * 1.04, 0, width / 2, height * 1.04, width * 0.7);
    glow.addColorStop(0, 'rgba(255, 255, 255, 0.16)');
    glow.addColorStop(1, 'rgba(255, 255, 255, 0)');
    context.fillStyle = glow;
    context.fillRect(0, 0, width, height);
}

function wrapText(context, text, maxWidth) {
    const source = String(text || '').trim();
    if (!source) return [];

    const lines = [];
    let line = '';

    Array.from(source).forEach((char) => {
        const testLine = `${line}${char}`;
        if (line && context.measureText(testLine).width > maxWidth) {
            lines.push(line.trim());
            line = char.trimStart();
        } else {
            line = testLine;
        }
    });

    if (line) lines.push(line.trim());
    return lines;
}

function drawCenteredText(context, text, options) {
    const {
        x,
        y,
        maxWidth,
        size,
        weight = 850,
        color = '#ffffff',
        lineHeight = size * 1.08,
        maxLines = 4,
    } = options;

    context.font = getFont(size, weight);
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.fillStyle = color;

    const lines = wrapText(context, text, maxWidth).slice(0, maxLines);
    const totalHeight = (lines.length - 1) * lineHeight;

    lines.forEach((line, index) => {
        context.fillText(line, x, y - totalHeight / 2 + index * lineHeight);
    });
}

function drawStageLines(context, width, currentIndex, total) {
    const top = 16;
    const left = 14;
    const right = 64;
    const gap = 6;
    const height = 3;
    const lineWidth = (width - left - right - gap * (total - 1)) / total;

    for (let index = 0; index < total; index += 1) {
        const x = left + index * (lineWidth + gap);

        context.fillStyle = 'rgba(255, 255, 255, 0.24)';
        context.beginPath();
        context.roundRect(x, top, lineWidth, height, height / 2);
        context.fill();

        if (index <= currentIndex) {
            context.fillStyle = '#ffffff';
            context.beginPath();
            context.roundRect(x, top, lineWidth, height, height / 2);
            context.fill();
        }
    }
}

function loadImage(url) {
    return new Promise((resolve, reject) => {
        const image = new Image();
        image.crossOrigin = 'anonymous';
        image.onload = () => resolve(image);
        image.onerror = reject;
        image.src = url;
    });
}

async function loadPhotoImage(photo) {
    const sources = getPhotoSources(photo);
    let lastError = null;

    for (const source of sources) {
        try {
            return await loadImage(source);
        } catch (err) {
            lastError = err;
        }
    }

    throw lastError || new Error('Photo has no usable source.');
}

function drawImageCover(context, image, x, y, width, height) {
    const imageRatio = image.width / image.height;
    const targetRatio = width / height;
    let sourceWidth = image.width;
    let sourceHeight = image.height;
    let sourceX = 0;
    let sourceY = 0;

    if (imageRatio > targetRatio) {
        sourceWidth = image.height * targetRatio;
        sourceX = (image.width - sourceWidth) / 2;
    } else {
        sourceHeight = image.width / targetRatio;
        sourceY = (image.height - sourceHeight) / 2;
    }

    context.drawImage(image, sourceX, sourceY, sourceWidth, sourceHeight, x, y, width, height);
}

function drawRotatedPhotoFrame(context, image, frame) {
    const { x, y, width, height, rotation, caption } = frame;
    const imageInset = Math.max(9, width * 0.055);
    const captionHeight = Math.max(22, height * 0.16);
    const imageHeight = height - imageInset * 2 - captionHeight;

    context.save();
    context.translate(x + width / 2, y + height / 2);
    context.rotate((rotation * Math.PI) / 180);
    context.translate(-width / 2, -height / 2);

    context.shadowColor = 'rgba(0, 0, 0, 0.32)';
    context.shadowBlur = 18;
    context.shadowOffsetY = 10;
    context.fillStyle = '#fffaf0';
    context.beginPath();
    context.roundRect(0, 0, width, height, 6);
    context.fill();
    context.shadowColor = 'transparent';

    context.save();
    context.beginPath();
    context.roundRect(imageInset, imageInset, width - imageInset * 2, imageHeight, 4);
    context.clip();
    drawImageCover(context, image, imageInset, imageInset, width - imageInset * 2, imageHeight);
    context.restore();

    context.fillStyle = '#4b3b2f';
    context.font = getFont(Math.max(10, width * 0.08), 800, 'Inter, system-ui, sans-serif');
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.fillText(caption || 'meetup', width / 2, height - captionHeight / 2, width - imageInset * 2);
    context.restore();
}

async function drawPhotoCollageSlide(context, width, height, slide) {
    drawLinearGradient(context, width, height, [
        [0, '#111827'],
        [0.5, '#7c2d12'],
        [1, '#0f172a'],
    ]);

    context.fillStyle = 'rgba(255, 246, 214, 0.92)';
    context.beginPath();
    context.roundRect(width * 0.07, height * 0.12, width * 0.86, height * 0.78, 18);
    context.fill();

    drawCenteredText(context, slide.title || 'Your Photo Wall', {
        x: width / 2,
        y: height * 0.18,
        maxWidth: width * 0.78,
        size: clamp(width * 0.075, 30, 54),
        weight: 950,
        color: '#27170f',
        maxLines: 2,
    });

    const photos = (slide.photos || []).slice(0, 9);
    const loadedPhotos = await Promise.allSettled(photos.map((photo) => loadPhotoImage(photo)));
    const images = loadedPhotos
        .map((result, index) => (result.status === 'fulfilled' ? { image: result.value, photo: photos[index] } : null))
        .filter(Boolean);
    const gridTop = height * 0.28;
    const gridLeft = width * 0.14;
    const gridWidth = width * 0.72;
    const gridHeight = height * 0.52;
    const columns = images.length <= 4 ? 2 : 3;
    const rows = Math.ceil(Math.max(images.length, 1) / columns);
    const gap = width * 0.025;
    const cardWidth = (gridWidth - gap * (columns - 1)) / columns;
    const cardHeight = Math.min((gridHeight - gap * (rows - 1)) / rows, cardWidth * 1.22);
    const rotations = [-5, 4, -2, 6, -4, 3, -6, 5, -3];

    images.forEach(({ image, photo }, index) => {
        const row = Math.floor(index / columns);
        const col = index % columns;
        const x = gridLeft + col * (cardWidth + gap);
        const y = gridTop + row * (cardHeight + gap);

        drawRotatedPhotoFrame(context, image, {
            x,
            y,
            width: cardWidth,
            height: cardHeight,
            rotation: rotations[index % rotations.length],
            caption: photo.date || photo.type || 'meetup',
        });
    });

    if (images.length === 0) {
        drawCenteredText(context, 'Photos could not be loaded', {
            x: width / 2,
            y: height * 0.52,
            maxWidth: width * 0.72,
            size: clamp(width * 0.045, 18, 26),
            weight: 850,
            color: '#27170f',
        });
    }
}

async function drawCurrentSlide(context, width, height, slide) {
    const type = slide?.type || 'default';
    const centerX = width / 2;
    const maxTextWidth = Math.min(width - 44, 720);

    if (type === 'photo-collage') {
        await drawPhotoCollageSlide(context, width, height, slide);
        return;
    }

    drawSlideBackground(context, width, height, type);

    if (type === 'stat') {
        drawCenteredText(context, slide.title, {
            x: centerX,
            y: height * 0.34,
            maxWidth: Math.min(maxTextWidth, 620),
            size: clamp(width * 0.052, 22, 34),
            weight: 800,
            color: 'rgba(255, 255, 255, 0.84)',
            maxLines: 2,
        });

        drawCenteredText(context, slide.count || '', {
            x: centerX,
            y: height * 0.48,
            maxWidth: maxTextWidth,
            size: clamp(width * 0.24, 92, 176),
            weight: 950,
            lineHeight: clamp(width * 0.20, 84, 150),
            maxLines: 1,
        });

        drawCenteredText(context, slide.label, {
            x: centerX,
            y: height * 0.62,
            maxWidth: maxTextWidth,
            size: clamp(width * 0.085, 32, 62),
            weight: 850,
            maxLines: 3,
        });
        return;
    }

    if (type === 'detail') {
        drawCenteredText(context, slide.title, {
            x: centerX,
            y: height * 0.34,
            maxWidth: Math.min(maxTextWidth, 620),
            size: clamp(width * 0.05, 20, 30),
            weight: 800,
            color: 'rgba(255, 255, 255, 0.84)',
            maxLines: 2,
        });

        drawCenteredText(context, slide.description, {
            x: centerX,
            y: height * 0.48,
            maxWidth: Math.min(maxTextWidth, 640),
            size: clamp(width * 0.078, 30, 56),
            weight: 850,
            maxLines: 5,
        });

        if (slide.label) {
            drawCenteredText(context, slide.label, {
                x: centerX,
                y: height * 0.67,
                maxWidth: Math.min(maxTextWidth, 620),
                size: clamp(width * 0.035, 14, 19),
                weight: 700,
                color: 'rgba(255, 255, 255, 0.78)',
                maxLines: 2,
            });
        }
        return;
    }

    if (type === 'summary') {
        const gradient = context.createLinearGradient(centerX - maxTextWidth / 2, 0, centerX + maxTextWidth / 2, 0);
        gradient.addColorStop(0, '#facc15');
        gradient.addColorStop(0.48, '#fb7185');
        gradient.addColorStop(1, '#38bdf8');

        drawCenteredText(context, slide.title || 'See you next time', {
            x: centerX,
            y: height * 0.49,
            maxWidth: maxTextWidth,
            size: clamp(width * 0.11, 44, 86),
            weight: 900,
            color: gradient,
            lineHeight: clamp(width * 0.11, 46, 88),
            maxLines: 3,
        });
        return;
    }

    drawCenteredText(context, slide.title || 'Your Meetup Recap', {
        x: centerX,
        y: height * 0.42,
        maxWidth: maxTextWidth,
        size: clamp(width * 0.11, 44, 86),
        weight: 900,
        lineHeight: clamp(width * 0.108, 46, 84),
        maxLines: 3,
    });

    drawCenteredText(context, slide.description || '', {
        x: centerX,
        y: height * 0.56,
        maxWidth: Math.min(maxTextWidth, 580),
        size: clamp(width * 0.042, 18, 28),
        weight: 650,
        color: 'rgba(255, 255, 255, 0.84)',
        maxLines: 4,
    });
}

async function downloadSlideAsPng(slide, currentIndex, totalSlides, fileName) {
    const width = window.innerWidth;
    const height = window.innerHeight;
    const pixelRatio = Math.min(window.devicePixelRatio || 1, 3);
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(width * pixelRatio);
    canvas.height = Math.round(height * pixelRatio);

    const context = canvas.getContext('2d');
    if (!context) throw new Error('Unable to create image canvas.');

    context.scale(pixelRatio, pixelRatio);
    await drawCurrentSlide(context, width, height, slide);
    drawStageLines(context, width, currentIndex, totalSlides);

    const link = document.createElement('a');
    link.download = fileName;
    link.href = canvas.toDataURL('image/png');
    link.click();
}

const RecapContainer = ({ slides, onClose }) => {
    const [currentIndex, setCurrentIndex] = useState(0);
    const [isPaused, setIsPaused] = useState(false);
    const [isSaving, setIsSaving] = useState(false);
    const pressTimerRef = useRef(null);
    const longPressRef = useRef(false);

    const nextSlide = useCallback(() => {
        if (currentIndex < slides.length - 1) {
            setCurrentIndex(prev => prev + 1);
        } else {
            if (onClose) onClose();
        }
    }, [currentIndex, slides.length, onClose]);

    const prevSlide = useCallback(() => {
        if (currentIndex > 0) {
            setCurrentIndex(prev => prev - 1);
        }
    }, [currentIndex]);

    const clearPressTimer = () => {
        if (pressTimerRef.current) {
            window.clearTimeout(pressTimerRef.current);
            pressTimerRef.current = null;
        }
    };

    const handlePointerDown = (event) => {
        if (event.target.closest('[data-capture-exclude="true"]')) return;

        longPressRef.current = false;
        clearPressTimer();

        pressTimerRef.current = window.setTimeout(() => {
            longPressRef.current = true;
            setIsPaused(true);
        }, LONG_PRESS_DELAY);
    };

    const handlePointerUp = (event) => {
        clearPressTimer();

        if (event.target.closest('[data-capture-exclude="true"]')) return;

        if (longPressRef.current) {
            longPressRef.current = false;
            setIsPaused(false);
            return;
        }

        const screenWidth = window.innerWidth;

        if (event.clientY < 58) return;

        if (event.clientX > screenWidth / 2) {
            nextSlide();
        } else {
            prevSlide();
        }
    };

    const handlePointerCancel = () => {
        clearPressTimer();
        longPressRef.current = false;
        setIsPaused(false);
    };

    const handleSaveCurrentPage = async () => {
        if (isSaving) return;

        setIsPaused(true);
        setIsSaving(true);

        try {
            await downloadSlideAsPng(
                slides[currentIndex],
                currentIndex,
                slides.length,
                `ch-recap-${String(currentIndex + 1).padStart(2, '0')}.png`,
            );
        } finally {
            setIsSaving(false);
            setIsPaused(false);
        }
    };

    if (!slides || slides.length === 0) return null;

    const currentData = slides[currentIndex];

    let SlideComponent;
    switch (currentData.type) {
        case 'intro': SlideComponent = IntroSlide; break;
        case 'stat': SlideComponent = StatSlide; break;
        case 'summary': SlideComponent = SummarySlide; break;
        case 'detail': SlideComponent = DetailSlide; break;
        case 'photo-collage': SlideComponent = PhotoCollageSlide; break;
        default: SlideComponent = DefaultSlide;
    }

    return (
        <div
            className={`recap-shell ${isPaused ? 'is-paused' : ''}`}
            style={{ '--slide-duration': `${SLIDE_DURATION}s` }}
        >

            {/* IG-style Stage Lines (Progress Bars) */}
            <div className="stage-lines" aria-label={`Slide ${currentIndex + 1} of ${slides.length}`}>
                {slides.map((_, idx) => (
                    <div key={idx} className={`stage-line ${idx < currentIndex ? 'is-complete' : ''}`}>
                        <div
                            key={`${currentIndex}-${idx}`}
                            className={`stage-line__fill ${idx === currentIndex ? 'is-active' : ''}`}
                            onAnimationEnd={() => {
                                if (idx === currentIndex && !isPaused) nextSlide();
                            }}
                        />
                    </div>
                ))}
            </div>

            <button
                className="recap-save-button"
                type="button"
                aria-label="Save current page as photo"
                title="Save current page as photo"
                onClick={handleSaveCurrentPage}
                disabled={isSaving}
                data-capture-exclude="true"
            >
                <Camera size={19} aria-hidden="true" />
            </button>

            {/* Main Slide Area */}
            <AnimatePresence mode="wait">
                <Motion.div
                    key={currentIndex}
                    className="slide-frame"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.2 }}
                    onPointerDown={handlePointerDown}
                    onPointerUp={handlePointerUp}
                    onPointerCancel={handlePointerCancel}
                    onPointerLeave={handlePointerCancel}
                >
                    <SlideComponent data={currentData} />
                </Motion.div>
            </AnimatePresence>
        </div>
    );
};

export default RecapContainer;
