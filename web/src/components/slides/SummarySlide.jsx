import { motion as Motion } from 'framer-motion';
import SlideLayout from './SlideLayout';

const SummarySlide = ({ data }) => (
    <SlideLayout className="slide-layout--summary slide-layout--christmas">
        <Motion.div className="christmas-ending" initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8 }}>
            <p className="memory-kicker">WITH LOVE · {data.year}</p>
            <span className="christmas-star" aria-hidden="true">✧</span>
            <h1 className="christmas-title">{data.title || 'Merry Christmas'}</h1>
            <p className="christmas-copy">{data.description}</p>
            <p className="christmas-signature">聖誕快樂，明年見。</p>
        </Motion.div>
    </SlideLayout>
);
export default SummarySlide;
