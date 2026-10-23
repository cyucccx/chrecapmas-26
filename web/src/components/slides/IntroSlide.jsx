import ScrollingPhotoWall from '../photos/ScrollingPhotoWall';

const IntroSlide = ({ data }) => {
    const photos = data.photos || [];
    return (
        <div className="slide-layout slide-layout--intro">
            <ScrollingPhotoWall photos={photos} />
            <div className="intro-wall-shade" aria-hidden="true" />
            <h1 className="slide-title">{data.title || 'Your 2026 Recap'}</h1>
            <p className="slide-copy">{data.description}</p>
        </div>
    );
};
export default IntroSlide;
