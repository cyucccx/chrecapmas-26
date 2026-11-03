import signature from '../../assets/christmas-signature.png';
import CanvasSlide from './CanvasSlide';
import { drawSummary } from '../../renderers/christmas.js';

export default function SummarySlide({ data }) {
    return <div className="summary-stage">
        <CanvasSlide data={data} renderer={drawSummary} />
        <img className="summary-signature" src={signature} alt="Merry Christmas @cyucccx" />
    </div>;
}
