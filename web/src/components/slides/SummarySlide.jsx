import CanvasSlide from './CanvasSlide';
import { drawSummary } from '../../renderers/christmas.js';

export default function SummarySlide({ data }) {
    return <CanvasSlide data={data} renderer={drawSummary} />;
}
