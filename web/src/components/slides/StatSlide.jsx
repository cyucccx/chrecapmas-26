import CanvasSlide from './CanvasSlide';
import { PHOTO_INTERVAL_MS } from '../../utils/recapTiming.js';
import { drawActivityStat } from '../../renderers/activity.js';

const StatSlide = ({ data }) => <CanvasSlide data={data} renderer={drawActivityStat} revealDuration={data.presentation === 'avatar' ? 1700 : 1100} carouselInterval={PHOTO_INTERVAL_MS} />;
export default StatSlide;
