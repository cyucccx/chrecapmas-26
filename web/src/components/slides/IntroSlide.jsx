import { motion as Motion } from 'framer-motion';
import SlideLayout from './SlideLayout';

const IntroSlide = ({ data }) => (
    <SlideLayout className="slide-layout--intro">
        <Motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="slide-title"
        >
            {data.title || "Your 2026 Recap"}
        </Motion.h1>
        <Motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.3 }}
            className="slide-copy"
        >
            {data.description}
        </Motion.p>
    </SlideLayout>
);

export default IntroSlide;
