import SlideLayout from './SlideLayout';

const DefaultSlide = ({ data }) => (
    <SlideLayout className="slide-layout--default">
        <h2 className="default-title">{data.title}</h2>
        <pre className="default-json">
            {JSON.stringify(data, null, 2)}
        </pre>
    </SlideLayout>
);

export default DefaultSlide;
