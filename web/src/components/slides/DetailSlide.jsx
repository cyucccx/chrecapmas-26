import { motion as Motion } from 'framer-motion';
import SlideLayout from './SlideLayout';

const DetailSlide = ({ data }) => (
    <SlideLayout className="slide-layout--detail">
        <Motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            className="detail-block"
        >
            <h2 className="detail-title">{data.title}</h2>
            <p className="detail-copy">{data.description}</p>
            {data.label && <p className="detail-meta">{data.label}</p>}
        </Motion.div>
    </SlideLayout>
);

export default DetailSlide;
