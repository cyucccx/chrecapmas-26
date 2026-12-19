import SlideLoadingGate from './SlideLoadingGate';
import { useStoryProgress } from '../hooks/useStoryProgress';
import { STORY_DURATION_MS } from '../utils/recapTiming.js';
import { useState, useCallback, useRef, useEffect } from 'react';
import { motion as Motion, AnimatePresence } from 'framer-motion';
import { IntroSlide, StatSlide, SummarySlide, CanvasSlide, HighlightSlide, MeetingOverviewSlide } from './slides';
import MemoryGallery from './MemoryGallery';
import { getVerticalSwipe } from '../utils/swipe.js';

const LONG_PRESS_DELAY = 320;

const RecapContainer = ({ slides }) => {
    const [currentIndex, setCurrentIndex] = useState(0);
    const [isPaused, setIsPaused] = useState(false);
    const [memoriesOpen, setMemoriesOpen] = useState(false);
    const shellRef = useRef(null);
    const [readyIndex, setReadyIndex] = useState(null);
    const handleSlideStatus = useCallback((index, ready) => { setReadyIndex(ready ? index : null); }, []);
    const isLoadingSlide = readyIndex !== currentIndex;
    const pressTimerRef = useRef(null);
    const longPressRef = useRef(false);
    const pointerStartRef = useRef(null);
    const movedRef = useRef(false);
    useEffect(() => () => window.clearTimeout(pressTimerRef.current), []);

    const nextSlide = useCallback(() => {
        if (currentIndex < slides.length - 1) {
            setCurrentIndex(prev => prev + 1);
        }
    }, [currentIndex, slides.length]);

    const progress = useStoryProgress({
        index: currentIndex,
        duration: STORY_DURATION_MS,
        paused: isPaused || memoriesOpen,
        ready: !isLoadingSlide,
        onComplete: nextSlide,
    });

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
        if (event.target.closest('[data-slide-control="true"]')) return;

        setIsPaused(true);
        longPressRef.current = false;
        pointerStartRef.current = { x: event.clientX, y: event.clientY };
        event.currentTarget.setPointerCapture(event.pointerId);
        movedRef.current = false;
        clearPressTimer();

        pressTimerRef.current = window.setTimeout(() => {
            longPressRef.current = true;
            setIsPaused(true);
        }, LONG_PRESS_DELAY);
    };

    const handlePointerUp = (event) => {
        clearPressTimer();
        setIsPaused(false);

        if (event.target.closest('[data-slide-control="true"]')) return;

        const start = pointerStartRef.current;
        pointerStartRef.current = null;
        if (slides[currentIndex]?.type === 'summary' && !isLoadingSlide &&
            getVerticalSwipe(start, { x: event.clientX, y: event.clientY })) {
            setMemoriesOpen(true);
            return;
        }

        if (longPressRef.current) {
            longPressRef.current = false;
            setIsPaused(false);
            return;
        }

        if (movedRef.current) return;
        const screenWidth = window.innerWidth;

        if (event.clientY < 58) return;

        if (event.clientX > screenWidth / 2) {
            nextSlide();
        } else {
            prevSlide();
        }
    };

    const handlePointerMove = (event) => {
        const start = pointerStartRef.current;
        if (start && Math.hypot(event.clientX - start.x, event.clientY - start.y) > 8) {
            movedRef.current = true;
            clearPressTimer();
            setIsPaused(false);
        }
    };

    const handlePointerCancel = () => {
        clearPressTimer();
        pointerStartRef.current = null;
        movedRef.current = true;
        longPressRef.current = false;
        setIsPaused(false);
    };

    if (!slides || slides.length === 0) return null;

    const currentData = slides[currentIndex];

    let SlideComponent;
    switch (currentData.type) {
        case 'meeting-overview': SlideComponent = MeetingOverviewSlide; break;
        case 'intro': SlideComponent = IntroSlide; break;
        case 'highlight': SlideComponent = HighlightSlide; break;
        case 'stat': SlideComponent = StatSlide; break;
        case 'summary': SlideComponent = SummarySlide; break;
        case 'photo-collage': SlideComponent = CanvasSlide; break;
        default: SlideComponent = IntroSlide;
    }

    return (
        <div
            ref={shellRef}
            role="region"
            aria-label="年度回顧"
            tabIndex={0}
            className={`recap-shell ${isPaused ? 'is-paused' : ''} ${isLoadingSlide ? 'is-loading-slide' : ''}`}
            onPointerDown={handlePointerDown}
            onPointerUp={handlePointerUp}
            onPointerMove={handlePointerMove}
            onPointerCancel={handlePointerCancel}
            onPointerLeave={handlePointerCancel}
            onKeyDown={(event) => {
                if (!memoriesOpen && !isLoadingSlide && currentData.type === 'summary' && event.key === 'ArrowDown') {
                    event.preventDefault();
                    setMemoriesOpen(true);
                }
            }}
        >

            {/* Story progress starts only after this page is ready. */}
            <div className="stage-lines" aria-label={`Slide ${currentIndex + 1} of ${slides.length}`}>
                {slides.map((_, idx) => (
                    <div key={idx} className={`stage-line ${idx < currentIndex ? 'is-complete' : ''}`} aria-current={idx === currentIndex ? 'step' : undefined}>
                        <div
                            key={`${currentIndex}-${idx}`}
                            className="stage-line__fill"
                            style={{ width: `${idx < currentIndex ? 100 : idx === currentIndex ? progress * 100 : 0}%` }}
                        />
                    </div>
                ))}
            </div>

            {/* Main Slide Area */}
            <AnimatePresence mode="wait">
                <Motion.div
                    key={currentIndex}
                    className="slide-frame"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.2 }}
                >
                    <SlideLoadingGate data={currentData} index={currentIndex} onStatus={handleSlideStatus}>
                        <SlideComponent data={currentData} />
                    </SlideLoadingGate>
                </Motion.div>
            </AnimatePresence>
            {memoriesOpen && <MemoryGallery events={currentData.memoryEvents || []} year={currentData.year} onClose={() => {
                setMemoriesOpen(false);
                shellRef.current?.focus();
            }} />}
        </div>
    );
};

export default RecapContainer;
