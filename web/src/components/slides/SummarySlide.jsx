import signature from '../../assets/christmas-signature.png';
import CanvasSlide from './CanvasSlide';
import { drawSummary } from '../../renderers/christmas.js';

async function renderSummary(context, width, height, data, safeArea) {
    if (data.customFontText?.trim()) await document.fonts.load('32px "ChristmasIllustrations"');
    drawSummary(context, width, height, data, safeArea);
}

export default function SummarySlide({ data }) {
    return <div className="summary-stage">
        <CanvasSlide data={data} renderer={renderSummary} />
        <img className="summary-signature" src={signature} alt="Merry Christmas @cyucccx" />
        <p className="summary-memories-hint">↓ 向下滑看回憶</p>
    </div>;
}
