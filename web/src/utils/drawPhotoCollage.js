import { drawSlideBackground } from './drawRecapBackground.js';
import { loadPhotoImage } from './loadPhoto.js';

export function validateAnnualRecap(slide) {
    const complete = slide && ['friend', 'self'].every((key) => typeof slide[key] === 'string' && slide[key].trim())
        && ['year', 'count', 'meetingDays', 'daysInYear'].every((key) => Number.isFinite(slide[key]))
        && slide.daysInYear > 0 && slide.count >= 0 && slide.meetingDays >= 0 && slide.meetingDays <= slide.daysInYear;
    if (!complete) throw new Error('回顧資料版本尚未更新，請重新整理頁面以載入完整統計。');
}

export async function drawPhotoCollageSlide(context, width, height, slide) {
    validateAnnualRecap(slide);
    const photos = slide.photos || [];
    const images = await Promise.all(photos.map(loadPhotoImage));
    drawSlideBackground(context, width, height);
    const contentWidth = Math.min(width - 44, 800);
    const left = (width - contentWidth) / 2;
    const compact = height < 740;
    const scale = compact ? .82 : 1;
    const headerTop = Math.max(60, height * .065);
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    const text = (value, x, y, size = 12, color = '#f5dfb5', maxWidth = contentWidth, weight = 650) => {
        context.fillStyle = color;
        context.font = `${weight} ${size * scale}px system-ui, sans-serif`;
        context.fillText(String(value), x, y, maxWidth);
    };
    text(`A YEAR OF US · ${slide.year}`, width / 2, headerTop, 10, '#e8ca91');
    text(`${slide.friend} ＆ ${slide.self}`, width / 2, headerTop + 30 * scale, Math.min(30, width * .06), '#fff6d6', contentWidth, 900);
    let y = headerTop + 66 * scale;
    const metricWidth = contentWidth / 3;
    const dayPercent = (slide.meetingDays / slide.daysInYear * 100).toFixed(1);
    const totalPercent = slide.globalMeetups && slide.globalMeetups >= slide.count ? (slide.count / slide.globalMeetups * 100).toFixed(1) : null;
    const metrics = [
        [String(slide.count), '次相聚'],
        [`${dayPercent}%`, '全年日子與你相見'],
        [totalPercent ? `${totalPercent}%` : String(slide.meetingDays), totalPercent ? '佔我全年所有相聚' : '個不同的相見日'],
    ];
    metrics.forEach(([value, label], index) => {
        const x = left + metricWidth * (index + .5);
        text(value, x, y + 14 * scale, Math.min(34, width * .075), '#f5cf87', metricWidth - 8, 900);
        text(label, x, y + 42 * scale, 10, '#fff0d6', metricWidth - 6);
    });
    y += 66 * scale;
    context.strokeStyle = '#e8ca9155';
    context.beginPath(); context.moveTo(left, y); context.lineTo(left + contentWidth, y); context.stroke();
    text(slide.activity ? `最常一起 ${slide.activity} · ${slide.activityCount} 次` : '每一次相見，都值得紀念', width / 2, y + 20 * scale, 14, '#fff0d6');
    text(slide.companion ? `最常同行 ${slide.companion} · ${slide.companionCount} 次` : '這一年，謝謝有你。', width / 2, y + 43 * scale, 13);
    text(`${slide.meetingDays} 個相見日 / 全年 ${slide.daysInYear} 天${totalPercent ? ` · ${slide.count} / 全部 ${slide.globalMeetups} 次相聚` : ''}`, width / 2, y + 66 * scale, 9, '#dac49b');
    const top = y + 87 * scale;
    const columns = photos.length > 18 ? 4 : photos.length > 4 ? 3 : Math.min(2, Math.max(photos.length, 1));
    const rows = Math.ceil(photos.length / columns);
    const gap = Math.max(6, Math.min(width * .018, 10));
    const availableHeight = Math.max(1, height - top - 67);
    const cellWidth = (contentWidth - gap * (columns - 1)) / columns;
    const cellHeight = (availableHeight - gap * (rows - 1)) / Math.max(rows, 1);
    const dateHeight = Math.min(18, Math.max(12, cellHeight * .15));
    images.forEach((image, index) => {
        const x = left + index % columns * (cellWidth + gap);
        const rowY = top + Math.floor(index / columns) * (cellHeight + gap);
        const imageHeight = Math.max(1, cellHeight - dateHeight);
        const fit = Math.min(cellWidth / image.width, imageHeight / image.height);
        const fittedWidth = image.width * fit;
        const fittedHeight = image.height * fit;
        context.drawImage(image, x + (cellWidth - fittedWidth) / 2, rowY + (imageHeight - fittedHeight) / 2, fittedWidth, fittedHeight);
        text(photos[index].date || '', x + cellWidth / 2, rowY + imageHeight + dateHeight / 2, Math.min(10, cellWidth * .11), '#fff0d6', cellWidth);
    });
    text(`以已記錄相聚為準；同日多次只計一天。${slide.totalsAsOf ? `總數快照 ${slide.totalsAsOf}` : ''}`, width / 2, height - 40, 8, '#dac49b');
}
