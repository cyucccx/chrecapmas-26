import { drawSlideBackground } from './drawRecapBackground.js';
import { loadPhotoImage } from './loadPhoto.js';

export async function drawActivityStat(context, width, height, slide, { safeTop = 0, safeBottom = 0 } = {}) {
    const photos = slide.photos || [];
    const images = await Promise.all(photos.map(loadPhotoImage));
    drawSlideBackground(context, width, height);
    const left = Math.max(22, (width - 740) / 2);
    const contentWidth = width - left * 2;
    const top = Math.max(64, safeTop + 48);
    const text = (value, y, size, color = '#fff0d6') => {
        context.fillStyle = color;
        context.font = `800 ${size}px system-ui, sans-serif`;
        context.textAlign = 'center'; context.textBaseline = 'middle';
        context.fillText(value, width / 2, y, contentWidth);
    };
    text(`OUR LITTLE TRADITIONS · ${slide.year}`, top, 10, '#e8ca91');
    text(slide.title, top + 30, Math.min(29, width * .065));
    text(`${slide.label} · 一起 ${slide.count} 次`, top + 66, Math.min(25, width * .06), '#f5cf87');
    const columns = photos.length > 4 ? 3 : Math.min(2, photos.length);
    const rows = Math.ceil(photos.length / columns);
    const gap = Math.max(8, Math.min(14, width * .025));
    const gridTop = top + 96;
    const gridBottom = height - Math.max(106, safeBottom + 82);
    const cellWidth = (contentWidth - (columns - 1) * gap) / columns;
    const cellHeight = (gridBottom - gridTop - (rows - 1) * gap) / rows;
    images.forEach((image, index) => {
        const x = left + index % columns * (cellWidth + gap);
        const y = gridTop + Math.floor(index / columns) * (cellHeight + gap);
        const dateHeight = 16;
        const scale = Math.min(cellWidth / image.width, Math.max(1, cellHeight - dateHeight) / image.height);
        const w = image.width * scale;
        const h = image.height * scale;
        context.drawImage(image, x + (cellWidth - w) / 2, y + (cellHeight - dateHeight - h) / 2, w, h);
        context.font = '600 9px system-ui, sans-serif'; context.fillStyle = '#f5dfb5';
        context.fillText(photos[index].date || '', x + cellWidth / 2, y + cellHeight - 7, cellWidth);
    });
    text(`佔今年相聚的 ${slide.share}%`, gridBottom + 27, Math.min(23, width * .055), '#f5cf87');
    if (slide.ranking?.total > 0) text(`全體前 ${slide.ranking.topPercent}% · ${slide.rankingLabel}`, gridBottom + 51, 11);
}
