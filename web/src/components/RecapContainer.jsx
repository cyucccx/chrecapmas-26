import SlideLoadingGate from './SlideLoadingGate';
import { useState, useCallback, useRef } from 'react';
import { motion as Motion, AnimatePresence } from 'framer-motion';
import { Camera } from 'lucide-react';
import { IntroSlide, StatSlide, SummarySlide, CanvasSlide } from './slides';
import { downloadSlideAsPng } from '../utils/downloadSlide.js';

const LONG_PRESS_DELAY = 320;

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
        case 'photo-collage': SlideComponent = CanvasSlide; break;
        default: SlideComponent = IntroSlide;
    }

    return (
        <div
            className={`recap-shell ${isPaused ? 'is-paused' : ''} ${isLoadingSlide ? 'is-loading-slide' : ''}`}
        >

            {/* Static page indicators; navigation is controlled by taps. */}
            <div className="stage-lines" aria-label={`Slide ${currentIndex + 1} of ${slides.length}`}>
                {slides.map((_, idx) => (
                    <div key={idx} className={`stage-line ${idx < currentIndex ? 'is-complete' : ''}`} aria-current={idx === currentIndex ? 'step' : undefined}>
                        <div
                            key={`${currentIndex}-${idx}`}
                            className={`stage-line__fill ${idx === currentIndex ? 'is-active' : ''}`}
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
