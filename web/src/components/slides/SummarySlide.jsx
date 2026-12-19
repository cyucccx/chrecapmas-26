import signature from '../../assets/christmas-signature.png';
import CanvasSlide from './CanvasSlide';
import { drawSummary } from '../../renderers/christmas.js';

async function renderSummary(context, width, height, data, safeArea) {
    if (data.customFontText?.trim()) await document.fonts.load('32px "ChristmasIllustrations"');
    drawSummary(context, width, height, data, safeArea);
}

export default function SummarySlide({ data, onOpenMemories }) {
    return <div className="summary-stage">
        <CanvasSlide data={data} renderer={renderSummary} />
        <img className="summary-signature" src={signature} alt="Merry Christmas @cyucccx" />
        <button className="summary-memories-trigger" type="button" data-slide-control="true" onClick={onOpenMemories} aria-label="開啟回憶">
            <span>MEMORY Gallery</span><svg className="memory-chevron" viewBox="0 0 24 14" aria-hidden="true"><path d="M2 3.5 12 10.5 22 3.5" /></svg>
        </button>
    </div>;
}
