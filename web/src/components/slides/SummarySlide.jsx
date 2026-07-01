import { motion as Motion } from 'framer-motion';
import SlideLayout from './SlideLayout';

const SummarySlide = ({ data }) => (
    <SlideLayout className="slide-layout--summary">
        <Motion.h1
            className="summary-title"
            animate={{ scale: [1, 1.1, 1] }}
            transition={{ repeat: Infinity, duration: 2 }}
        >
            {data.title || "Wrapped"}
        </Motion.h1>
    </SlideLayout>
);

export default SummarySlide;
