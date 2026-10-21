import SlideLayout from './SlideLayout';
import ScrollingPhotoWall from '../ScrollingPhotoWall';

const IntroSlide = ({ data }) => {
    const photos = data.photos || [];
    return (
        <SlideLayout className="slide-layout--intro">
            <ScrollingPhotoWall photos={photos} />
            <div className="intro-wall-shade" aria-hidden="true" />
            <h1 className="slide-title">{data.title || 'Your 2026 Recap'}</h1>
            <p className="slide-copy">{data.description}</p>
        </SlideLayout>
    );
};
export default IntroSlide;
