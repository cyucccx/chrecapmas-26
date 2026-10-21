import SlideLayout from './SlideLayout';
import { CollageImage } from './PhotoCollageSlide';

const IntroSlide = ({ data }) => {
    const photos = data.photos || [];
    return (
        <SlideLayout className="slide-layout--intro">
            {photos.length > 0 && <div className="intro-wall" aria-hidden="true">
                {[0, 1, 2].map((column) => {
                    const selection = photos.filter((_, index) => index % 3 === column);
                    const source = selection.length ? selection : photos;
                    const frames = Array.from({ length: Math.max(6, source.length) }, (_, index) => source[index % source.length]);
                    return <div className={`intro-wall__column intro-wall__column--${column}`} key={column}>
                        <div className="intro-wall__track">
                            {[0, 1].map((copy) => <div className="intro-wall__group" key={copy}>
                                {frames.map((photo, index) => <div className="intro-wall__frame" key={index} style={{ '--photo-width': `${[100, 84, 94, 100, 88, 96][(index + column) % 6]}%`, alignSelf: index % 2 ? 'end' : 'start' }}><CollageImage photo={photo} decorative /></div>)}
                            </div>)}
                        </div>
                    </div>;
                })}
            </div>}
            <div className="intro-wall-shade" aria-hidden="true" />
            <h1 className="slide-title">{data.title || 'Your 2026 Recap'}</h1>
            <p className="slide-copy">{data.description}</p>
        </SlideLayout>
    );
};
export default IntroSlide;
