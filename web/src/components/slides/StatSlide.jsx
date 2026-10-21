import CanvasSlide from './CanvasSlide';
import { drawActivityStat } from '../../utils/drawActivityStat.js';

const StatSlide = ({ data }) => <CanvasSlide data={data} renderer={drawActivityStat} revealDuration={data.presentation === 'avatar' ? 1700 : 650} />;
export default StatSlide;
