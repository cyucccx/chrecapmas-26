import { useState, useCallback, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { IntroSlide, StatSlide, SummarySlide, DefaultSlide } from './slides/Slides';

const RecapContainer = ({ slides, onClose }) => {
    const [currentIndex, setCurrentIndex] = useState(0);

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

    const handleTap = (e, info) => {
        const screenWidth = window.innerWidth;
        // Don't navigate if tapping solely on the very top (progress bar area)
        if (info.point.y < 50) return;

        if (info.point.x > screenWidth / 2) {
            nextSlide();
        } else {
            prevSlide();
        }
    };

    if (!slides || slides.length === 0) return null;

    const currentData = slides[currentIndex];

    let SlideComponent;
    switch (currentData.type) {
        case 'intro': SlideComponent = IntroSlide; break;
        case 'stat': SlideComponent = StatSlide; break;
        case 'summary': SlideComponent = SummarySlide; break;
        default: SlideComponent = DefaultSlide;
    }

    // Duration for each slide
    const SLIDE_DURATION = 5;

    return (
        <div className="fixed inset-0 bg-black text-white overflow-hidden touch-none font-sans select-none">

            {/* IG-style Stage Lines (Progress Bars) */}
            <div className="absolute top-2 left-0 right-0 z-50 flex gap-1 px-2 pt-safe">
                {slides.map((_, idx) => (
                    <div key={idx} className="h-1 flex-1 bg-gray-600/50 rounded-full overflow-hidden">
                        <motion.div
                            className="h-full bg-white shadow-[0_0_10px_rgba(255,255,255,0.5)]"
                            initial={{ width: idx < currentIndex ? "100%" : "0%" }}
                            animate={{ width: idx < currentIndex ? "100%" : idx === currentIndex ? "100%" : "0%" }}
                            transition={
                                idx === currentIndex
                                    ? { duration: SLIDE_DURATION, ease: "linear" }
                                    : { duration: 0 }
                            }
                            onAnimationComplete={() => {
                                if (idx === currentIndex) nextSlide();
                            }}
                        />
                    </div>
                ))}
            </div>

            {/* Main Slide Area */}
            <AnimatePresence mode="wait">
                <motion.div
                    key={currentIndex}
                    className="w-full h-full"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.2 }}
                    onTap={handleTap}
                >
                    <SlideComponent data={currentData} />
                </motion.div>
            </AnimatePresence>

            {/* User Instruction Hint (Fade out after few seconds?) - Optional */}
        </div>
    );
};

export default RecapContainer;
