import { motion as Motion } from 'framer-motion';
import SlideLayout from './SlideLayout';

const StatSlide = ({ data }) => (
    <SlideLayout className="slide-layout--stat">
        <Motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ type: "spring", stiffness: 260, damping: 20 }}
            className="stat-block"
        >
            <h2 className="stat-heading">{data.title}</h2>
            {data.count && <div className="stat-count">{data.count}</div>}
            <div className="stat-label">{data.label}</div>
        </Motion.div>
    </SlideLayout>
);

export default StatSlide;
