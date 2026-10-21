import CanvasSlide from './CanvasSlide';
import { drawSummary } from '../../utils/drawSummary.js';

export default function SummarySlide({ data }) {
    return <CanvasSlide data={data} renderer={drawSummary} />;
}
