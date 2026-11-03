import ViewportFit from '../ViewportFit';
import RecapImage from '../photos/RecapImage';

export default function HighlightSlide({ data }) {
    return <div className="highlight-stage"><ViewportFit>
        <article className="highlight-page">
            <p className="highlight-page__kicker reveal-element">Our {data.year} Highlights</p>
            <h2 className="reveal-element">{data.title}</h2>
            {data.photo ? <div className="highlight-page__photo reveal-photo"><RecapImage photo={data.photo} /></div>
                : <p className="highlight-page__empty">{data.caption || '此活動尚未附上照片'}</p>}
            {(data.date || data.activity) && <p className="highlight-page__meta reveal-element">{[data.date, data.activity].filter(Boolean).join(' · ')}</p>}
            {data.participants?.length > 0 && <p className="highlight-page__meta reveal-element">{(data.participantDisplayNames || data.participants).join('、')}</p>}
            <p className="highlight-page__description reveal-element">{data.description || (data.photo ? '這次相聚尚未填寫描述。' : '')}</p>
        </article>
    </ViewportFit></div>;
}
