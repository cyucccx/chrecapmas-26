import { motion as Motion } from 'framer-motion';
import SlideLayout from './SlideLayout';
import { CollageImage } from './PhotoCollageSlide';

const DetailSlide = ({ data }) => (
    <SlideLayout className="slide-layout--detail">
        <Motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} className="detail-block">
            <p className="memory-kicker">A YEAR OF US</p>
            <h2 className="stat-heading">{data.title}</h2>
            {data.friend ? <>
                <div className="friend-duo"><span>{data.friend.slice(0, 2)}</span><i>×</i><span>{data.self.slice(0, 2)}</span></div>
                <p className="friend-names">{data.friend} ＆ {data.self}</p>
                <p className="memory-year">in {data.year}</p>
                <p className="friend-fact">見面 <strong>{data.count}</strong> 次</p>
                {data.activity && <p className="friend-fact">最常一起 <strong>{data.activity}</strong></p>}
                <div className="friend-album">{data.photos?.map((photo) => <figure key={photo.id}><CollageImage photo={photo} /><figcaption>{photo.type || photo.date}</figcaption></figure>)}</div>
                {!data.photos?.length && <p className="detail-meta">下次見面，記得留張合照。</p>}
            </> : <><p className="detail-copy">{data.description}</p>{data.label && <p className="detail-meta">{data.label}</p>}</>}
        </Motion.div>
    </SlideLayout>
);
export default DetailSlide;
