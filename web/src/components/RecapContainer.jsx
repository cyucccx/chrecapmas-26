import SlideLoadingGate from './SlideLoadingGate';
import { useState, useCallback, useRef } from 'react';
import { motion as Motion, AnimatePresence } from 'framer-motion';
import { Camera, Pause } from 'lucide-react';
import { IntroSlide, StatSlide, SummarySlide, DetailSlide, PhotoCollageSlide, DefaultSlide } from './slides';
import { loadPhotoImage } from '../utils/loadPhoto';
import { drawSlideBackground } from '../utils/drawRecapBackground.js';
import { drawPhotoCollageSlide } from '../utils/drawPhotoCollage.js';

const SLIDE_DURATION = 5;
const LONG_PRESS_DELAY = 320;

function clamp(value, min, max) {
    return Math.min(Math.max(value, min), max);
}

function getFont(size, weight = 800, family = 'Inter, system-ui, sans-serif') {
    return `${weight} ${size}px ${family}`;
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

function drawImageContain(context, image, x, y, width, height) {
    const scale = Math.min(width / image.width, height / image.height);
    const imageWidth = image.width * scale;
    const imageHeight = image.height * scale;
    context.drawImage(image, x + (width - imageWidth) / 2, y + (height - imageHeight) / 2, imageWidth, imageHeight);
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
    drawImageContain(context, image, imageInset, imageInset, width - imageInset * 2, imageHeight);
    context.restore();

    context.fillStyle = '#4b3b2f';
    context.font = getFont(Math.max(10, width * 0.08), 800, 'Inter, system-ui, sans-serif');
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.fillText(caption || 'meetup', width / 2, height - captionHeight / 2, width - imageInset * 2);
    context.restore();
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
        drawCenteredText(context, slide.title, { x: centerX, y: height * 0.19, maxWidth: width - 50, size: 30, color: '#fff4d9' });
        const cardWidth = Math.min(width * 0.5, 215);
        const cardHeight = Math.min(height * 0.29, 240);
        let image;
        if (slide.photo) image = await loadPhotoImage(slide.photo);
        if (image) drawRotatedPhotoFrame(context, image, { x: centerX - cardWidth / 2, y: height * 0.26, width: cardWidth, height: cardHeight, rotation: -3, caption: slide.label });
        else drawCenteredText(context, slide.label, { x: centerX, y: height * 0.42, maxWidth: width - 60, size: 48, color: '#f2d7a0' });
        drawCenteredText(context, `${slide.label} · ${slide.count} 次`, { x: centerX, y: height * 0.68, maxWidth: width - 50, size: 32, color: '#fff4d9' });
        const ranking = slide.ranking?.total > 0 ? `全體前 ${slide.ranking.topPercent}% · ${slide.rankingLabel}` : `佔今年相聚的 ${slide.share}%`;
        drawCenteredText(context, ranking, { x: centerX, y: height * 0.78, maxWidth: width - 50, size: 21, color: '#f2d7a0' });
        return;
    }

    if (type === 'detail' && slide.friend) {
        drawCenteredText(context, slide.title, { x: centerX, y: height * 0.18, maxWidth: width - 50, size: 30, color: '#fff4d9' });
        drawCenteredText(context, `${slide.friend} × ${slide.self}`, { x: centerX, y: height * 0.32, maxWidth: width - 50, size: 32, color: '#f2d7a0' });
        drawCenteredText(context, `in ${slide.year}`, { x: centerX, y: height * 0.43, maxWidth: width - 50, size: 28 });
        drawCenteredText(context, `見面 ${slide.count} 次`, { x: centerX, y: height * 0.52, maxWidth: width - 50, size: 32 });
        if (slide.activity) drawCenteredText(context, `最常一起 ${slide.activity}`, { x: centerX, y: height * 0.6, maxWidth: width - 50, size: 25 });
        const photos = slide.photos || [];
        const cardWidth = Math.min((width - 60) / Math.max(photos.length, 1), 130);
        for (const [index, photo] of photos.entries()) {
            {
                const image = await loadPhotoImage(photo);
                drawRotatedPhotoFrame(context, image, { x: centerX - photos.length * cardWidth / 2 + index * cardWidth, y: height * 0.69, width: cardWidth - 6, height: cardWidth * 1.1, rotation: index % 2 ? 4 : -3, caption: photo.type });
            }
        }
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
        drawCenteredText(context, `WITH LOVE · ${slide.year}`, { x: centerX, y: height * .28, maxWidth: maxTextWidth, size: 14, color: '#e8ca91' });
        drawCenteredText(context, '✧', { x: centerX, y: height * .37, maxWidth: maxTextWidth, size: 64, color: '#e8ca91' });
        drawCenteredText(context, slide.title || 'Merry Christmas', { x: centerX, y: height * .49, maxWidth: width * .85, size: clamp(width * .13, 48, 90), color: '#fff0cc', maxLines: 2 });
        drawCenteredText(context, slide.description, { x: centerX, y: height * .65, maxWidth: width * .78, size: 20, color: '#f5dfb5', lineHeight: 34 });
        drawCenteredText(context, '聖誕快樂，明年見。', { x: centerX, y: height * .78, maxWidth: maxTextWidth, size: 14, color: '#d4ba87' });
        return;
    }

    if (type === 'intro' && slide.photos?.length) {
        const results = await Promise.allSettled(slide.photos.map(loadPhotoImage));
        const images = results.filter((result) => result.status === 'fulfilled').map((result) => result.value);
        if (images.length) {
            const gap = clamp(width * .025, 10, 24);
            const availableWidth = width * 1.16 - gap * 2;
            const columnWidths = [1.05, 1.45, .9].map((weight) => availableWidth * weight / 3.4);
            let columnX = -width * .08;
            for (let column = 0; column < 3; column += 1) {
                const columnWidth = columnWidths[column];
                let y = -height * .15;
                let row = 0;
                while (y < height) {
                    const photoWidth = columnWidth * [1, .84, .94, 1, .88, .96][(row + column) % 6];
                    const x = columnX + (row % 2 ? columnWidth - photoWidth : 0);
                    const image = images[(row * 3 + column) % images.length];
                    const photoHeight = photoWidth * image.height / image.width;
                    drawImageContain(context, image, x, y, photoWidth, photoHeight);
                    y += photoHeight + 14;
                    row += 1;
                }
                columnX += columnWidth + gap;
            }
            const shade = context.createLinearGradient(0, 0, 0, height);
            [[0, '#00000055'], [.45, '#00000088'], [.75, '#00000077'], [1, '#00000055']].forEach(([stop, color]) => shade.addColorStop(stop, color));
            context.fillStyle = shade; context.fillRect(0, 0, width, height);
        }
    }

    drawCenteredText(context, slide.title || 'Your Meetup Recap', {
        x: centerX,
        y: height * 0.42,
        maxWidth: maxTextWidth,
        size: clamp(width * 0.11, 44, 86),
        weight: 900,
        lineHeight: clamp(width * 0.11, 44, 86) * 1.22,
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
    const visibleCollage = document.querySelector('[data-photo-collage-canvas]');
    if (slide.type === 'photo-collage' || (slide.type === 'stat' && slide.photos?.length)) {
        if (!visibleCollage || visibleCollage.dataset.ready !== 'true') throw new Error('照片牆尚未載入完成，請稍後再儲存。');
        const link = document.createElement('a');
        link.download = fileName;
        link.href = visibleCollage.toDataURL('image/png');
        link.click();
        return;
    }
    const stage = document.querySelector('.recap-shell');
    const { width, height } = stage.getBoundingClientRect();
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
    const [saveError, setSaveError] = useState('');
    const [readyIndex, setReadyIndex] = useState(null);
    const handleSlideStatus = useCallback((index, ready) => { setReadyIndex(ready ? index : null); }, []);
    const isLoadingSlide = readyIndex !== currentIndex;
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
        setSaveError('');

        try {
            await downloadSlideAsPng(
                slides[currentIndex],
                currentIndex,
                slides.length,
                `ch-recap-${String(currentIndex + 1).padStart(2, '0')}.png`,
            );
        } catch (error) {
            setSaveError(error.message || '圖片儲存失敗，請稍後再試。');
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
            className={`recap-shell ${isPaused ? 'is-paused' : ''} ${isLoadingSlide ? 'is-loading-slide' : ''}`}
            style={{ '--slide-duration': `${currentData.duration || SLIDE_DURATION}s` }}
        >

            {/* IG-style Stage Lines (Progress Bars) */}
            <div className="stage-lines" aria-label={`Slide ${currentIndex + 1} of ${slides.length}`}>
                {slides.map((_, idx) => (
                    <div key={idx} className={`stage-line ${idx < currentIndex ? 'is-complete' : ''}`}>
                        <div
                            key={`${currentIndex}-${idx}`}
                            className={`stage-line__fill ${idx === currentIndex ? 'is-active' : ''}`}
                            onAnimationEnd={() => {
                                if (idx === currentIndex && !isPaused && !isLoadingSlide) nextSlide();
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
                disabled={isSaving || isLoadingSlide}
                data-capture-exclude="true"
            >
                <Camera size={19} aria-hidden="true" />
            </button>

            {saveError && <div className="recap-save-error" role="alert" data-capture-exclude="true">{saveError}<button type="button" onClick={() => setSaveError('')}>關閉</button></div>}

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
                    <SlideLoadingGate data={currentData} index={currentIndex} onStatus={handleSlideStatus}><SlideComponent data={currentData} /></SlideLoadingGate>
                </Motion.div>
            </AnimatePresence>
        </div>
    );
};

export default RecapContainer;
