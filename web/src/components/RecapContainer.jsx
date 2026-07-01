import { useState, useCallback, useRef } from 'react';
import { motion as Motion, AnimatePresence } from 'framer-motion';
import { Camera, Pause } from 'lucide-react';
import { IntroSlide, StatSlide, SummarySlide, DetailSlide, DefaultSlide } from './slides';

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

function drawCurrentSlide(context, width, height, slide) {
    const type = slide?.type || 'default';
    const centerX = width / 2;
    const maxTextWidth = Math.min(width - 44, 720);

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
    drawCurrentSlide(context, width, height, slide);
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
