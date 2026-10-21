import { motion as Motion } from 'framer-motion';
import SlideLayout from './SlideLayout';
import PhotoCollageSlide, { CollageImage } from './PhotoCollageSlide';
import { drawActivityStat } from '../../utils/drawActivityStat.js';

const StatSlide = ({ data }) => data.photos?.length ? <PhotoCollageSlide data={data} renderer={drawActivityStat} /> : (
    <SlideLayout className="slide-layout--stat">
        <div className="stat-block">
            <p className="memory-kicker">OUR LITTLE TRADITIONS · {data.year}</p>
            <Motion.h2 className="stat-heading" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>{data.title}</Motion.h2>
            <Motion.figure className="feature-photo" initial={{ opacity: 0, rotate: -9, scale: 0.8 }} animate={{ opacity: 1, rotate: -3, scale: 1 }} transition={{ delay: 0.2, type: 'spring', damping: 19 }}>
                {data.photo ? <CollageImage photo={data.photo} /> : <div className="feature-monogram">{data.label?.slice(0, 2)}</div>}
                <figcaption>{data.label}</figcaption>
            </Motion.figure>
            <Motion.div initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }}>
                <div className="stat-label">{data.label}</div>
                <p className="memory-count">一起 <strong>{data.count}</strong> 次</p>
                {data.ranking?.total > 0 ? <p className="ranking-badge">全體前 <strong>{data.ranking.topPercent}%</strong><small>{data.rankingLabel} · {data.ranking.total} 位參與者 · {data.year} 年度紀錄</small></p> : <p className="ranking-badge">佔今年相聚的 <strong>{data.share}%</strong></p>}
            </Motion.div>
        </div>
    </SlideLayout>
);
export default StatSlide;
