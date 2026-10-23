import PhotoGallery from '../photos/PhotoGallery';

export default function MeetingOverviewSlide({ data }) {
    const dayShare = (data.count / data.daysInYear * 100).toFixed(1);
    const rank = data.meetingRank;
    const hasRank = rank?.total > 0 && rank.position >= 1 && rank.position <= rank.total && rank.topPercent >= 1 && rank.topPercent <= 100;
    return <article className="meeting-overview">
        <PhotoGallery photos={data.photos} />
        <footer className="meeting-overview__footer">
            <p className="meeting-overview__kicker reveal-element">chRECAPmas {data.year}</p>
            <dl className="meeting-overview__metrics">
                <div className="meeting-overview__metric">
                    <dt>今年與你相見</dt>
                    <dd><strong>{data.count}</strong><span>天</span></dd>
                    <p>{data.daysInYear} 天裡的 {dayShare}%</p>
                </div>
                <div className="meeting-overview__metric">
                    <dt>見面頻率</dt>
                    <dd>{hasRank ? <><span>Top</span><strong>{rank.topPercent}</strong><span>%</span></> : <span>排名待更新</span>}</dd>
                </div>
            </dl>
        </footer>
    </article>;
}
